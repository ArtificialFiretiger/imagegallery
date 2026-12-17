import type { ArtworkSlot } from '../types/gallery';

const DB_NAME = 'atelier30-gallery-db';
const DB_VERSION = 1;
const STORE_NAME = 'artwork_slots';
const STORAGE_KEY = 'slots_v1';

const CURATED_WORKS: Array<{ title: string; artist: string; year: string; aspect: number }> = [
  { title: 'Solstice Horizon IV', artist: 'Clara Lindqvist', year: '2024', aspect: 1.35 },
  { title: 'Mineral Study in Ochre', artist: 'Mateo Álvarez', year: '2023', aspect: 0.8 },
  { title: 'Cantilever & Silence', artist: 'Kenji Takahashi', year: '2025', aspect: 1.45 },
  { title: 'Nocturne Over the Seine', artist: 'Élodie Moreau', year: '2022', aspect: 1.25 },
  { title: 'bauhaus Equilibrium 05', artist: 'Lukas Weber', year: '2024', aspect: 1.0 },
  { title: 'Tidal Ink Wash', artist: 'Sora Watanabe', year: '2023', aspect: 0.78 },
  { title: 'Travertine Noon', artist: 'Giulia Conti', year: '2025', aspect: 1.33 },
  { title: 'Cobalt & Vermilion Field', artist: 'Arthur Pendelton', year: '2021', aspect: 0.85 },
  { title: 'Monolith in Fog', artist: 'Astrid Holm', year: '2024', aspect: 1.4 },
  { title: 'Botanical Herbarium VII', artist: 'Camille Laurent', year: '2023', aspect: 0.76 },
  { title: 'Brass Meridian', artist: 'Julian Vance', year: '2025', aspect: 1.0 },
  { title: 'Rain on Basalt', artist: 'Haruto Sato', year: '2024', aspect: 1.32 },
  { title: 'Sienna Strata', artist: 'Elena Rossi', year: '2022', aspect: 0.82 },
  { title: 'Archway at Dusk', artist: 'Marco Bellini', year: '2023', aspect: 1.28 },
  { title: 'Kinetik Grid No. 15', artist: 'Nadia Kowalski', year: '2025', aspect: 1.0 },
  { title: 'Winter Birch Reflection', artist: 'Freja Nyström', year: '2024', aspect: 1.42 },
  { title: 'Obsidian Resonance', artist: 'Viktor Kael', year: '2023', aspect: 0.78 },
  { title: 'Terracotta Courtyard', artist: 'Lucia Mendoza', year: '2024', aspect: 1.33 },
  { title: 'Chromatic Chord IX', artist: 'Samuel Osei', year: '2025', aspect: 1.25 },
  { title: 'Cypress & Shadow', artist: 'Chiara Ferraro', year: '2022', aspect: 0.75 },
  { title: 'Limestone Elevation', artist: 'Henrik Lind', year: '2024', aspect: 1.38 },
  { title: 'Gilded Geometry', artist: 'Mireille Delacroix', year: '2023', aspect: 1.0 },
  { title: 'Deep Pelagic Drift', artist: 'Maya Lin-Park', year: '2025', aspect: 1.35 },
  { title: 'Rust & Foundry Beam', artist: 'Owen Gallagher', year: '2022', aspect: 0.82 },
  { title: 'Alabaster Fold', artist: 'Ines Duarte', year: '2024', aspect: 1.3 },
  { title: 'Sumi Circle III', artist: 'Yuki Nakamura', year: '2023', aspect: 1.0 },
  { title: 'Aegean Twilight', artist: 'Nikos Papadakis', year: '2025', aspect: 1.4 },
  { title: 'Velvet Emerald Study', artist: 'Helena Vos', year: '2024', aspect: 0.8 },
  { title: 'Glasshouse Canopy', artist: 'Thomas Reid', year: '2023', aspect: 1.33 },
  { title: 'Zenithal Light XXX', artist: 'Atelier Curatorial', year: '2026', aspect: 1.45 },
];

export function createDefaultArtworks(): ArtworkSlot[] {
  return CURATED_WORKS.map((item, index) => ({
    index,
    title: item.title,
    artist: item.artist,
    year: item.year,
    isCustom: false,
    aspectRatio: item.aspect,
  }));
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadSavedArtworks(): Promise<ArtworkSlot[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STORAGE_KEY);
      req.onsuccess = () => {
        const data = req.result as ArtworkSlot[] | undefined;
        if (Array.isArray(data) && data.length === 30) {
          resolve(data);
        } else {
          resolve(createDefaultArtworks());
        }
      };
      req.onerror = () => resolve(createDefaultArtworks());
    });
  } catch {
    return createDefaultArtworks();
  }
}

export async function saveArtworks(slots: ArtworkSlot[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(slots, STORAGE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

const MAX_FIRESTORE_IMAGE_CHARS = 640_000;
const MAX_FIRESTORE_THUMB_CHARS = 38_000;

function encodeImageFit(
  img: HTMLImageElement,
  initialEdge: number,
  maxChars: number,
  qualities: number[]
): string {
  let edge = initialEdge;
  for (let pass = 0; pass < 3; pass++) {
    let width = img.naturalWidth || 1024;
    let height = img.naturalHeight || 768;
    if (width > edge || height > edge) {
      if (width >= height) {
        height = Math.max(1, Math.round((height / width) * edge));
        width = edge;
      } else {
        width = Math.max(1, Math.round((width / height) * edge));
        height = edge;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    for (const q of qualities) {
      const url = canvas.toDataURL('image/jpeg', q);
      if (url.length <= maxChars) return url;
    }
    edge = Math.round(edge * 0.72);
  }

  const fallbackCanvas = document.createElement('canvas');
  fallbackCanvas.width = 480;
  fallbackCanvas.height = Math.max(
    1,
    Math.round(((img.naturalHeight || 360) / (img.naturalWidth || 480)) * 480)
  );
  const ctx = fallbackCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');
  ctx.drawImage(img, 0, 0, fallbackCanvas.width, fallbackCanvas.height);
  return fallbackCanvas.toDataURL('image/jpeg', 0.6);
}

export function processImageFile(file: File): Promise<{
  imageUrl: string;
  aspectRatio: number;
  suggestedTitle: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const width = img.naturalWidth || 1024;
        const height = img.naturalHeight || 768;
        const aspectRatio = Math.max(0.45, Math.min(2.2, width / height));
        const imageUrl = encodeImageFit(img, 1400, MAX_FIRESTORE_IMAGE_CHARS, [0.85, 0.74, 0.62]);

        const cleanName = file.name
          .replace(/\.[^/.]+$/, '')
          .replace(/[-_]+/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        resolve({
          imageUrl,
          aspectRatio,
          suggestedTitle: cleanName ? cleanName.slice(0, 42) : 'Untitled Work',
        });
      };
      img.onerror = () => reject(new Error(`Unable to decode ${file.name}`));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error(`Unable to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

export function createCompactThumbnail(dataUrl: string): Promise<string> {
  if (dataUrl.length <= MAX_FIRESTORE_THUMB_CHARS) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        resolve(encodeImageFit(img, 320, MAX_FIRESTORE_THUMB_CHARS, [0.68, 0.54, 0.42]));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = dataUrl;
  });
}

export function ensureSlotImageFitsFirestore(dataUrl: string): Promise<string> {
  if (dataUrl.length <= MAX_FIRESTORE_IMAGE_CHARS) {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        resolve(encodeImageFit(img, 1100, MAX_FIRESTORE_IMAGE_CHARS, [0.76, 0.64, 0.52]));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Unable to compress image for Firestore.'));
    img.src = dataUrl;
  });
}
