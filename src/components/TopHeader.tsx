import { ArrowLeft } from 'lucide-react';
import type { GalleryPreset, LightingEnvironment } from '../types/gallery';
import { formatTimeRemaining } from '../utils/collectionsApi';

interface TopHeaderProps {
  collectionName: string;
  expiresAt: number | null;
  hasUnsavedChanges: boolean;
  preset: GalleryPreset;
  lightingEnv: LightingEnvironment;
  customCount: number;
  hudHidden: boolean;
  onBackToCollections: () => void;
}

export default function TopHeader({
  collectionName,
  expiresAt,
  hasUnsavedChanges,
  preset,
  lightingEnv,
  customCount,
  hudHidden,
  onBackToCollections,
}: TopHeaderProps) {
  if (hudHidden) return null;

  const statusText = hasUnsavedChanges
    ? 'Unsaved changes'
    : expiresAt
    ? formatTimeRemaining(expiresAt)
    : 'Draft';

  return (
    <header
      className="pointer-events-none fixed left-3 right-3 sm:left-6 sm:right-6 z-20 flex items-start justify-between gap-4 sm:gap-6"
      style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}
    >
      <div
        className="pointer-events-auto flex max-w-full items-center gap-2.5 sm:gap-3.5 rounded-xl border px-3 py-2 sm:px-3.5 sm:py-2.5 shadow-sm min-w-0"
        style={{
          backgroundColor: 'rgba(20, 20, 22, 0.88)',
          borderColor: 'rgba(255, 255, 255, 0.12)',
        }}
      >
        <button
          type="button"
          onClick={onBackToCollections}
          title="Return to Collections"
          className="flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/12 bg-white/8 px-2.5 py-1.5 text-xs font-medium text-stone-200 hover:bg-white/15 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Collections</span>
        </button>

        <div className="h-7 w-px bg-white/12 shrink-0" aria-hidden="true" />

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2 min-w-0">
            <h1 className="font-serif text-lg sm:text-xl font-medium tracking-tight text-stone-100 truncate max-w-[140px] sm:max-w-[240px]">
              {collectionName}
            </h1>
            <span className="text-stone-500 shrink-0" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-mono text-xs tabular-nums whitespace-nowrap shrink-0 ${
                hasUnsavedChanges ? 'text-amber-300' : 'text-stone-300'
              }`}
            >
              {statusText}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-stone-400 truncate max-w-[215px] sm:max-w-none">
            {preset.number}. {preset.name}
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span>{lightingEnv.name}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums">{customCount}/30 uploaded</span>
          </p>
        </div>
      </div>

      <div
        className="hidden lg:flex items-center gap-3 rounded-xl border px-3.5 py-2 text-xs text-stone-300 shadow-sm"
        style={{
          backgroundColor: 'rgba(20, 20, 22, 0.86)',
          borderColor: 'rgba(255, 255, 255, 0.12)',
        }}
      >
        <span className="whitespace-nowrap">WASD / Arrows to walk</span>
        <span className="text-stone-600" aria-hidden="true">
          ·
        </span>
        <span className="whitespace-nowrap">Drag to look</span>
        <span className="text-stone-600" aria-hidden="true">
          ·
        </span>
        <span className="whitespace-nowrap">Click artwork to focus</span>
      </div>
    </header>
  );
}
