import {
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  Compass,
  Eye,
  Gamepad2,
  ImagePlus,
  Play,
  RotateCcw,
  Save,
  Square,
  SunMedium,
  Trash2,
} from 'lucide-react';
import type {
  ArtworkSlot,
  CameraMode,
  GalleryPreset,
  LightingEnvironment,
  RecordedTour,
} from '../types/gallery';

function formatTourTime(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface ControlDockProps {
  preset: GalleryPreset;
  lightingEnv: LightingEnvironment;
  activeSlot: ArtworkSlot;
  focusedArtwork: boolean;
  customCount: number;
  cameraMode: CameraMode;
  autoTour: boolean;
  isRecordingTour: boolean;
  isPlayingRecordedTour: boolean;
  recordedTour: RecordedTour | null;
  recordingElapsedMs: number;
  playbackElapsedMs: number;
  hudHidden: boolean;
  isSaving: boolean;
  isSavedOnServer: boolean;
  isOwner: boolean;
  hasUnsavedChanges: boolean;
  showTouchControls: boolean;
  saveBanner: { type: 'success' | 'error'; message: string } | null;
  onToggleHud: () => void;
  onOpenGalleries: () => void;
  onOpenLighting: () => void;
  onOpenUpload: (focusSlotIndex?: number) => void;
  onSaveCollection: () => void;
  onPrevArtwork: () => void;
  onNextArtwork: () => void;
  onToggleAutoTour: () => void;
  onToggleRecordTour: () => void;
  onTogglePlayRecordedTour: () => void;
  onClearRecordedTour: () => void;
  onToggleCameraMode: () => void;
  onToggleTouchControls: () => void;
  onResetView: () => void;
  onDismissFocus: () => void;
}

export default function ControlDock({
  preset,
  lightingEnv,
  activeSlot,
  focusedArtwork,
  customCount,
  cameraMode,
  autoTour,
  isRecordingTour,
  isPlayingRecordedTour,
  recordedTour,
  recordingElapsedMs,
  playbackElapsedMs,
  hudHidden,
  isSaving,
  isSavedOnServer,
  isOwner,
  hasUnsavedChanges,
  showTouchControls,
  saveBanner,
  onToggleHud,
  onOpenGalleries,
  onOpenLighting,
  onOpenUpload,
  onSaveCollection,
  onPrevArtwork,
  onNextArtwork,
  onToggleAutoTour,
  onToggleRecordTour,
  onTogglePlayRecordedTour,
  onClearRecordedTour,
  onToggleCameraMode,
  onToggleTouchControls,
  onResetView,
  onDismissFocus,
}: ControlDockProps) {
  const workNum = String(activeSlot.index + 1).padStart(2, '0');

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-20 flex justify-center px-2.5 sm:px-4"
      style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
    >
      <div
        className="pointer-events-auto flex max-w-full flex-col items-center transition-transform duration-300"
        style={{
          transform: hudHidden ? 'translateY(calc(100% - 26px))' : 'translateY(0)',
        }}
      >
      {/* Save status feedback */}
      {!hudHidden && saveBanner && (
        <div
          className={`mb-2 rounded-xl border px-4 py-2 text-xs font-medium shadow-lg ${
            saveBanner.type === 'error'
              ? 'border-rose-500/40 bg-rose-950/90 text-rose-100'
              : 'border-emerald-400/40 bg-stone-950/95 text-emerald-200'
          }`}
        >
          {saveBanner.message}
        </div>
      )}

      {/* Focused Artwork Museum Plaque Strip (appears cleanly above dock when inspecting a piece) */}
      {!hudHidden && focusedArtwork && (
        <div
          className="mb-2 flex items-center justify-between gap-5 rounded-xl border px-4 py-2.5 text-stone-100 shadow-lg w-full max-w-2xl"
          style={{
            backgroundColor: 'rgba(18, 18, 21, 0.92)',
            borderColor: 'rgba(255, 255, 255, 0.14)',
          }}
        >
          <div className="min-w-0 flex items-baseline gap-3">
            <span className="font-mono text-xs text-amber-300/90 tabular-nums shrink-0">
              No. {workNum}
            </span>
            <span className="font-serif text-lg font-medium truncate text-stone-50">
              {activeSlot.title}
            </span>
            <span className="hidden sm:inline text-xs text-stone-400 truncate">
              {activeSlot.artist}
              {activeSlot.year ? ` · ${activeSlot.year}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenUpload(activeSlot.index)}
              className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-medium text-stone-100 hover:bg-white/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Replace Slot
            </button>
            <button
              type="button"
              onClick={onDismissFocus}
              className="rounded-lg px-2 py-1 text-xs text-stone-400 hover:text-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Collapse / Expand Toggle */}
      <button
        type="button"
        onClick={onToggleHud}
        aria-label={hudHidden ? 'Show Controls' : 'Hide Controls'}
        className="mb-1.5 flex items-center gap-1.5 rounded-t-lg border border-b-0 px-3 py-1 text-xs font-medium text-stone-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
        style={{
          backgroundColor: 'rgba(20, 20, 22, 0.9)',
          borderColor: 'rgba(255, 255, 255, 0.12)',
        }}
      >
        {hudHidden ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Hide Controls</span>
          </>
        )}
      </button>

      {/* Unified Horizontal Control Dock */}
      <div
        className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 rounded-2xl border px-2.5 py-2 sm:px-3 sm:py-2.5 shadow-xl"
        style={{
          backgroundColor: 'rgba(18, 18, 21, 0.92)',
          borderColor: 'rgba(255, 255, 255, 0.14)',
        }}
      >
        {/* 10 Galleries Switcher */}
        <button
          type="button"
          onClick={onOpenGalleries}
          className="flex min-h-[38px] items-center gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-white/8 px-2.5 sm:px-3.5 py-2 text-xs font-medium text-stone-100 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Building2 className="w-4 h-4 text-amber-300" />
          <span>Galleries</span>
          <span className="font-mono text-stone-400 tabular-nums">{preset.number}/10</span>
        </button>

        {/* 10 Lighting Environments Switcher */}
        <button
          type="button"
          onClick={onOpenLighting}
          className="flex min-h-[38px] items-center gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-white/8 px-2.5 sm:px-3.5 py-2 text-xs font-medium text-stone-100 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          title={`Lighting: ${lightingEnv.name}`}
        >
          <SunMedium className="w-4 h-4 text-amber-300" />
          <span>Lighting</span>
          <span className="font-mono text-stone-400 tabular-nums">{lightingEnv.number}/10</span>
        </button>

        {/* 30-Image Upload Studio */}
        <button
          type="button"
          onClick={() => onOpenUpload()}
          className="flex min-h-[38px] items-center gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-white/8 px-2.5 sm:px-3.5 py-2 text-xs font-medium text-stone-100 hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ImagePlus className="w-4 h-4 text-amber-300" />
          <span className="hidden sm:inline">Upload Images</span>
          <span className="sm:hidden">Images</span>
          <span className="font-mono text-stone-400 tabular-nums">{customCount}/30</span>
        </button>

        {/* Save Collection (48h Firestore Storage) */}
        <button
          type="button"
          disabled={isSaving}
          onClick={onSaveCollection}
          title={
            isSavedOnServer && !isOwner
              ? 'Save your own copy of this exhibition to Firestore for 48 hours'
              : 'Save collection and images to Firestore for 48 hours'
          }
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
            !isSavedOnServer || !isOwner || hasUnsavedChanges
              ? 'border-amber-400/50 bg-amber-400 text-stone-950 hover:bg-amber-300'
              : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'
          }`}
        >
          {isSavedOnServer && isOwner && !hasUnsavedChanges && !isSaving ? (
            <Check className="w-4 h-4 text-emerald-300" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          <span>
            {isSaving
              ? 'Saving…'
              : !isSavedOnServer
              ? 'Save Collection'
              : !isOwner
              ? 'Save My Copy'
              : hasUnsavedChanges
              ? 'Save Changes'
              : 'Saved (48h)'}
          </span>
        </button>

        <div className="hidden sm:block h-6 w-px bg-white/10" aria-hidden="true" />

        {/* Artwork Tour Stepper (01 - 30) */}
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          <button
            type="button"
            onClick={onPrevArtwork}
            title="Previous artwork ([)"
            aria-label="Previous artwork"
            className="flex items-center justify-center rounded-lg p-1.5 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenUpload(activeSlot.index)}
            className="px-2.5 py-1 text-xs text-stone-200 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Inspect or replace current artwork"
          >
            <span className="font-mono tabular-nums text-stone-400 mr-1.5">
              {workNum}/30
            </span>
            <span className="max-w-[140px] inline-block truncate align-bottom">
              {activeSlot.title}
            </span>
          </button>
          <button
            type="button"
            onClick={onNextArtwork}
            title="Next artwork (])"
            aria-label="Next artwork"
            className="flex items-center justify-center rounded-lg p-1.5 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Auto Tour */}
        <button
          type="button"
          onClick={onToggleAutoTour}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            autoTour
              ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
              : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          {autoTour ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{autoTour ? 'Stop Tour' : 'Auto Tour'}</span>
        </button>

        {/* Record Camera Walkthrough */}
        <button
          type="button"
          onClick={onToggleRecordTour}
          title={
            isRecordingTour
              ? 'Stop recording camera walkthrough'
              : 'Record your camera walkthrough for playback later'
          }
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isRecordingTour
              ? 'border-rose-400/60 bg-rose-500/25 text-rose-100'
              : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          {isRecordingTour ? (
            <>
              <Square className="w-3.5 h-3.5 text-rose-300 fill-rose-300" />
              <span>Stop</span>
              <span className="font-mono tabular-nums text-rose-200">
                {formatTourTime(recordingElapsedMs)}
              </span>
            </>
          ) : (
            <>
              <Circle className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
              <span>{recordedTour ? 'Re-record' : 'Record'}</span>
            </>
          )}
        </button>

        {/* Playback Recorded Tour */}
        {recordedTour && !isRecordingTour && (
          <div className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/5 p-0.5 shrink-0">
            <button
              type="button"
              onClick={onTogglePlayRecordedTour}
              title={
                isPlayingRecordedTour
                  ? 'Stop recorded tour playback'
                  : 'Play back recorded walkthrough'
              }
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                isPlayingRecordedTour
                  ? 'bg-amber-400 text-stone-950 font-semibold'
                  : 'text-stone-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              {isPlayingRecordedTour ? (
                <>
                  <Square className="w-3 h-3" />
                  <span className="font-mono tabular-nums">
                    {formatTourTime(playbackElapsedMs)} / {formatTourTime(recordedTour.durationMs)}
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-amber-300" />
                  <span>Play Tour</span>
                  <span className="font-mono tabular-nums text-stone-400">
                    {formatTourTime(recordedTour.durationMs)}
                  </span>
                </>
              )}
            </button>
            {!isPlayingRecordedTour && (
              <button
                type="button"
                onClick={onClearRecordedTour}
                aria-label="Discard recorded tour"
                title="Discard recorded tour"
                className="rounded-lg p-1.5 text-stone-400 hover:text-rose-300 hover:bg-white/8 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        {/* Camera Mode: Walk vs Aerial Overview */}
        <button
          type="button"
          onClick={onToggleCameraMode}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            cameraMode === 'overview'
              ? 'border-sky-400/40 bg-sky-500/20 text-sky-100'
              : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white'
          }`}
          title="Toggle between Eye-Level Walkthrough and Aerial Architectural Overview"
        >
          {cameraMode === 'overview' ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span>Walk Mode</span>
            </>
          ) : (
            <>
              <Compass className="w-3.5 h-3.5" />
              <span>Aerial View</span>
            </>
          )}
        </button>

        {/* Touch Thumbstick Toggle (for mobile/iOS & iPad walkthrough) */}
        <button
          type="button"
          onClick={onToggleTouchControls}
          aria-label={showTouchControls ? 'Hide walk thumbstick' : 'Show walk thumbstick'}
          title={showTouchControls ? 'Hide walk thumbstick' : 'Show walk thumbstick'}
          className={`flex min-h-[38px] items-center justify-center rounded-xl border px-2.5 py-2 text-xs font-medium transition-colors shrink-0 cursor-pointer ${
            showTouchControls
              ? 'border-amber-400/40 bg-amber-400/15 text-amber-200'
              : 'border-white/10 bg-white/5 text-stone-300 hover:bg-white/10 hover:text-white'
          }`}
        >
          <Gamepad2 className="w-4 h-4" />
        </button>

        {/* Reset Position */}
        <button
          type="button"
          onClick={onResetView}
          aria-label="Reset camera to entrance"
          title="Return to gallery entrance"
          className="flex min-h-[38px] items-center justify-center rounded-xl border border-white/10 bg-white/5 p-2 text-stone-300 hover:bg-white/10 hover:text-white transition-colors shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>
      </div>
    </div>
  );
}
