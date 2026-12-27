import {
  collection,
  deleteDoc,
  doc,
  getDoc,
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
import { syncPublicStatsFromCloud } from '@/src/services/statsService';
import type {
  Beneficiary,
  BeneficiaryStage,
  BusinessCategory,
  BusinessRecommendation,
  ServiceResult,
  UpsertBeneficiaryInput,
} from '@/src/types';
import { generateReferenceCode } from '@/src/utils/format';

const COLLECTION = 'beneficiaries';

export interface BeneficiaryService {
  listBeneficiaries(): Promise<ServiceResult<Beneficiary[]>>;
  getBeneficiaryById(id: string): Promise<ServiceResult<Beneficiary | null>>;
  createBeneficiary(input: UpsertBeneficiaryInput): Promise<ServiceResult<Beneficiary>>;
  updateBeneficiary(
    id: string,
    input: Partial<UpsertBeneficiaryInput>,
  ): Promise<ServiceResult<Beneficiary>>;
  deleteBeneficiary(id: string): Promise<void>;
  ensureFromRecommendation(
    recommendation: BusinessRecommendation,
  ): Promise<{ beneficiary: Beneficiary; created: boolean }>;
}

function splitAddress(fullAddress: string): { area: string; city: string } {
  const parts = fullAddress
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    const city = parts[parts.length - 1];
    const area = parts.slice(0, -1).join(', ');
    return { area, city };
  }
  return {
    area: fullAddress.trim() || 'Lokasi belum dirinci',
    city: 'Wilayah belum dirinci',
  };
}

function fromDoc(id: string, data: DocumentData): Beneficiary {
  const nowFallback = new Date().toISOString();
  const createdAt = timestampToIso(data.createdAt, nowFallback);
  const updatedAt = timestampToIso(data.updatedAt, createdAt);
  const spec = (data.bannerSpec ?? {}) as Record<string, unknown>;

  return {
    id,
    recordNumber: String(data.recordNumber ?? ''),
    businessName: String(data.businessName ?? ''),
    ownerName: String(data.ownerName ?? ''),
    category: (data.category as BusinessCategory) ?? 'street-food',
    area: String(data.area ?? ''),
    city: String(data.city ?? ''),
    operatingHours:
      typeof data.operatingHours === 'string' && data.operatingHours
        ? data.operatingHours
        : undefined,
    businessSummary: String(data.businessSummary ?? ''),
    recommendationId:
      typeof data.recommendationId === 'string' && data.recommendationId
        ? data.recommendationId
        : undefined,
    stage: (data.stage as BeneficiaryStage) ?? 'verified',
    bannerSpec: {
      material: String(spec.material ?? ''),
      dimensions: String(spec.dimensions ?? ''),
      mountingType: String(spec.mountingType ?? ''),
    },
    beforeImageUrl:
      typeof data.beforeImageUrl === 'string' && data.beforeImageUrl
        ? data.beforeImageUrl
        : undefined,
    afterImageUrl:
      typeof data.afterImageUrl === 'string' && data.afterImageUrl
        ? data.afterImageUrl
        : undefined,
    published: Boolean(data.published),
    distributionDate:
      typeof data.distributionDate === 'string' && data.distributionDate
        ? data.distributionDate
        : undefined,
    notes: typeof data.notes === 'string' && data.notes ? data.notes : undefined,
    isDemo: false,
    createdAt,
    updatedAt,
  };
}

function createFirestoreBeneficiaryService(): BeneficiaryService {
  return {
    async listBeneficiaries() {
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

    async getBeneficiaryById(id) {
      const path = `${COLLECTION}/${id}`;
      try {
        const snap = await getDoc(doc(db, COLLECTION, id));
        return {
          data: snap.exists() ? fromDoc(snap.id, snap.data()) : null,
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, path);
      }
    },

    async createBeneficiary(input) {
      const id = `ben_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const path = `${COLLECTION}/${id}`;
      const recordNumber = generateReferenceCode('BEN');
      const nowIso = new Date().toISOString();

      const payload = stripUndefined({
        recordNumber,
        businessName: input.businessName.trim().slice(0, 140),
        ownerName: input.ownerName.trim().slice(0, 120),
        category: input.category,
        area: input.area.trim().slice(0, 200),
        city: input.city.trim().slice(0, 120),
        operatingHours: input.operatingHours?.trim().slice(0, 120) || undefined,
        businessSummary: input.businessSummary.trim().slice(0, 1500),
        stage: input.stage,
        bannerSpec: {
          material: input.material.trim().slice(0, 160),
          dimensions: input.dimensions.trim().slice(0, 120),
          mountingType: input.mountingType.trim().slice(0, 160),
        },
        beforeImageUrl: input.beforeImageUrl ? input.beforeImageUrl.slice(0, 300000) : undefined,
        afterImageUrl: input.afterImageUrl ? input.afterImageUrl.slice(0, 300000) : undefined,
        published: Boolean(input.published),
        distributionDate: input.distributionDate?.slice(0, 60) || undefined,
        notes: input.notes?.trim().slice(0, 1500) || undefined,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      try {
        await setDoc(doc(db, COLLECTION, id), payload);
        await syncPublicStatsFromCloud();

        const record: Beneficiary = {
          id,
          recordNumber,
          businessName: input.businessName.trim(),
          ownerName: input.ownerName.trim(),
          category: input.category,
          area: input.area.trim(),
          city: input.city.trim(),
          operatingHours: input.operatingHours?.trim() || undefined,
          businessSummary: input.businessSummary.trim(),
          stage: input.stage,
          bannerSpec: {
            material: input.material.trim(),
            dimensions: input.dimensions.trim(),
            mountingType: input.mountingType.trim(),
          },
          beforeImageUrl: input.beforeImageUrl,
          afterImageUrl: input.afterImageUrl,
          published: Boolean(input.published),
          distributionDate: input.distributionDate || undefined,
          notes: input.notes?.trim() || undefined,
          isDemo: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return { data: record, isPlaceholder: false, source: 'firestore' };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },

    async updateBeneficiary(id, input) {
      const path = `${COLLECTION}/${id}`;
      try {
        const snap = await getDoc(doc(db, COLLECTION, id));
        if (!snap.exists()) {
          throw new Error('Data penerima manfaat tidak ditemukan.');
        }
        const current = fromDoc(snap.id, snap.data());
        const nextBannerSpec = {
          material: (input.material?.trim() ?? current.bannerSpec.material).slice(0, 160),
          dimensions: (input.dimensions?.trim() ?? current.bannerSpec.dimensions).slice(0, 120),
          mountingType: (input.mountingType?.trim() ?? current.bannerSpec.mountingType).slice(0, 160),
        };

        const patch = stripUndefined({
          businessName:
            input.businessName !== undefined
              ? input.businessName.trim().slice(0, 140)
              : undefined,
          ownerName:
            input.ownerName !== undefined ? input.ownerName.trim().slice(0, 120) : undefined,
          category: input.category,
          area: input.area !== undefined ? input.area.trim().slice(0, 200) : undefined,
          city: input.city !== undefined ? input.city.trim().slice(0, 120) : undefined,
          operatingHours:
            input.operatingHours !== undefined
              ? input.operatingHours.trim().slice(0, 120)
              : undefined,
          businessSummary:
            input.businessSummary !== undefined
              ? input.businessSummary.trim().slice(0, 1500)
              : undefined,
          stage: input.stage,
          bannerSpec: nextBannerSpec,
          beforeImageUrl:
            input.beforeImageUrl !== undefined
              ? input.beforeImageUrl.slice(0, 300000)
              : undefined,
          afterImageUrl:
            input.afterImageUrl !== undefined ? input.afterImageUrl.slice(0, 300000) : undefined,
          published: input.published,
          distributionDate:
            input.distributionDate !== undefined
              ? input.distributionDate.slice(0, 60)
              : undefined,
          notes: input.notes !== undefined ? input.notes.trim().slice(0, 1500) : undefined,
          updatedAt: serverTimestamp(),
        });

        await updateDoc(doc(db, COLLECTION, id), patch);
        await syncPublicStatsFromCloud();

        const updated: Beneficiary = {
          ...current,
          businessName: input.businessName?.trim() ?? current.businessName,
          ownerName: input.ownerName?.trim() ?? current.ownerName,
          category: input.category ?? current.category,
          area: input.area?.trim() ?? current.area,
          city: input.city?.trim() ?? current.city,
          operatingHours:
            input.operatingHours !== undefined
              ? input.operatingHours.trim() || undefined
              : current.operatingHours,
          businessSummary: input.businessSummary?.trim() ?? current.businessSummary,
          stage: input.stage ?? current.stage,
          bannerSpec: nextBannerSpec,
          beforeImageUrl:
            input.beforeImageUrl !== undefined ? input.beforeImageUrl : current.beforeImageUrl,
          afterImageUrl:
            input.afterImageUrl !== undefined ? input.afterImageUrl : current.afterImageUrl,
          published: input.published !== undefined ? input.published : current.published,
          distributionDate:
            input.distributionDate !== undefined
              ? input.distributionDate || undefined
              : current.distributionDate,
          notes:
            input.notes !== undefined ? input.notes.trim() || undefined : current.notes,
          updatedAt: new Date().toISOString(),
        };

        return { data: updated, isPlaceholder: false, source: 'firestore' };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },

    async deleteBeneficiary(id) {
      const path = `${COLLECTION}/${id}`;
      try {
        await deleteDoc(doc(db, COLLECTION, id));
        await syncPublicStatsFromCloud();
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },

    async ensureFromRecommendation(recommendation) {
      try {
        const res = await this.listBeneficiaries();
        const items = res.data;
        const targetName = recommendation.businessName.trim().toLowerCase();
        const current = items.find(
          (item) =>
            item.recommendationId === recommendation.id ||
            item.businessName.trim().toLowerCase() === targetName,
        );

        const nowIso = new Date().toISOString();

        if (current) {
          const needsUpdate =
            current.stage !== 'installed' || !current.recommendationId || !current.distributionDate;
          if (needsUpdate) {
            const patch = stripUndefined({
              recommendationId: current.recommendationId ?? recommendation.id,
              stage: 'installed',
              distributionDate: current.distributionDate ?? nowIso,
              updatedAt: serverTimestamp(),
            });
            await updateDoc(doc(db, COLLECTION, current.id), patch);
            const updated: Beneficiary = {
              ...current,
              recommendationId: current.recommendationId ?? recommendation.id,
              stage: 'installed',
              distributionDate: current.distributionDate ?? nowIso,
              updatedAt: nowIso,
            };
            return { beneficiary: updated, created: false };
          }
          return { beneficiary: current, created: false };
        }

        const { area, city } = splitAddress(recommendation.fullAddress);
        const noteParts = [`Otomatis masuk dari rekomendasi ${recommendation.referenceCode}.`];
        if (recommendation.reviewNote?.trim()) {
          noteParts.push(`Catatan: ${recommendation.reviewNote.trim()}`);
        }

        const id = `ben_rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const recordNumber = generateReferenceCode('BEN');
        const payload = {
          recordNumber,
          businessName: recommendation.businessName.trim().slice(0, 140),
          ownerName: (recommendation.ownerName?.trim() || 'Belum dicatat').slice(0, 120),
          category: recommendation.category,
          area: area.slice(0, 200),
          city: city.slice(0, 120),
          businessSummary: recommendation.reason.trim().slice(0, 1500),
          recommendationId: recommendation.id.slice(0, 128),
          stage: 'installed',
          bannerSpec: {
            material: 'Kanvas matte luar ruang',
            dimensions: '150 × 60 cm',
            mountingType: 'Tali gantung dengan mata ayam',
          },
          published: false,
          distributionDate: nowIso,
          notes: noteParts.join(' ').slice(0, 1500),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(doc(db, COLLECTION, id), payload);

        const createdRecord: Beneficiary = {
          id,
          recordNumber,
          businessName: payload.businessName,
          ownerName: payload.ownerName,
          category: payload.category,
          area: payload.area,
          city: payload.city,
          businessSummary: payload.businessSummary,
          recommendationId: payload.recommendationId,
          stage: 'installed',
          bannerSpec: payload.bannerSpec,
          published: false,
          distributionDate: nowIso,
          notes: payload.notes,
          isDemo: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        return { beneficiary: createdRecord, created: true };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, COLLECTION);
      }
    },
  };
}

export const beneficiaryService: BeneficiaryService = createFirestoreBeneficiaryService();
export const listBeneficiaries = beneficiaryService.listBeneficiaries;
