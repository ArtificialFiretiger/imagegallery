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
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  ArtworkSlot,
  CollectionSummary,
  GalleryId,
  LightingId,
  RecordedTour,
  SaveCollectionInput,
  SavedCollection,
  TourKeyframe,
} from '../types/gallery';
import {
  createCompactThumbnail,
  createDefaultArtworks,
  ensureSlotImageFitsFirestore,
} from './artworkStorage';

const COLLECTION_TTL_MS = 48 * 60 * 60 * 1000;

interface FirestoreCollectionDoc {
  ownerId: string;
  name: string;
  curator: string;
  description: string;
  galleryId: GalleryId;
  lightingId: LightingId;
  isPublic: boolean;
  customCount: number;
  hasRecordedTour: boolean;
  previewThumbnails: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  expiresAtMs: number;
}

interface FirestoreSlotDoc {
  ownerId: string;
  index: number;
  title: string;
  artist: string;
  year: string;
  isCustom: boolean;
  imageUrl: string;
  aspectRatio: number;
  updatedAt?: Timestamp;
}

interface FirestoreTourDoc {
  ownerId: string;
  durationMs: number;
  recordedAt: number;
  galleryId: GalleryId;
  keyframes: TourKeyframe[];
  updatedAt?: Timestamp;
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function clampOptionalString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function clampAspectRatio(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return 1.33;
  return Number(Math.max(0.45, Math.min(2.2, num)).toFixed(3));
}

function slotDocId(index: number): string {
  return `slot-${String(index).padStart(2, '0')}`;
}

function generateCollectionId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24);
  const randBytes = new Uint8Array(4);
  crypto.getRandomValues(randBytes);
  const suffix = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return slug ? `${slug}-${suffix}` : `col-${suffix}`;
}

function timestampToMillis(ts: Timestamp | undefined, fallback: number): number {
  if (ts && typeof ts.toMillis === 'function') {
    return ts.toMillis();
  }
  return fallback;
}

function sanitizeRecordedTourForWrite(
  tour: RecordedTour | null | undefined,
  fallbackGalleryId: GalleryId
): Omit<FirestoreTourDoc, 'ownerId' | 'updatedAt'> | null {
  if (!tour || !Array.isArray(tour.keyframes) || tour.keyframes.length < 2) {
    return null;
  }
  const keyframes: TourKeyframe[] = tour.keyframes.slice(0, 3600).map((kf) => ({
    t: Math.max(0, Math.min(1800000, Math.round(kf.t))),
    x: Number(kf.x.toFixed(3)),
    y: Number(kf.y.toFixed(3)),
    z: Number(kf.z.toFixed(3)),
    yaw: Number(kf.yaw.toFixed(4)),
    pitch: Number(kf.pitch.toFixed(4)),
    cameraMode: kf.cameraMode === 'overview' ? 'overview' : 'walk',
  }));

  const durationMs = Math.max(
    200,
    Math.min(1800000, Math.round(tour.durationMs || keyframes[keyframes.length - 1].t))
  );

  return {
    durationMs,
    recordedAt: Math.max(0, Math.round(tour.recordedAt || Date.now())),
    galleryId: tour.galleryId || fallbackGalleryId,
    keyframes,
  };
}

async function prepareSlotsForStorage(
  slots: ArtworkSlot[]
): Promise<{
  normalizedSlots: ArtworkSlot[];
  previewThumbnails: string[];
  customCount: number;
}> {
  const defaults = createDefaultArtworks();
  const normalizedSlots: ArtworkSlot[] = [];

  for (let i = 0; i < 30; i++) {
    const raw = slots[i] ?? defaults[i];
    const title = clampString(raw?.title, defaults[i].title, 80);
    const artist = clampOptionalString(raw?.artist ?? defaults[i].artist, 60) || 'Atelier Curatorial';
    const year = clampOptionalString(raw?.year ?? defaults[i].year, 16) || '2026';
    const aspectRatio = clampAspectRatio(raw?.aspectRatio ?? defaults[i].aspectRatio);
    let isCustom = Boolean(raw?.isCustom && typeof raw?.imageUrl === 'string' && raw.imageUrl.startsWith('data:image/'));
    let imageUrl: string | undefined;

    if (isCustom && raw.imageUrl) {
      try {
        imageUrl = await ensureSlotImageFitsFirestore(raw.imageUrl);
      } catch {
        isCustom = false;
        imageUrl = undefined;
      }
    }

    normalizedSlots.push({
      index: i,
      title,
      artist,
      year,
      isCustom,
      ...(imageUrl ? { imageUrl } : {}),
      aspectRatio,
    });
  }

  const customSlots = normalizedSlots.filter((s) => s.isCustom && s.imageUrl);
  const previewThumbnails: string[] = [];
  for (const s of customSlots.slice(0, 4)) {
    if (!s.imageUrl) continue;
    const thumb = await createCompactThumbnail(s.imageUrl);
    if (thumb && thumb.length <= 45000 && thumb.startsWith('data:image/')) {
      previewThumbnails.push(thumb);
    }
  }

  return {
    normalizedSlots,
    previewThumbnails,
    customCount: customSlots.length,
  };
}

function isSlotCustomized(slot: ArtworkSlot, def: ArtworkSlot): boolean {
  return (
    slot.isCustom ||
    slot.title !== def.title ||
    slot.artist !== def.artist ||
    slot.year !== def.year ||
    Math.abs(slot.aspectRatio - def.aspectRatio) > 0.01
  );
}

async function purgeExpiredCollection(id: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  try {
    const colRef = doc(db, 'collections', id);
    const colSnap = await getDoc(colRef);
    if (!colSnap.exists()) return;
    const data = colSnap.data() as FirestoreCollectionDoc;
    if (data.ownerId !== uid) return;

    const slotsSnap = await getDocs(query(collection(db, 'collections', id, 'slots'), limit(30)));
    const batch = writeBatch(db);
    slotsSnap.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'collections', id, 'tours', 'main'));
    await batch.commit();
    await deleteDoc(colRef);
  } catch {
    // Ignore background cleanup failures gracefully
  }
}

export async function fetchCollections(currentUid: string | null = auth.currentUser?.uid ?? null): Promise<CollectionSummary[]> {
  const byId = new Map<string, FirestoreCollectionDoc>();
  const now = Date.now();
  const expiredOwnedIds: string[] = [];

  try {
    const publicQuery = query(
      collection(db, 'collections'),
      where('isPublic', '==', true),
      limit(40)
    );
    const publicSnap = await getDocs(publicQuery);
    publicSnap.forEach((d) => {
      byId.set(d.id, d.data() as FirestoreCollectionDoc);
    });

    if (currentUid) {
      const ownQuery = query(
        collection(db, 'collections'),
        where('ownerId', '==', currentUid),
        limit(40)
      );
      const ownSnap = await getDocs(ownQuery);
      ownSnap.forEach((d) => {
        byId.set(d.id, d.data() as FirestoreCollectionDoc);
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'collections');
  }

  const summaries: CollectionSummary[] = [];

  byId.forEach((data, id) => {
    const updatedAt = timestampToMillis(data.updatedAt, now);
    const createdAt = timestampToMillis(data.createdAt, updatedAt);
    const expiresAt = data.expiresAtMs || updatedAt + COLLECTION_TTL_MS;

    if (now >= expiresAt) {
      if (currentUid && data.ownerId === currentUid) {
        expiredOwnedIds.push(id);
      }
      return;
    }

    summaries.push({
      id,
      ownerId: data.ownerId,
      isPublic: Boolean(data.isPublic),
      name: data.name,
      curator: data.curator,
      description: data.description,
      galleryId: data.galleryId,
      lightingId: data.lightingId,
      customCount: data.customCount ?? 0,
      hasRecordedTour: Boolean(data.hasRecordedTour),
      createdAt,
      updatedAt,
      expiresAt,
      previewImages: Array.isArray(data.previewThumbnails) ? data.previewThumbnails.slice(0, 4) : [],
    });
  });

  if (expiredOwnedIds.length > 0) {
    void Promise.all(expiredOwnedIds.map((id) => purgeExpiredCollection(id)));
  }

  summaries.sort((a, b) => b.updatedAt - a.updatedAt);
  return summaries;
}

export async function fetchCollectionById(id: string): Promise<SavedCollection> {
  const path = `collections/${id}`;
  let colSnap;
  try {
    colSnap = await getDoc(doc(db, 'collections', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (!colSnap.exists()) {
    throw new Error('Collection not found or has expired after 48 hours.');
  }

  const meta = colSnap.data() as FirestoreCollectionDoc;
  const now = Date.now();
  const updatedAt = timestampToMillis(meta.updatedAt, now);
  const createdAt = timestampToMillis(meta.createdAt, updatedAt);
  const expiresAt = meta.expiresAtMs || updatedAt + COLLECTION_TTL_MS;

  if (now >= expiresAt) {
    if (auth.currentUser?.uid === meta.ownerId) {
      void purgeExpiredCollection(id);
    }
    throw new Error('Collection has expired after 48 hours.');
  }

  const defaults = createDefaultArtworks();

  try {
    const slotsSnap = await getDocs(query(collection(db, 'collections', id, 'slots'), limit(30)));
    slotsSnap.forEach((docSnap) => {
      const s = docSnap.data() as FirestoreSlotDoc;
      if (Number.isInteger(s.index) && s.index >= 0 && s.index < 30) {
        defaults[s.index] = {
          index: s.index,
          title: s.title,
          artist: s.artist,
          year: s.year,
          isCustom: Boolean(s.isCustom && s.imageUrl),
          ...(s.isCustom && s.imageUrl ? { imageUrl: s.imageUrl } : {}),
          aspectRatio: clampAspectRatio(s.aspectRatio),
        };
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `${path}/slots`);
  }

  let recordedTour: RecordedTour | null = null;
  if (meta.hasRecordedTour) {
    try {
      const tourSnap = await getDoc(doc(db, 'collections', id, 'tours', 'main'));
      if (tourSnap.exists()) {
        const t = tourSnap.data() as FirestoreTourDoc;
        if (Array.isArray(t.keyframes) && t.keyframes.length >= 2) {
          recordedTour = {
            durationMs: t.durationMs,
            recordedAt: t.recordedAt,
            galleryId: t.galleryId,
            keyframes: t.keyframes,
          };
        }
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `${path}/tours/main`);
    }
  }

  return {
    id,
    ownerId: meta.ownerId,
    isPublic: Boolean(meta.isPublic),
    name: meta.name,
    curator: meta.curator,
    description: meta.description,
    galleryId: meta.galleryId,
    lightingId: meta.lightingId,
    createdAt,
    updatedAt,
    expiresAt,
    slots: defaults,
    recordedTour,
  };
}

export async function createSavedCollection(
  payload: SaveCollectionInput
): Promise<SavedCollection> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to create and save collections.');
  }

  const name = clampString(payload.name, 'Untitled Exhibition', 80);
  const curator = clampOptionalString(payload.curator, 60);
  const description = clampOptionalString(payload.description, 280);
  const isPublic = payload.isPublic !== false;
  const id = generateCollectionId(name);
  const now = Date.now();
  const expiresAtMs = now + COLLECTION_TTL_MS;

  const { normalizedSlots, previewThumbnails, customCount } = await prepareSlotsForStorage(
    payload.slots
  );
  const cleanTour = sanitizeRecordedTourForWrite(payload.recordedTour, payload.galleryId);

  const colRef = doc(db, 'collections', id);
  try {
    await setDoc(colRef, {
      ownerId: user.uid,
      name,
      curator,
      description,
      galleryId: payload.galleryId,
      lightingId: payload.lightingId,
      isPublic,
      customCount,
      hasRecordedTour: Boolean(cleanTour),
      previewThumbnails,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      expiresAtMs,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `collections/${id}`);
  }

  const defaults = createDefaultArtworks();
  const batch = writeBatch(db);
  let hasBatchWrites = false;

  for (const slot of normalizedSlots) {
    if (isSlotCustomized(slot, defaults[slot.index])) {
      const sRef = doc(db, 'collections', id, 'slots', slotDocId(slot.index));
      batch.set(sRef, {
        ownerId: user.uid,
        index: slot.index,
        title: slot.title,
        artist: slot.artist,
        year: slot.year,
        isCustom: slot.isCustom,
        imageUrl: slot.isCustom && slot.imageUrl ? slot.imageUrl : '',
        aspectRatio: slot.aspectRatio,
        updatedAt: serverTimestamp(),
      });
      hasBatchWrites = true;
    }
  }

  if (cleanTour) {
    const tRef = doc(db, 'collections', id, 'tours', 'main');
    batch.set(tRef, {
      ownerId: user.uid,
      ...cleanTour,
      updatedAt: serverTimestamp(),
    });
    hasBatchWrites = true;
  }

  if (hasBatchWrites) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `collections/${id}/slots`);
    }
  }

  return {
    id,
    ownerId: user.uid,
    isPublic,
    name,
    curator,
    description,
    galleryId: payload.galleryId,
    lightingId: payload.lightingId,
    createdAt: now,
    updatedAt: now,
    expiresAt: expiresAtMs,
    slots: normalizedSlots,
    recordedTour: cleanTour
      ? {
          durationMs: cleanTour.durationMs,
          recordedAt: cleanTour.recordedAt,
          galleryId: cleanTour.galleryId,
          keyframes: cleanTour.keyframes,
        }
      : null,
  };
}

export async function updateSavedCollection(
  id: string,
  payload: SaveCollectionInput
): Promise<SavedCollection> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to save changes.');
  }

  const name = clampString(payload.name, 'Untitled Exhibition', 80);
  const curator = clampOptionalString(payload.curator, 60);
  const description = clampOptionalString(payload.description, 280);
  const isPublic = payload.isPublic !== false;
  const now = Date.now();
  const expiresAtMs = now + COLLECTION_TTL_MS;

  const colRef = doc(db, 'collections', id);
  let existingSnap;
  try {
    existingSnap = await getDoc(colRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `collections/${id}`);
  }

  if (!existingSnap.exists()) {
    throw new Error('Collection not found or has expired after 48 hours.');
  }
  const existingData = existingSnap.data() as FirestoreCollectionDoc;
  if (existingData.ownerId !== user.uid) {
    throw new Error('Only the exhibition creator can overwrite this collection.');
  }

  const { normalizedSlots, previewThumbnails, customCount } = await prepareSlotsForStorage(
    payload.slots
  );
  const cleanTour = sanitizeRecordedTourForWrite(payload.recordedTour, payload.galleryId);

  try {
    await updateDoc(colRef, {
      name,
      curator,
      description,
      galleryId: payload.galleryId,
      lightingId: payload.lightingId,
      isPublic,
      customCount,
      hasRecordedTour: Boolean(cleanTour),
      previewThumbnails,
      updatedAt: serverTimestamp(),
      expiresAtMs,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `collections/${id}`);
  }

  let existingSlotIds = new Set<string>();
  try {
    const existingSlotsSnap = await getDocs(
      query(collection(db, 'collections', id, 'slots'), limit(30))
    );
    existingSlotIds = new Set(existingSlotsSnap.docs.map((d) => d.id));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `collections/${id}/slots`);
  }

  const defaults = createDefaultArtworks();
  const batch = writeBatch(db);
  let hasBatchWrites = false;

  for (const slot of normalizedSlots) {
    const sId = slotDocId(slot.index);
    const sRef = doc(db, 'collections', id, 'slots', sId);
    if (isSlotCustomized(slot, defaults[slot.index])) {
      batch.set(sRef, {
        ownerId: user.uid,
        index: slot.index,
        title: slot.title,
        artist: slot.artist,
        year: slot.year,
        isCustom: slot.isCustom,
        imageUrl: slot.isCustom && slot.imageUrl ? slot.imageUrl : '',
        aspectRatio: slot.aspectRatio,
        updatedAt: serverTimestamp(),
      });
      hasBatchWrites = true;
    } else if (existingSlotIds.has(sId)) {
      batch.delete(sRef);
      hasBatchWrites = true;
    }
  }

  const tourRef = doc(db, 'collections', id, 'tours', 'main');
  if (cleanTour) {
    batch.set(tourRef, {
      ownerId: user.uid,
      ...cleanTour,
      updatedAt: serverTimestamp(),
    });
    hasBatchWrites = true;
  } else if (existingData.hasRecordedTour) {
    batch.delete(tourRef);
    hasBatchWrites = true;
  }

  if (hasBatchWrites) {
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `collections/${id}/slots`);
    }
  }

  const createdAt = timestampToMillis(existingData.createdAt, now);

  return {
    id,
    ownerId: user.uid,
    isPublic,
    name,
    curator,
    description,
    galleryId: payload.galleryId,
    lightingId: payload.lightingId,
    createdAt,
    updatedAt: now,
    expiresAt: expiresAtMs,
    slots: normalizedSlots,
    recordedTour: cleanTour
      ? {
          durationMs: cleanTour.durationMs,
          recordedAt: cleanTour.recordedAt,
          galleryId: cleanTour.galleryId,
          keyframes: cleanTour.keyframes,
        }
      : null,
  };
}

export async function deleteSavedCollection(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to delete collections.');
  }

  try {
    const slotsSnap = await getDocs(query(collection(db, 'collections', id, 'slots'), limit(30)));
    const batch = writeBatch(db);
    let hasChildren = false;
    slotsSnap.forEach((d) => {
      batch.delete(d.ref);
      hasChildren = true;
    });

    const tourSnap = await getDoc(doc(db, 'collections', id, 'tours', 'main'));
    if (tourSnap.exists()) {
      batch.delete(tourSnap.ref);
      hasChildren = true;
    }

    if (hasChildren) {
      await batch.commit();
    }

    await deleteDoc(doc(db, 'collections', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `collections/${id}`);
  }
}

export function formatTimeRemaining(expiresAt: number, now = Date.now()): string {
  const diff = expiresAt - now;
  if (diff <= 0) return 'Expired';
  const totalMinutes = Math.floor(diff / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours >= 1) {
    return `${hours}h ${String(minutes).padStart(2, '0')}m left`;
  }
  return `${Math.max(1, minutes)}m left`;
}

export function getExpiryProgress(expiresAt: number, now = Date.now()): number {
  const ttl = COLLECTION_TTL_MS;
  const remaining = Math.max(0, Math.min(ttl, expiresAt - now));
  return Math.round((remaining / ttl) * 100);
}
