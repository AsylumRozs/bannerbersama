import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import {
  db,
  handleFirestoreError,
  OperationType,
  stripUndefined,
  timestampToIso,
} from '@/src/lib/firebase';
import { beneficiaryService } from '@/src/services/beneficiaryService';
import { syncPublicStatsFromCloud } from '@/src/services/statsService';
import type {
  BusinessCategory,
  BusinessRecommendation,
  CreateAdminRecommendationInput,
  CreateRecommendationInput,
  RecommendationPhotoMeta,
  RecommendationSource,
  RecommendationStatus,
  RecommendationSubmissionResult,
  ServiceResult,
  UpdateRecommendationInput,
} from '@/src/types';
import { generateReferenceCode } from '@/src/utils/format';
import { compressImageToDataUrl } from '@/src/utils/image';

const COLLECTION = 'recommendations';
const MAX_PHOTO_DATA_URL_LENGTH = 350000;
const SAFE_IMAGE_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,/i;

export interface RecommendationService {
  submitRecommendation(
    input: CreateRecommendationInput,
  ): Promise<ServiceResult<RecommendationSubmissionResult>>;
  listRecommendationsForAdmin(): Promise<ServiceResult<BusinessRecommendation[]>>;
  createRecommendationForAdmin(
    input: CreateAdminRecommendationInput,
  ): Promise<ServiceResult<BusinessRecommendation>>;
  updateRecommendation(
    id: string,
    patch: UpdateRecommendationInput,
  ): Promise<ServiceResult<BusinessRecommendation>>;
  deleteRecommendation(id: string): Promise<void>;
}

export class DuplicateRecommendationError extends Error {
  constructor(message = 'Usaha dengan nama dan alamat yang sama sudah pernah direkomendasikan.') {
    super(message);
    this.name = 'DuplicateRecommendationError';
  }
}

export class PhotoTooLargeError extends Error {
  constructor(
    message = 'Ukuran foto terlalu besar untuk disimpan. Coba gunakan foto lain yang lebih ringan.',
  ) {
    super(message);
    this.name = 'PhotoTooLargeError';
  }
}

function normalizeDedupeKey(businessName: string, fullAddress: string): string {
  const clean = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
  return `${clean(businessName)}|${clean(fullAddress)}`.slice(0, 300);
}

/**
 * Deterministic safe Firestore document ID derived from dedupeKey
 * so anonymous public clients cannot duplicate entries without querying PII.
 */
function buildDeterministicId(dedupeKey: string): string {
  let hash = 2166136261;
  for (let i = 0; i < dedupeKey.length; i += 1) {
    hash ^= dedupeKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex1 = (hash >>> 0).toString(16).padStart(8, '0');
  let hash2 = 5381;
  for (let i = 0; i < dedupeKey.length; i += 1) {
    hash2 = (hash2 * 33) ^ dedupeKey.charCodeAt(i);
  }
  const hex2 = (hash2 >>> 0).toString(16).padStart(8, '0');
  return `rec_${hex1}_${hex2}`;
}

function extractPhotoMeta(file: File | null | undefined): RecommendationPhotoMeta | undefined {
  if (!file) {
    return undefined;
  }
  return {
    fileName: file.name.slice(0, 200),
    mimeType: (file.type || 'image/unknown').slice(0, 100),
    sizeBytes: Math.min(Math.max(0, file.size), 10485760),
  };
}

function sanitizePhotoDataUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_PHOTO_DATA_URL_LENGTH) return undefined;
  return SAFE_IMAGE_DATA_URL_RE.test(trimmed) ? trimmed : undefined;
}

async function preparePhotoPayload(
  file: File | null | undefined,
): Promise<{ photoMeta?: RecommendationPhotoMeta; photoDataUrl?: string }> {
  const photoMeta = extractPhotoMeta(file);
  if (!file || !photoMeta) {
    return {};
  }

  const attempts: Array<[number, number]> = [
    [1024, 0.72],
    [820, 0.58],
    [640, 0.46],
  ];

  for (const [maxWidth, quality] of attempts) {
    const candidate = await compressImageToDataUrl(file, maxWidth, quality);
    const safeCandidate = sanitizePhotoDataUrl(candidate);
    if (safeCandidate) {
      return { photoMeta, photoDataUrl: safeCandidate };
    }
  }

  throw new PhotoTooLargeError();
}

function fromDoc(id: string, data: DocumentData): BusinessRecommendation {
  const nowFallback = new Date().toISOString();
  const createdAt = timestampToIso(data.createdAt, nowFallback);
  const updatedAt = timestampToIso(data.updatedAt, createdAt);
  const photoMeta = data.photoMeta as RecommendationPhotoMeta | undefined;
  const photoDataUrl = sanitizePhotoDataUrl(data.photoDataUrl);

  return {
    id,
    referenceCode: String(data.referenceCode ?? ''),
    businessName: String(data.businessName ?? ''),
    ownerName: typeof data.ownerName === 'string' && data.ownerName ? data.ownerName : undefined,
    category: (data.category as BusinessCategory) ?? 'street-food',
    fullAddress: String(data.fullAddress ?? ''),
    businessWhatsapp:
      typeof data.businessWhatsapp === 'string' && data.businessWhatsapp
        ? data.businessWhatsapp
        : undefined,
    reason: String(data.reason ?? ''),
    photo: photoMeta,
    photoDataUrl,
    recommenderName: String(data.recommenderName ?? ''),
    recommenderContact:
      typeof data.recommenderContact === 'string' && data.recommenderContact
        ? data.recommenderContact
        : undefined,
    status: (data.status as RecommendationStatus) ?? 'pending',
    source: (data.source as RecommendationSource) ?? 'web',
    reviewNote:
      typeof data.reviewNote === 'string' && data.reviewNote ? data.reviewNote : undefined,
    dedupeKey: String(data.dedupeKey ?? ''),
    isPlaceholder: false,
    reviewedAt: data.reviewedAt ? timestampToIso(data.reviewedAt) : undefined,
    createdAt,
    updatedAt,
  };
}

function createFirestoreRecommendationService(): RecommendationService {
  const inFlightKeys = new Set<string>();

  return {
    async submitRecommendation(input) {
      const dedupeKey = normalizeDedupeKey(input.businessName, input.fullAddress);

      if (inFlightKeys.has(dedupeKey)) {
        throw new DuplicateRecommendationError(
          'Rekomendasi untuk usaha ini sedang diproses. Mohon tunggu sebentar.',
        );
      }

      inFlightKeys.add(dedupeKey);
      const id = buildDeterministicId(dedupeKey);
      const path = `${COLLECTION}/${id}`;

      try {
        const referenceCode = generateReferenceCode('BB');
        const { photoMeta, photoDataUrl } = await preparePhotoPayload(input.photoFile);
        const nowIso = new Date().toISOString();

        const payload = stripUndefined({
          referenceCode,
          businessName: input.businessName.trim().slice(0, 140),
          ownerName: input.ownerName?.trim().slice(0, 120) || undefined,
          category: input.category,
          fullAddress: input.fullAddress.trim().slice(0, 500),
          businessWhatsapp: input.businessWhatsapp?.trim().slice(0, 30) || undefined,
          reason: input.reason.trim().slice(0, 1500),
          photoMeta,
          photoDataUrl,
          recommenderName: input.recommenderName.trim().slice(0, 120),
          recommenderContact: input.recommenderContact?.trim().slice(0, 160) || undefined,
          status: 'pending',
          source: 'web',
          dedupeKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        try {
          await setDoc(doc(db, COLLECTION, id), payload);
        } catch (err: unknown) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          if (code === 'permission-denied' || code === 'already-exists') {
            throw new DuplicateRecommendationError(
              'Rekomendasi untuk usaha dengan nama dan alamat ini sudah pernah diterima.',
            );
          }
          handleFirestoreError(err, OperationType.CREATE, path);
        }

        window.dispatchEvent(new Event('bannerbersama:data-updated'));

        return {
          data: {
            referenceCode,
            submittedAt: nowIso,
            hasPhoto: Boolean(photoMeta),
          },
          isPlaceholder: false,
          source: 'firestore',
        };
      } finally {
        inFlightKeys.delete(dedupeKey);
      }
    },

    async listRecommendationsForAdmin() {
      try {
        const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'), limit(300));
        const snap = await getDocs(q);
        const items = snap.docs.map((d) => fromDoc(d.id, d.data()));
        return {
          data: items,
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      }
    },

    async createRecommendationForAdmin(input) {
      const dedupeKey = normalizeDedupeKey(input.businessName, input.fullAddress);
      const id = `rec_m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const path = `${COLLECTION}/${id}`;

      try {
        const existingRes = await this.listRecommendationsForAdmin();
        if (existingRes.data.some((item) => item.dedupeKey === dedupeKey)) {
          throw new DuplicateRecommendationError(
            'Usaha dengan nama dan alamat yang sama sudah tercatat di daftar rekomendasi.',
          );
        }

        const referenceCode = generateReferenceCode('REC');
        const { photoMeta, photoDataUrl } = await preparePhotoPayload(input.photoFile);
        const nowIso = new Date().toISOString();

        const payload = stripUndefined({
          referenceCode,
          businessName: input.businessName.trim().slice(0, 140),
          ownerName: input.ownerName?.trim().slice(0, 120) || undefined,
          category: input.category,
          fullAddress: input.fullAddress.trim().slice(0, 500),
          businessWhatsapp: input.businessWhatsapp?.trim().slice(0, 30) || undefined,
          reason: input.reason.trim().slice(0, 1500),
          photoMeta,
          photoDataUrl,
          recommenderName: input.recommenderName.trim().slice(0, 120),
          recommenderContact: input.recommenderContact?.trim().slice(0, 160) || undefined,
          status: input.status,
          source: input.source,
          reviewNote: input.reviewNote?.trim().slice(0, 1000) || undefined,
          dedupeKey,
          reviewedAt: input.status === 'pending' ? undefined : serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, COLLECTION, id), payload);

        const record: BusinessRecommendation = {
          id,
          referenceCode,
          businessName: input.businessName.trim(),
          ownerName: input.ownerName?.trim() || undefined,
          category: input.category,
          fullAddress: input.fullAddress.trim(),
          businessWhatsapp: input.businessWhatsapp?.trim() || undefined,
          reason: input.reason.trim(),
          photo: photoMeta,
          photoDataUrl,
          recommenderName: input.recommenderName.trim(),
          recommenderContact: input.recommenderContact?.trim() || undefined,
          status: input.status,
          source: input.source,
          reviewNote: input.reviewNote?.trim() || undefined,
          dedupeKey,
          isPlaceholder: false,
          reviewedAt: input.status === 'pending' ? undefined : nowIso,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        if (record.status === 'completed') {
          await beneficiaryService.ensureFromRecommendation(record);
        }
        await syncPublicStatsFromCloud();

        return {
          data: record,
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        if (error instanceof DuplicateRecommendationError || error instanceof PhotoTooLargeError) {
          throw error;
        }
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },

    async updateRecommendation(id, patch) {
      const path = `${COLLECTION}/${id}`;
      try {
        const listRes = await this.listRecommendationsForAdmin();
        const existing = listRes.data.find((item) => item.id === id);
        if (!existing) {
          throw new Error('Rekomendasi tidak ditemukan.');
        }

        const updatePayload = stripUndefined({
          status: patch.status,
          reviewNote: patch.reviewNote?.trim().slice(0, 1000) || '',
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await updateDoc(doc(db, COLLECTION, id), updatePayload);

        const nowIso = new Date().toISOString();
        const updated: BusinessRecommendation = {
          ...existing,
          status: patch.status,
          reviewNote: patch.reviewNote?.trim() || undefined,
          reviewedAt: nowIso,
          updatedAt: nowIso,
        };

        if (updated.status === 'completed') {
          await beneficiaryService.ensureFromRecommendation(updated);
        }
        await syncPublicStatsFromCloud();

        return {
          data: updated,
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },

    async deleteRecommendation(id) {
      const path = `${COLLECTION}/${id}`;
      try {
        await deleteDoc(doc(db, COLLECTION, id));
        await syncPublicStatsFromCloud();
        window.dispatchEvent(new Event('bannerbersama:data-updated'));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
  };
}

export const recommendationService: RecommendationService = createFirestoreRecommendationService();
export const submitRecommendation = recommendationService.submitRecommendation;
export const listRecommendations = recommendationService.listRecommendationsForAdmin;
