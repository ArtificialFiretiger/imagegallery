import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';

const PORT = 3000;
const COLLECTION_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000; // sweep every 5 minutes
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB per image
const DATA_ROOT = path.resolve(process.cwd(), 'data');
const COLLECTIONS_DIR = path.join(DATA_ROOT, 'collections');

const VALID_GALLERY_IDS = new Set([
  'white-cube',
  'parisian-salon',
  'brutalist-rotunda',
  'kyoto-pavilion',
  'foundry-loft',
  'obsidian-vault',
  'mediterranean-cloister',
  'nordic-birch',
  'art-deco-hall',
  'glass-conservatory',
]);

const VALID_LIGHTING_IDS = new Set([
  'soft-daylight',
  'north-overcast',
  'golden-hour',
  'warm-tungsten',
  'dramatic-pinspot',
  'blue-hour',
  'candlelight-nocturne',
  'rose-dawn',
  'emerald-shade',
  'lunar-silver',
]);

interface StoredSlotRecord {
  index: number;
  title: string;
  artist: string;
  year: string;
  isCustom: boolean;
  aspectRatio: number;
  imageFile?: string;
  imageVersion?: number;
}

interface StoredTourKeyframe {
  t: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  cameraMode: 'walk' | 'overview';
}

interface StoredRecordedTour {
  durationMs: number;
  recordedAt: number;
  galleryId: string;
  keyframes: StoredTourKeyframe[];
}

interface StoredCollectionMeta {
  id: string;
  name: string;
  curator: string;
  description: string;
  galleryId: string;
  lightingId: string;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
  slots: StoredSlotRecord[];
  recordedTour?: StoredRecordedTour | null;
}

interface InputSlotPayload {
  index?: unknown;
  title?: unknown;
  artist?: unknown;
  year?: unknown;
  isCustom?: unknown;
  imageUrl?: unknown;
  aspectRatio?: unknown;
}

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

function ensureCollectionsDir(): void {
  fs.mkdirSync(COLLECTIONS_DIR, { recursive: true });
}

function isValidCollectionId(id: string): boolean {
  return /^[a-z0-9-]{6,48}$/.test(id);
}

function resolveCollectionDir(id: string): string | null {
  if (!isValidCollectionId(id)) return null;
  const resolved = path.resolve(COLLECTIONS_DIR, id);
  if (!resolved.startsWith(COLLECTIONS_DIR + path.sep)) return null;
  return resolved;
}

function resolveImageFile(collectionId: string, filename: string): string | null {
  const colDir = resolveCollectionDir(collectionId);
  if (!colDir) return null;
  if (!/^slot-(?:0\d|1\d|2\d)\.(jpg|png|webp)$/.test(filename)) return null;
  const imagesDir = path.join(colDir, 'images');
  const resolved = path.resolve(imagesDir, filename);
  if (!resolved.startsWith(imagesDir + path.sep)) return null;
  return resolved;
}

function clampString(val: unknown, fallback: string, maxLen: number): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function clampAspectRatio(val: unknown): number {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return 1.33;
  return Math.max(0.45, Math.min(2.2, num));
}

function sanitizeRecordedTour(raw: unknown, fallbackGalleryId: string): StoredRecordedTour | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.keyframes) || obj.keyframes.length < 2) return null;

  const keyframes: StoredTourKeyframe[] = [];
  const limit = Math.min(3600, obj.keyframes.length);
  let lastT = -1;

  for (let i = 0; i < limit; i++) {
    const kf = obj.keyframes[i] as Record<string, unknown> | null;
    if (!kf || typeof kf !== 'object') continue;
    const t = Number(kf.t);
    const x = Number(kf.x);
    const y = Number(kf.y);
    const z = Number(kf.z);
    const yaw = Number(kf.yaw);
    const pitch = Number(kf.pitch);
    if (
      !Number.isFinite(t) ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(z) ||
      !Number.isFinite(yaw) ||
      !Number.isFinite(pitch)
    ) {
      continue;
    }
    const clampedT = Math.max(lastT >= 0 ? lastT : 0, Math.min(1800000, t));
    lastT = clampedT;
    keyframes.push({
      t: clampedT,
      x: Math.max(-100, Math.min(100, x)),
      y: Math.max(-10, Math.min(100, y)),
      z: Math.max(-100, Math.min(100, z)),
      yaw: Math.max(-1000, Math.min(1000, yaw)),
      pitch: Math.max(-Math.PI, Math.min(Math.PI, pitch)),
      cameraMode: kf.cameraMode === 'overview' ? 'overview' : 'walk',
    });
  }

  if (keyframes.length < 2) return null;

  const durationMs = Math.max(
    keyframes[keyframes.length - 1].t,
    Number.isFinite(Number(obj.durationMs)) ? Math.min(1800000, Number(obj.durationMs)) : 0
  );
  const recordedAt = Number.isFinite(Number(obj.recordedAt)) ? Number(obj.recordedAt) : Date.now();
  const galleryId =
    typeof obj.galleryId === 'string' && VALID_GALLERY_IDS.has(obj.galleryId)
      ? obj.galleryId
      : fallbackGalleryId;

  return {
    durationMs,
    recordedAt,
    galleryId,
    keyframes,
  };
}

function padSlot(index: number): string {
  return String(index).padStart(2, '0');
}

function detectImageSignature(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

function parseDataImageUrl(
  dataUrl: string
): { buffer: Buffer; ext: 'jpg' | 'png' | 'webp' } | null {
  const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) return null;
  const detected = detectImageSignature(buffer);
  if (!detected) return null;
  return { buffer, ext: detected };
}

function deleteCollectionDir(colDir: string): void {
  try {
    fs.rmSync(colDir, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors on already-removed paths
  }
}

function readCollectionMeta(id: string): StoredCollectionMeta | null {
  const colDir = resolveCollectionDir(id);
  if (!colDir) return null;
  const metaPath = path.join(colDir, 'meta.json');
  if (!fs.existsSync(metaPath)) return null;

  try {
    const raw = fs.readFileSync(metaPath, 'utf8');
    const parsed = JSON.parse(raw) as StoredCollectionMeta;
    if (!parsed || typeof parsed.expiresAt !== 'number') {
      deleteCollectionDir(colDir);
      return null;
    }
    if (Date.now() >= parsed.expiresAt) {
      deleteCollectionDir(colDir);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function sweepExpiredCollections(): number {
  ensureCollectionsDir();
  const now = Date.now();
  let removed = 0;

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(COLLECTIONS_DIR, { withFileTypes: true });
  } catch {
    return 0;
  }

  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const colDir = resolveCollectionDir(entry.name);
    if (!colDir) {
      // Remove unexpected invalid folder name inside COLLECTIONS_DIR safely
      const candidate = path.resolve(COLLECTIONS_DIR, entry.name);
      if (candidate.startsWith(COLLECTIONS_DIR + path.sep)) {
        deleteCollectionDir(candidate);
        removed++;
      }
      continue;
    }

    const metaPath = path.join(colDir, 'meta.json');
    if (!fs.existsSync(metaPath)) {
      try {
        const stat = fs.statSync(colDir);
        if (now - stat.mtimeMs >= COLLECTION_TTL_MS) {
          deleteCollectionDir(colDir);
          removed++;
        }
      } catch {
        deleteCollectionDir(colDir);
        removed++;
      }
      continue;
    }

    try {
      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as StoredCollectionMeta;
      if (!meta || typeof meta.expiresAt !== 'number' || now >= meta.expiresAt) {
        deleteCollectionDir(colDir);
        removed++;
      }
    } catch {
      deleteCollectionDir(colDir);
      removed++;
    }
  }

  return removed;
}

function buildPublicImageUrl(collectionId: string, filename: string, version?: number): string {
  const v = typeof version === 'number' ? `?v=${version}` : '';
  return `/api/collections/${collectionId}/images/${filename}${v}`;
}

function toClientCollection(meta: StoredCollectionMeta) {
  return {
    id: meta.id,
    name: meta.name,
    curator: meta.curator,
    description: meta.description,
    galleryId: meta.galleryId,
    lightingId: meta.lightingId,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    expiresAt: meta.expiresAt,
    slots: meta.slots.map((s) => ({
      index: s.index,
      title: s.title,
      artist: s.artist,
      year: s.year,
      isCustom: Boolean(s.isCustom && s.imageFile),
      imageUrl:
        s.isCustom && s.imageFile
          ? buildPublicImageUrl(meta.id, s.imageFile, s.imageVersion)
          : undefined,
      aspectRatio: s.aspectRatio,
    })),
    recordedTour: meta.recordedTour ?? null,
  };
}

function toCollectionSummary(meta: StoredCollectionMeta) {
  const customSlots = meta.slots.filter((s) => s.isCustom && s.imageFile);
  return {
    id: meta.id,
    name: meta.name,
    curator: meta.curator,
    description: meta.description,
    galleryId: meta.galleryId,
    lightingId: meta.lightingId,
    customCount: customSlots.length,
    hasRecordedTour: Boolean(meta.recordedTour && meta.recordedTour.keyframes.length >= 2),
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    expiresAt: meta.expiresAt,
    previewImages: customSlots
      .slice(0, 4)
      .map((s) => buildPublicImageUrl(meta.id, s.imageFile!, s.imageVersion)),
  };
}

function generateCollectionId(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 22);
  const suffix = crypto.randomBytes(4).toString('hex');
  return slug ? `${slug}-${suffix}` : `col-${suffix}`;
}

function writeCollectionToDisk(params: {
  id: string;
  colDir: string;
  createdAt: number;
  existingMeta: StoredCollectionMeta | null;
  body: Record<string, unknown>;
}): StoredCollectionMeta {
  const { id, colDir, createdAt, existingMeta, body } = params;
  const now = Date.now();
  const expiresAt = now + COLLECTION_TTL_MS;

  const name = clampString(body.name, 'Untitled Exhibition', 80);
  const curator = clampString(body.curator, '', 60);
  const description = clampString(body.description, '', 280);
  const galleryId =
    typeof body.galleryId === 'string' && VALID_GALLERY_IDS.has(body.galleryId)
      ? body.galleryId
      : 'white-cube';
  const lightingId =
    typeof body.lightingId === 'string' && VALID_LIGHTING_IDS.has(body.lightingId)
      ? body.lightingId
      : 'soft-daylight';

  const rawSlots = Array.isArray(body.slots) ? (body.slots as InputSlotPayload[]) : [];
  const slotByIndex = new Map<number, InputSlotPayload>();
  for (const item of rawSlots) {
    if (!item || typeof item !== 'object') continue;
    const idx = Number(item.index);
    if (Number.isInteger(idx) && idx >= 0 && idx < 30) {
      slotByIndex.set(idx, item);
    }
  }

  fs.mkdirSync(colDir, { recursive: true });
  const imagesDir = path.join(colDir, 'images');
  const imagesTmpDir = path.join(colDir, `images_tmp_${crypto.randomBytes(4).toString('hex')}`);
  fs.mkdirSync(imagesTmpDir, { recursive: true });

  const existingByFile = new Map<string, StoredSlotRecord>();
  if (existingMeta) {
    for (const s of existingMeta.slots) {
      if (s.imageFile) existingByFile.set(s.imageFile, s);
    }
  }

  const storedSlots: StoredSlotRecord[] = [];

  try {
    for (let i = 0; i < 30; i++) {
      const input = slotByIndex.get(i);
      const title = clampString(input?.title, `Study ${padSlot(i + 1)}`, 80);
      const artist = clampString(input?.artist, 'Atelier Curatorial', 60);
      const year = clampString(input?.year, '2026', 16);
      const aspectRatio = clampAspectRatio(input?.aspectRatio);
      const wantsCustom = Boolean(input?.isCustom && typeof input?.imageUrl === 'string');

      let imageFile: string | undefined;
      let imageVersion: number | undefined;

      if (wantsCustom && typeof input?.imageUrl === 'string') {
        const url = input.imageUrl;

        if (url.startsWith('data:image/')) {
          const parsed = parseDataImageUrl(url);
          if (parsed) {
            const filename = `slot-${padSlot(i)}.${parsed.ext}`;
            fs.writeFileSync(path.join(imagesTmpDir, filename), parsed.buffer);
            imageFile = filename;
            imageVersion = now;
          }
        } else {
          // Reference to an already-saved image in this same collection
          const prefix = `/api/collections/${id}/images/`;
          if (url.startsWith(prefix)) {
            const rawName = url.slice(prefix.length).split('?')[0];
            const srcPath = resolveImageFile(id, rawName);
            if (srcPath && fs.existsSync(srcPath)) {
              const ext = path.extname(rawName).slice(1).toLowerCase();
              if (ext === 'jpg' || ext === 'png' || ext === 'webp') {
                const targetName = `slot-${padSlot(i)}.${ext}`;
                fs.copyFileSync(srcPath, path.join(imagesTmpDir, targetName));
                imageFile = targetName;
                const prev = existingByFile.get(rawName);
                imageVersion =
                  rawName === targetName && prev?.imageVersion ? prev.imageVersion : now;
              }
            }
          }
        }
      }

      storedSlots.push({
        index: i,
        title,
        artist,
        year,
        isCustom: Boolean(imageFile),
        aspectRatio,
        ...(imageFile ? { imageFile, imageVersion } : {}),
      });
    }

    // Atomically swap staging images directory so removed/replaced images are deleted from disk
    fs.rmSync(imagesDir, { recursive: true, force: true });
    fs.renameSync(imagesTmpDir, imagesDir);
  } catch (err) {
    fs.rmSync(imagesTmpDir, { recursive: true, force: true });
    throw err;
  }

  const recordedTour =
    'recordedTour' in body
      ? sanitizeRecordedTour(body.recordedTour, galleryId)
      : existingMeta?.recordedTour ?? null;

  const meta: StoredCollectionMeta = {
    id,
    name,
    curator,
    description,
    galleryId,
    lightingId,
    createdAt,
    updatedAt: now,
    expiresAt,
    slots: storedSlots,
    recordedTour,
  };

  fs.writeFileSync(path.join(colDir, 'meta.json'), JSON.stringify(meta, null, 2), 'utf8');
  return meta;
}

async function startServer() {
  ensureCollectionsDir();
  sweepExpiredCollections();
  setInterval(sweepExpiredCollections, CLEANUP_INTERVAL_MS).unref();

  const app = express();
  app.use(express.json({ limit: '48mb' }));

  // List active non-expired collections
  app.get('/api/collections', (_req, res) => {
    sweepExpiredCollections();
    const entries = fs.readdirSync(COLLECTIONS_DIR, { withFileTypes: true });
    const summaries = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const meta = readCollectionMeta(entry.name);
      if (meta) {
        summaries.push(toCollectionSummary(meta));
      }
    }

    summaries.sort((a, b) => b.updatedAt - a.updatedAt);
    res.json({
      collections: summaries,
      ttlHours: 48,
      serverTime: Date.now(),
    });
  });

  // Get single collection with all 30 slots
  app.get('/api/collections/:id', (req, res) => {
    const meta = readCollectionMeta(req.params.id);
    if (!meta) {
      res.status(404).json({ error: 'Collection not found or has expired after 48 hours.' });
      return;
    }
    res.json({ collection: toClientCollection(meta) });
  });

  // Create & save a new collection (48h TTL)
  app.post('/api/collections', (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const rawName = clampString(body.name, 'Untitled Exhibition', 80);
      const id = generateCollectionId(rawName);
      const colDir = resolveCollectionDir(id);
      if (!colDir) {
        res.status(400).json({ error: 'Invalid collection identifier.' });
        return;
      }

      const meta = writeCollectionToDisk({
        id,
        colDir,
        createdAt: Date.now(),
        existingMeta: null,
        body,
      });

      res.status(201).json({ collection: toClientCollection(meta) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save collection.';
      res.status(400).json({ error: message });
    }
  });

  // Update & save an existing collection (refreshes 48h TTL and prunes removed images)
  app.put('/api/collections/:id', (req, res) => {
    const { id } = req.params;
    const colDir = resolveCollectionDir(id);
    if (!colDir) {
      res.status(400).json({ error: 'Invalid collection identifier.' });
      return;
    }

    const existing = readCollectionMeta(id);
    if (!existing) {
      res.status(404).json({ error: 'Collection not found or has expired after 48 hours.' });
      return;
    }

    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const meta = writeCollectionToDisk({
        id,
        colDir,
        createdAt: existing.createdAt,
        existingMeta: existing,
        body,
      });
      res.json({ collection: toClientCollection(meta) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to update collection.';
      res.status(400).json({ error: message });
    }
  });

  // Delete a collection and its images immediately
  app.delete('/api/collections/:id', (req, res) => {
    const colDir = resolveCollectionDir(req.params.id);
    if (!colDir) {
      res.status(400).json({ error: 'Invalid collection identifier.' });
      return;
    }
    deleteCollectionDir(colDir);
    res.json({ deleted: true });
  });

  // Serve individual stored image files if collection is still active
  app.get('/api/collections/:id/images/:filename', (req, res) => {
    const meta = readCollectionMeta(req.params.id);
    if (!meta) {
      res.status(404).end();
      return;
    }

    const filePath = resolveImageFile(req.params.id, req.params.filename);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).end();
      return;
    }

    const ext = path.extname(filePath).slice(1).toLowerCase();
    const mime = MIME_BY_EXT[ext] ?? 'application/octet-stream';
    res.setHeader('Content-Type', mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(filePath);
  });

  // API 404 handler
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Atelier 30 server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
