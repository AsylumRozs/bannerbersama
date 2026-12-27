import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';

export interface PublicStatsSummary {
  bannersDelivered: number;
  businessesSupported: number;
  recommendationsReceived: number;
  pendingCount: number;
  reviewingCount: number;
  areasCovered: number;
}

export const EMPTY_PUBLIC_STATS: PublicStatsSummary = {
  bannersDelivered: 0,
  businessesSupported: 0,
  recommendationsReceived: 0,
  pendingCount: 0,
  reviewingCount: 0,
  areasCovered: 0,
};

const STATS_COLLECTION = 'public_stats';
const STATS_DOC_ID = 'summary';

export async function getPublicStats(): Promise<PublicStatsSummary> {
  const path = `${STATS_COLLECTION}/${STATS_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, STATS_COLLECTION, STATS_DOC_ID));
    if (!snap.exists()) {
      return EMPTY_PUBLIC_STATS;
    }
    const data = snap.data();
    return {
      bannersDelivered: Number(data.bannersDelivered ?? 0),
      businessesSupported: Number(data.businessesSupported ?? 0),
      recommendationsReceived: Number(data.recommendationsReceived ?? 0),
      pendingCount: Number(data.pendingCount ?? 0),
      reviewingCount: Number(data.reviewingCount ?? 0),
      areasCovered: Number(data.areasCovered ?? 0),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Recomputes public non-PII counters from Firestore collections.
 * Callable only when authenticated as an administrator.
 */
export async function syncPublicStatsFromCloud(): Promise<PublicStatsSummary> {
  const bensPath = 'beneficiaries';
  const recsPath = 'recommendations';
  try {
    const [bensSnap, recsSnap] = await Promise.all([
      getDocs(query(collection(db, bensPath), limit(500))),
      getDocs(query(collection(db, recsPath), limit(500))),
    ]);

    const beneficiaries = bensSnap.docs.map((d) => d.data());
    const recommendations = recsSnap.docs.map((d) => d.data());

    const bannersDelivered = beneficiaries.filter((item) => item.stage === 'installed').length;
    const businessesSupported = beneficiaries.length;
    const recommendationsReceived = recommendations.length;
    const pendingCount = recommendations.filter((item) => item.status === 'pending').length;
    const reviewingCount = recommendations.filter((item) => item.status === 'reviewing').length;

    const uniqueAreas = new Set(
      beneficiaries
        .map((item) => String(item.city ?? '').trim().toLowerCase())
        .filter((city) => city.length > 0 && city !== 'wilayah belum dirinci'),
    );

    const summary: PublicStatsSummary = {
      bannersDelivered,
      businessesSupported,
      recommendationsReceived,
      pendingCount,
      reviewingCount,
      areasCovered: uniqueAreas.size,
    };

    await setDoc(doc(db, STATS_COLLECTION, STATS_DOC_ID), {
      ...summary,
      updatedAt: serverTimestamp(),
    });

    window.dispatchEvent(new Event('bannerbersama:data-updated'));
    return summary;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${STATS_COLLECTION}/${STATS_DOC_ID}`);
  }
}
