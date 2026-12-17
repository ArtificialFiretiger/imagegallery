export type GalleryId =
  | 'white-cube'
  | 'parisian-salon'
  | 'brutalist-rotunda'
  | 'kyoto-pavilion'
  | 'foundry-loft'
  | 'obsidian-vault'
  | 'mediterranean-cloister'
  | 'nordic-birch'
  | 'art-deco-hall'
  | 'glass-conservatory';

export type GalleryTopology =
  | 'white-cube'
  | 'parisian-salon'
  | 'brutalist-rotunda'
  | 'kyoto-pavilion'
  | 'foundry-loft'
  | 'obsidian-vault'
  | 'mediterranean-cloister'
  | 'nordic-birch'
  | 'art-deco-hall'
  | 'glass-conservatory';

export type SurfaceStyle =
  | 'plaster-white'
  | 'terrazzo'
  | 'prussian-wainscot'
  | 'oak-parquet'
  | 'board-concrete'
  | 'slate-stone'
  | 'cedar-slats'
  | 'basalt-tile'
  | 'aged-brick'
  | 'polished-concrete'
  | 'obsidian-plaster'
  | 'smoked-marble'
  | 'travertine'
  | 'terracotta-stone'
  | 'birch-plaster'
  | 'pale-limestone'
  | 'emerald-lacquer'
  | 'chevron-marble'
  | 'botanical-stone'
  | 'slate-monolith';

export type FrameStyle =
  | 'gallery-maple'
  | 'gilded-ornate'
  | 'raw-steel'
  | 'hinoki-cedar'
  | 'riveted-iron'
  | 'brushed-brass'
  | 'carved-limestone'
  | 'pale-ash'
  | 'deco-gold'
  | 'bronze-stanchion';

export interface ArtworkPlacement {
  slotIndex: number; // 0..29
  position: [number, number, number]; // center of artwork mount on wall/stanchion
  rotationY: number; // facing direction in radians
  scale?: number; // relative size multiplier (e.g. 0.65..1.45)
  viewDistance?: number; // ideal viewing distance in meters
}

export interface WallBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface GalleryPreset {
  id: GalleryId;
  number: string; // '01' .. '10'
  name: string;
  subtitle: string;
  architectureNote: string;
  topology: GalleryTopology;
  dimensions: {
    width: number;
    depth: number;
    height: number;
  };
  palette: {
    background: string;
    fogColor: string;
    fogDensity: number;
    wall: string;
    floor: string;
    ceiling: string;
    accent: string;
    frame: string;
    mat: string;
    swatch: [string, string, string];
  };
  surfaces: {
    wall: SurfaceStyle;
    floor: SurfaceStyle;
    frameStyle: FrameStyle;
  };
  lighting: {
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    keyColor: string;
    keyIntensity: number;
    keyPosition: [number, number, number];
    fillColor: string;
    fillIntensity: number;
    spotColor: string;
    spotIntensity: number;
    isDark: boolean;
  };
  spawn: {
    position: [number, number, number];
    lookAt: [number, number, number];
  };
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    radius?: number;
  };
  obstacles: WallBox[];
  placements: ArtworkPlacement[];
}

export interface ArtworkSlot {
  index: number; // 0..29
  title: string;
  artist: string;
  year: string;
  isCustom: boolean;
  imageUrl?: string; // Data URL for user-uploaded images
  aspectRatio: number; // width / height
}

export type LightingId =
  | 'soft-daylight'
  | 'north-overcast'
  | 'golden-hour'
  | 'warm-tungsten'
  | 'dramatic-pinspot'
  | 'blue-hour'
  | 'candlelight-nocturne'
  | 'rose-dawn'
  | 'emerald-shade'
  | 'lunar-silver';

export interface LightingEnvironment {
  id: LightingId;
  number: string; // '01' .. '10'
  name: string;
  subtitle: string;
  description: string;
  exposure: number;
  environmentIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  keyColor: string;
  keyIntensity: number;
  keyPosition: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  interiorGlowColor: string;
  interiorGlowIntensity: number;
  skyTint: string;
  skyTintWeight: number; // 0..1 blend with gallery backdrop
  fogDensityMultiplier: number;
  skylightEmissive: number;
  lampEmissive: number;
  swatch: [string, string, string];
  isDarkMood: boolean;
}

export interface TourKeyframe {
  t: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  cameraMode: CameraMode;
}

export interface RecordedTour {
  durationMs: number;
  recordedAt: number;
  galleryId: GalleryId;
  keyframes: TourKeyframe[];
}

export interface CollectionSummary {
  id: string;
  ownerId: string;
  isPublic: boolean;
  name: string;
  curator: string;
  description: string;
  galleryId: GalleryId;
  lightingId: LightingId;
  customCount: number;
  hasRecordedTour: boolean;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
  previewImages: string[];
}

export interface SavedCollection {
  id: string;
  ownerId: string;
  isPublic: boolean;
  name: string;
  curator: string;
  description: string;
  galleryId: GalleryId;
  lightingId: LightingId;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
  slots: ArtworkSlot[];
  recordedTour?: RecordedTour | null;
}

export interface SaveCollectionInput {
  name: string;
  curator: string;
  description: string;
  galleryId: GalleryId;
  lightingId: LightingId;
  isPublic?: boolean;
  slots: ArtworkSlot[];
  recordedTour?: RecordedTour | null;
}

export type CameraMode = 'walk' | 'overview';

