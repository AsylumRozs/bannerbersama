import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { INITIAL_CAMPAIGN_SETTINGS } from '@/src/data/campaignData';
import { db, handleFirestoreError, OperationType, timestampToIso } from '@/src/lib/firebase';
import type {
  CampaignSettings,
  ContactInquiry,
  ContactInquiryInput,
  ServiceResult,
} from '@/src/types';

const SETTINGS_COLLECTION = 'settings';
const SETTINGS_DOC_ID = 'campaign';
const INQUIRIES_COLLECTION = 'contact_inquiries';
const SETTINGS_CACHE_KEY = 'bannerbersama_admin_settings_v2';
export const SETTINGS_UPDATED_EVENT = 'bannerbersama:settings-updated';

let memoryCache: CampaignSettings | null = null;
let listenerStarted = false;
let unsubscribeFn: Unsubscribe | null = null;

function mergeSettings(raw: Partial<CampaignSettings> | undefined): CampaignSettings {
  if (!raw) return INITIAL_CAMPAIGN_SETTINGS;
  return {
    campaignName: raw.campaignName?.trim() || INITIAL_CAMPAIGN_SETTINGS.campaignName,
    organizerName: raw.organizerName?.trim() || INITIAL_CAMPAIGN_SETTINGS.organizerName,
    tagline: raw.tagline ?? INITIAL_CAMPAIGN_SETTINGS.tagline,
    acceptingRecommendations:
      typeof raw.acceptingRecommendations === 'boolean'
        ? raw.acceptingRecommendations
        : INITIAL_CAMPAIGN_SETTINGS.acceptingRecommendations,
    serviceAreas: Array.isArray(raw.serviceAreas)
      ? raw.serviceAreas.slice(0, 20).map((s) => String(s).slice(0, 120))
      : INITIAL_CAMPAIGN_SETTINGS.serviceAreas,
    contactEmail: raw.contactEmail?.trim() || INITIAL_CAMPAIGN_SETTINGS.contactEmail,
    whatsappNumber: (raw.whatsappNumber ?? INITIAL_CAMPAIGN_SETTINGS.whatsappNumber).replace(
      /\D/g,
      '',
    ),
    whatsappDisplay: raw.whatsappDisplay ?? INITIAL_CAMPAIGN_SETTINGS.whatsappDisplay,
    instagramHandle: raw.instagramHandle ?? INITIAL_CAMPAIGN_SETTINGS.instagramHandle,
    instagramUrl: raw.instagramUrl ?? INITIAL_CAMPAIGN_SETTINGS.instagramUrl,
    googleFormUrl:
      raw.googleFormUrl && raw.googleFormUrl !== 'https://docs.google.com/forms/'
        ? raw.googleFormUrl
        : INITIAL_CAMPAIGN_SETTINGS.googleFormUrl,
    socialHandle: raw.socialHandle ?? raw.instagramHandle ?? INITIAL_CAMPAIGN_SETTINGS.socialHandle,
    transparencyNote: raw.transparencyNote ?? INITIAL_CAMPAIGN_SETTINGS.transparencyNote,
  };
}

function writeCache(next: CampaignSettings): void {
  memoryCache = next;
  try {
    window.localStorage.setItem(SETTINGS_CACHE_KEY, JSON.stringify(next));
  } catch {
    // Ignore cache write errors
  }
  window.dispatchEvent(new Event(SETTINGS_UPDATED_EVENT));
}

export function startCampaignSettingsSync(): void {
  if (listenerStarted || typeof window === 'undefined') return;
  listenerStarted = true;

  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  unsubscribeFn = onSnapshot(
    doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID),
    (snapshot) => {
      if (!snapshot.exists()) {
        writeCache(INITIAL_CAMPAIGN_SETTINGS);
        return;
      }
      writeCache(mergeSettings(snapshot.data() as Partial<CampaignSettings>));
    },
    (error) => {
      listenerStarted = false;
      unsubscribeFn = null;
      handleFirestoreError(error, OperationType.GET, path);
    },
  );
  void unsubscribeFn;
}

export function readCampaignSettings(): CampaignSettings {
  if (memoryCache) {
    return memoryCache;
  }
  try {
    const raw = window.localStorage.getItem(SETTINGS_CACHE_KEY);
    if (raw) {
      const parsed = mergeSettings(JSON.parse(raw) as Partial<CampaignSettings>);
      memoryCache = parsed;
      return parsed;
    }
  } catch {
    // Fallback to initial settings
  }
  return INITIAL_CAMPAIGN_SETTINGS;
}

export async function getCampaignSettings(): Promise<ServiceResult<CampaignSettings>> {
  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID));
    const data = snap.exists()
      ? mergeSettings(snap.data() as Partial<CampaignSettings>)
      : INITIAL_CAMPAIGN_SETTINGS;
    writeCache(data);
    return {
      data,
      isPlaceholder: !snap.exists(),
      source: 'firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateCampaignSettings(
  patch: Partial<CampaignSettings>,
): Promise<ServiceResult<CampaignSettings>> {
  const path = `${SETTINGS_COLLECTION}/${SETTINGS_DOC_ID}`;
  const merged = mergeSettings({
    ...readCampaignSettings(),
    ...patch,
  });

  try {
    await setDoc(doc(db, SETTINGS_COLLECTION, SETTINGS_DOC_ID), {
      campaignName: merged.campaignName.slice(0, 120),
      organizerName: merged.organizerName.slice(0, 160),
      tagline: merged.tagline.slice(0, 400),
      acceptingRecommendations: Boolean(merged.acceptingRecommendations),
      serviceAreas: merged.serviceAreas.slice(0, 20),
      contactEmail: merged.contactEmail.slice(0, 200),
      whatsappNumber: merged.whatsappNumber.replace(/\D/g, '').slice(0, 30),
      whatsappDisplay: merged.whatsappDisplay.slice(0, 60),
      instagramHandle: merged.instagramHandle.slice(0, 80),
      instagramUrl: merged.instagramUrl.slice(0, 300),
      googleFormUrl: merged.googleFormUrl.slice(0, 400),
      socialHandle: merged.socialHandle.slice(0, 80),
      transparencyNote: merged.transparencyNote.slice(0, 500),
      updatedAt: serverTimestamp(),
    });
    writeCache(merged);
    return {
      data: merged,
      isPlaceholder: false,
      source: 'firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetCampaignSettings(): Promise<ServiceResult<CampaignSettings>> {
  return updateCampaignSettings(INITIAL_CAMPAIGN_SETTINGS);
}

export async function submitContactInquiry(
  input: ContactInquiryInput,
): Promise<ServiceResult<ContactInquiry>> {
  const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `${INQUIRIES_COLLECTION}/${id}`;
  const nowIso = new Date().toISOString();

  const payload = {
    name: input.name.trim().slice(0, 120),
    email: input.email.trim().slice(0, 200),
    topic: (input.topic || 'general').slice(0, 60),
    message: input.message.trim().slice(0, 2000),
    submittedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, INQUIRIES_COLLECTION, id), payload);
    return {
      data: {
        id,
        name: payload.name,
        email: payload.email,
        topic: input.topic,
        message: payload.message,
        submittedAt: nowIso,
      },
      isPlaceholder: false,
      source: 'firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listContactInquiriesForAdmin(): Promise<ServiceResult<ContactInquiry[]>> {
  try {
    const q = query(
      collection(db, INQUIRIES_COLLECTION),
      orderBy('submittedAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    const items: ContactInquiry[] = snap.docs.map((d) => {
      const raw = d.data();
      const rawTopic = String(raw.topic ?? 'general');
      const validTopic: ContactInquiry['topic'] =
        rawTopic === 'recommendation-followup' ||
        rawTopic === 'press-media' ||
        rawTopic === 'local-collaboration'
          ? rawTopic
          : 'general';
      return {
        id: d.id,
        name: String(raw.name ?? ''),
        email: String(raw.email ?? ''),
        topic: validTopic,
        message: String(raw.message ?? ''),
        submittedAt: timestampToIso(raw.submittedAt, new Date().toISOString()),
      };
    });
    return {
      data: items,
      isPlaceholder: false,
      source: 'firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, INQUIRIES_COLLECTION);
  }
}

export async function deleteContactInquiry(id: string): Promise<void> {
  const path = `${INQUIRIES_COLLECTION}/${id}`;
  try {
    await deleteDoc(doc(db, INQUIRIES_COLLECTION, id));
    window.dispatchEvent(new Event('bannerbersama:data-updated'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
