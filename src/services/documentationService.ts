import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
} from 'firebase/firestore';
import { CAMPAIGN_IMAGES } from '@/src/data/campaignData';
import {
  db,
  handleFirestoreError,
  OperationType,
  stripUndefined,
  timestampToIso,
} from '@/src/lib/firebase';
import type { BusinessCategory, DocumentationEntry, ServiceResult } from '@/src/types';
import { generateReferenceCode } from '@/src/utils/format';

const COLLECTION = 'documentation';

export type DocumentationSort = 'latest' | 'oldest';

export interface DocumentationFilter {
  category?: BusinessCategory | 'all';
  query?: string;
  sort?: DocumentationSort;
}

export interface UpsertDocumentationInput {
  businessName: string;
  title: string;
  category: BusinessCategory;
  area: string;
  city: string;
  distributionDate: string;
  shortDescription: string;
  storyText: string;
  size: string;
  material: string;
  finish: string;
  mountedBy: string;
  beneficiaryId: string;
  coverImageUrl?: string;
  beforeImageUrl?: string;
  afterImageUrl?: string;
  published: boolean;
}

export interface DocumentationService {
  listDocumentation(
    filter?: DocumentationFilter,
  ): Promise<ServiceResult<DocumentationEntry[]>>;
  listAllDocumentationForAdmin(): Promise<ServiceResult<DocumentationEntry[]>>;
  getDocumentationById(id: string): Promise<ServiceResult<DocumentationEntry | null>>;
  getDocumentationByBeneficiaryId(
    beneficiaryId: string,
  ): Promise<ServiceResult<DocumentationEntry | null>>;
  createDocumentation(
    input: UpsertDocumentationInput,
  ): Promise<ServiceResult<DocumentationEntry>>;
  updateDocumentation(
    id: string,
    input: Partial<UpsertDocumentationInput>,
  ): Promise<ServiceResult<DocumentationEntry>>;
  deleteDocumentation(id: string): Promise<void>;
}

/**
 * Reconstructs the full UI DocumentationEntry shape from the compact
 * Firestore document (storing the after-installation image once to avoid
 * multiplying base64 size across 4 fields).
 */
function fromDoc(id: string, data: DocumentData): DocumentationEntry {
  const nowFallback = new Date().toISOString();
  const createdAt = timestampToIso(data.createdAt, nowFallback);
  const updatedAt = timestampToIso(data.updatedAt, createdAt);
  const businessName = String(data.businessName ?? '');
  const coverImage = String(data.coverImage ?? CAMPAIGN_IMAGES.heroWarung);
  const specs = (data.bannerSpecs ?? {}) as Record<string, unknown>;
  const story = Array.isArray(data.beneficiaryStory)
    ? data.beneficiaryStory.map((p) => String(p))
    : ['Cerita penerima manfaat belum dilengkapi.'];
  const fieldNotes = Array.isArray(data.fieldNotes)
    ? data.fieldNotes.map((n) => String(n))
    : ['Entri dicatat melalui panel administrator #BannerBersama.'];

  return {
    id,
    accessionNumber: String(data.accessionNumber ?? ''),
    title: String(data.title ?? ''),
    businessName,
    category: (data.category as BusinessCategory) ?? 'street-food',
    city: String(data.city ?? ''),
    area: String(data.area ?? ''),
    distributionDate: String(data.distributionDate ?? createdAt),
    publishedAt: String(data.publishedAt ?? createdAt),
    coverImage,
    coverAlt: String(data.coverAlt ?? `Foto sesudah pemasangan banner ${businessName}`),
    coverCaption: String(data.coverCaption ?? `Sesudah banner terpasang — ${businessName}`),
    beforePhoto: {
      id: `${id}-before`,
      src: coverImage,
      alt: `Foto sebelum pemasangan ${businessName}`,
      caption: 'Sebelum — Kondisi sebelum pemasangan banner.',
      aspect: '4/3',
      stage: 'before',
    },
    afterPhoto: {
      id: `${id}-after`,
      src: coverImage,
      alt: `Foto sesudah pemasangan banner ${businessName}`,
      caption: 'Sesudah — Banner telah terpasang di lokasi usaha.',
      aspect: '16/9',
      stage: 'final',
    },
    processPhotos: [],
    finalInstallationPhoto: {
      id: `${id}-final`,
      src: coverImage,
      alt: `Hasil akhir pemasangan banner ${businessName}`,
      caption: 'Sesudah — Banner telah terpasang di lokasi usaha.',
      aspect: '16/9',
      stage: 'final',
    },
    shortDescription: String(data.shortDescription ?? ''),
    beneficiaryStory: story,
    bannerSpecs: {
      size: String(specs.size ?? ''),
      material: String(specs.material ?? ''),
      finish: String(specs.finish ?? ''),
      mountedBy: String(specs.mountedBy ?? ''),
    },
    fieldNotes,
    beneficiaryId: typeof data.beneficiaryId === 'string' ? data.beneficiaryId : '',
    isDemo: false,
    published: Boolean(data.published),
    createdAt,
    updatedAt,
  };
}

function createFirestoreDocumentationService(): DocumentationService {
  return {
    async listDocumentation(filter = {}) {
      const category = filter.category ?? 'all';
      const search = (filter.query ?? '').trim().toLowerCase();
      const sort = filter.sort ?? 'latest';

      try {
        // Query MUST filter published == true to satisfy Firestore Security Rules
        const q = query(
          collection(db, COLLECTION),
          where('published', '==', true),
          limit(100),
        );
        const snap = await getDocs(q);
        const items = snap.docs
          .map((d) => fromDoc(d.id, d.data()))
          .filter((entry) => {
            if (category !== 'all' && entry.category !== category) {
              return false;
            }
            if (search) {
              const haystack = `${entry.businessName} ${entry.title} ${entry.city} ${entry.area} ${entry.accessionNumber}`.toLowerCase();
              return haystack.includes(search);
            }
            return true;
          })
          .sort((a, b) => {
            const diff =
              new Date(b.distributionDate).getTime() - new Date(a.distributionDate).getTime();
            return sort === 'latest' ? diff : -diff;
          });

        return {
          data: items,
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      }
    },

    async listAllDocumentationForAdmin() {
      try {
        const snap = await getDocs(query(collection(db, COLLECTION), limit(200)));
        const items = snap.docs
          .map((d) => fromDoc(d.id, d.data()))
          .sort(
            (a, b) =>
              new Date(b.distributionDate).getTime() - new Date(a.distributionDate).getTime(),
          );
        return {
          data: items,
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      }
    },

    async getDocumentationById(id) {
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

    async getDocumentationByBeneficiaryId(beneficiaryId) {
      try {
        const q = query(
          collection(db, COLLECTION),
          where('published', '==', true),
          where('beneficiaryId', '==', beneficiaryId),
          limit(1),
        );
        const snap = await getDocs(q);
        const first = snap.docs[0];
        return {
          data: first ? fromDoc(first.id, first.data()) : null,
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, COLLECTION);
      }
    },

    async createDocumentation(input) {
      const id = `doc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const path = `${COLLECTION}/${id}`;
      const nowIso = new Date().toISOString();
      const accessionNumber = generateReferenceCode('DOC');
      const coverImage = (
        input.afterImageUrl ||
        input.coverImageUrl ||
        CAMPAIGN_IMAGES.heroWarung
      ).slice(0, 350000);
      const paragraphs = input.storyText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 30)
        .map((line) => line.slice(0, 1500));

      const payload = {
        accessionNumber,
        title: input.title.trim().slice(0, 200),
        businessName: input.businessName.trim().slice(0, 140),
        category: input.category,
        city: input.city.trim().slice(0, 120),
        area: input.area.trim().slice(0, 200),
        distributionDate: (input.distributionDate || nowIso).slice(0, 60),
        publishedAt: nowIso,
        coverImage,
        coverAlt: `Foto sesudah pemasangan banner ${input.businessName.trim()}`.slice(0, 240),
        coverCaption: `Sesudah banner terpasang — ${input.businessName.trim()}`.slice(0, 240),
        shortDescription: input.shortDescription.trim().slice(0, 600),
        beneficiaryStory:
          paragraphs.length > 0 ? paragraphs : ['Cerita penerima manfaat belum dilengkapi.'],
        bannerSpecs: {
          size: input.size.trim().slice(0, 120),
          material: input.material.trim().slice(0, 160),
          finish: input.finish.trim().slice(0, 160),
          mountedBy: input.mountedBy.trim().slice(0, 160),
        },
        fieldNotes: ['Entri dicatat melalui panel administrator #BannerBersama.'],
        beneficiaryId: (input.beneficiaryId || '').slice(0, 128),
        published: Boolean(input.published),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(doc(db, COLLECTION, id), payload);
        window.dispatchEvent(new Event('bannerbersama:data-updated'));
        return {
          data: fromDoc(id, { ...payload, createdAt: nowIso, updatedAt: nowIso }),
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },

    async updateDocumentation(id, input) {
      const path = `${COLLECTION}/${id}`;
      try {
        const snap = await getDoc(doc(db, COLLECTION, id));
        if (!snap.exists()) {
          throw new Error('Entri dokumentasi tidak ditemukan.');
        }
        const current = fromDoc(snap.id, snap.data());

        const nextCover = (
          input.afterImageUrl ||
          input.coverImageUrl ||
          current.coverImage
        ).slice(0, 350000);
        const nextStory =
          input.storyText !== undefined
            ? input.storyText
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)
                .slice(0, 30)
                .map((line) => line.slice(0, 1500))
            : current.beneficiaryStory;

        const nextSpecs = {
          size: (input.size?.trim() ?? current.bannerSpecs.size).slice(0, 120),
          material: (input.material?.trim() ?? current.bannerSpecs.material).slice(0, 160),
          finish: (input.finish?.trim() ?? current.bannerSpecs.finish).slice(0, 160),
          mountedBy: (input.mountedBy?.trim() ?? current.bannerSpecs.mountedBy).slice(0, 160),
        };

        const patch = stripUndefined({
          title: input.title !== undefined ? input.title.trim().slice(0, 200) : undefined,
          businessName:
            input.businessName !== undefined
              ? input.businessName.trim().slice(0, 140)
              : undefined,
          category: input.category,
          area: input.area !== undefined ? input.area.trim().slice(0, 200) : undefined,
          city: input.city !== undefined ? input.city.trim().slice(0, 120) : undefined,
          distributionDate:
            input.distributionDate !== undefined
              ? input.distributionDate.slice(0, 60)
              : undefined,
          shortDescription:
            input.shortDescription !== undefined
              ? input.shortDescription.trim().slice(0, 600)
              : undefined,
          beneficiaryStory: nextStory.length > 0 ? nextStory : current.beneficiaryStory,
          coverImage: nextCover,
          bannerSpecs: nextSpecs,
          beneficiaryId:
            input.beneficiaryId !== undefined ? input.beneficiaryId.slice(0, 128) : undefined,
          published: input.published,
          updatedAt: serverTimestamp(),
        });

        await updateDoc(doc(db, COLLECTION, id), patch);
        window.dispatchEvent(new Event('bannerbersama:data-updated'));

        const nowIso = new Date().toISOString();
        return {
          data: fromDoc(id, {
            ...snap.data(),
            ...patch,
            createdAt: current.createdAt,
            updatedAt: nowIso,
          }),
          isPlaceholder: false,
          source: 'firestore',
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },

    async deleteDocumentation(id) {
      const path = `${COLLECTION}/${id}`;
      try {
        await deleteDoc(doc(db, COLLECTION, id));
        window.dispatchEvent(new Event('bannerbersama:data-updated'));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
  };
}

export const documentationService: DocumentationService = createFirestoreDocumentationService();
export const listDocumentationEntries = documentationService.listDocumentation;
export const getDocumentationEntryById = documentationService.getDocumentationById;
