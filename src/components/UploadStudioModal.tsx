import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  ImagePlus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { ArtworkSlot } from '../types/gallery';
import { processImageFile } from '../utils/artworkStorage';

interface UploadStudioModalProps {
  open: boolean;
  slots: ArtworkSlot[];
  highlightSlotIndex: number | null;
  isSaving?: boolean;
  onUpdateSlots: (nextSlots: ArtworkSlot[]) => void;
  onResetAll: () => void;
  onViewSlotIn3D: (slotIndex: number) => void;
  onSaveCollection?: () => void;
  onClose: () => void;
}

export default function UploadStudioModal({
  open,
  slots,
  highlightSlotIndex,
  isSaving = false,
  onUpdateSlots,
  onResetAll,
  onViewSlotIn3D,
  onSaveCollection,
  onClose,
}: UploadStudioModalProps) {
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const singleInputRef = useRef<HTMLInputElement | null>(null);
  const [targetSingleSlot, setTargetSingleSlot] = useState<number>(0);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!open) return null;

  const customCount = slots.filter((s) => s.isCustom).length;

  const handleBatchFiles = async (fileList: FileList | File[], startSlot?: number) => {
    const imageFiles = Array.from(fileList)
      .filter((f) => f.type.startsWith('image/'))
      .slice(0, 30);

    if (imageFiles.length === 0) {
      setStatusMessage('Select image files (PNG, JPG, WebP) to populate the 30 gallery positions.');
      return;
    }

    setIsProcessing(true);
    setStatusMessage(null);

    try {
      const processed = await Promise.all(imageFiles.map((file) => processImageFile(file)));
      const next = [...slots];

      if (typeof startSlot === 'number') {
        // Place starting from the chosen slot
        processed.forEach((item, offset) => {
          const idx = startSlot + offset;
          if (idx < 30) {
            next[idx] = {
              ...next[idx],
              title: item.suggestedTitle,
              artist: 'Uploaded Work',
              year: '2026',
              isCustom: true,
              imageUrl: item.imageUrl,
              aspectRatio: item.aspectRatio,
            };
          }
        });
      } else {
        // Fill empty (non-custom) slots first; if all occupied or > remaining, fill from 0
        const emptyIndices = next.filter((s) => !s.isCustom).map((s) => s.index);
        const targetIndices =
          emptyIndices.length >= processed.length
            ? emptyIndices.slice(0, processed.length)
            : Array.from({ length: processed.length }, (_, i) => i);

        processed.forEach((item, i) => {
          const idx = targetIndices[i];
          if (idx !== undefined && idx < 30) {
            next[idx] = {
              ...next[idx],
              title: item.suggestedTitle,
              artist: 'Uploaded Work',
              year: '2026',
              isCustom: true,
              imageUrl: item.imageUrl,
              aspectRatio: item.aspectRatio,
            };
          }
        });
      }

      onUpdateSlots(next);
      setStatusMessage(
        `Placed ${processed.length} ${processed.length === 1 ? 'image' : 'images'} into the 3D gallery.`
      );
    } catch {
      setStatusMessage('Some images could not be read. Please try standard JPEG, PNG, or WebP files.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFieldChange = (
    slotIndex: number,
    field: 'title' | 'artist' | 'year',
    value: string
  ) => {
    const next = [...slots];
    next[slotIndex] = { ...next[slotIndex], [field]: value };
    onUpdateSlots(next);
  };

  const handleSwapSlot = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= 30) return;
    const next = [...slots];
    const a = { ...next[fromIdx], index: toIdx };
    const b = { ...next[toIdx], index: fromIdx };
    next[fromIdx] = b;
    next[toIdx] = a;
    onUpdateSlots(next);
  };

  const handleClearSlot = (slotIndex: number) => {
    const next = [...slots];
    next[slotIndex] = {
      ...next[slotIndex],
      isCustom: false,
      imageUrl: undefined,
      title: `Curated Study ${String(slotIndex + 1).padStart(2, '0')}`,
      artist: 'Atelier Curatorial',
      year: '2026',
      aspectRatio: 1.33,
    };
    onUpdateSlots(next);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(10, 10, 12, 0.8)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl max-h-[90vh] flex flex-col rounded-2xl border border-white/12 bg-stone-950 text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-tight text-stone-50">
              Exhibition Studio — 30 Wall Positions
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              Upload up to 30 images to hang across every 3D gallery ·{' '}
              <span className="font-mono tabular-nums text-amber-300">
                {customCount}/30 custom works placed
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {onSaveCollection && (
              <button
                type="button"
                disabled={isSaving}
                onClick={onSaveCollection}
                className="flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-semibold text-stone-950 hover:bg-amber-300 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving…' : 'Save Collection (48h)'}</span>
              </button>
            )}
            {customCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setStatusMessage('Restored default curated museum collection.');
                }}
                className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-medium text-stone-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Curated Set</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close exhibition studio"
              className="rounded-lg border border-white/10 bg-white/5 p-2 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Batch Dropzone */}
        <div className="px-6 pt-5 pb-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingOver(false);
              if (e.dataTransfer.files?.length) {
                void handleBatchFiles(e.dataTransfer.files);
              }
            }}
            className={`flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-dashed px-5 py-4 transition-colors ${
              isDraggingOver
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-white/20 bg-stone-900/60'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-stone-800 text-amber-300">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-medium text-stone-100">
                  {isProcessing
                    ? 'Framing and hanging your images in 3D…'
                    : 'Drag & drop up to 30 images here, or browse files'}
                </p>
                <p className="text-xs text-stone-400">
                  Supports JPG, PNG, and WebP · Frames automatically adapt to each photo’s aspect ratio
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isProcessing}
              onClick={() => batchInputRef.current?.click()}
              className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
              <span>Select Up to 30 Images</span>
            </button>
          </div>

          {statusMessage && (
            <p className="mt-2 text-xs text-amber-200/90">{statusMessage}</p>
          )}

          <input
            ref={batchInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleBatchFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />
          <input
            ref={singleInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void handleBatchFiles(e.target.files, targetSingleSlot);
              }
              e.target.value = '';
            }}
          />
        </div>

        {/* 30-Slot Grid */}
        <div className="curatorial-scroll overflow-y-auto px-6 pb-6 pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {slots.map((slot) => {
            const num = String(slot.index + 1).padStart(2, '0');
            const isHighlighted = highlightSlotIndex === slot.index;
            return (
              <div
                key={slot.index}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (e.dataTransfer.files?.length) {
                    void handleBatchFiles(e.dataTransfer.files, slot.index);
                  }
                }}
                className={`flex flex-col rounded-xl border p-3 transition-colors ${
                  isHighlighted
                    ? 'border-amber-400 bg-stone-900'
                    : 'border-white/10 bg-stone-900/60 hover:border-white/20'
                }`}
              >
                {/* Slot Header */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-xs font-medium text-amber-300/90 tabular-nums">
                    Slot {num}
                  </span>
                  <span className="text-[11px] text-stone-400 whitespace-nowrap">
                    {slot.isCustom ? 'Uploaded' : 'Curated'}
                  </span>
                </div>

                {/* Preview Frame */}
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-white/10 bg-stone-950 flex items-center justify-center">
                  {slot.isCustom && slot.imageUrl ? (
                    <img
                      src={slot.imageUrl}
                      alt={slot.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center p-3 text-center">
                      <span className="font-serif text-sm italic text-stone-400 line-clamp-2">
                        {slot.title}
                      </span>
                      <span className="mt-1 text-[11px] text-stone-500">
                        Drop image to replace
                      </span>
                    </div>
                  )}
                </div>

                {/* Editable Plaque Info */}
                <div className="mt-2.5 space-y-1.5">
                  <input
                    type="text"
                    value={slot.title}
                    onChange={(e) => handleFieldChange(slot.index, 'title', e.target.value)}
                    placeholder="Artwork title"
                    className="w-full rounded-md border border-white/10 bg-stone-950 px-2 py-1 text-xs text-stone-100 focus:border-amber-400/60 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={slot.artist}
                    onChange={(e) => handleFieldChange(slot.index, 'artist', e.target.value)}
                    placeholder="Artist / Credit"
                    className="w-full rounded-md border border-white/10 bg-stone-950 px-2 py-1 text-[11px] text-stone-300 focus:border-amber-400/60 focus:outline-none"
                  />
                </div>

                {/* Slot Actions */}
                <div className="mt-2.5 pt-2 border-t border-white/8 flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTargetSingleSlot(slot.index);
                        singleInputRef.current?.click();
                      }}
                      title="Upload or replace this slot"
                      className="rounded-md border border-white/12 bg-white/8 px-2 py-1 text-[11px] font-medium text-stone-200 hover:bg-white/15 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {slot.isCustom ? 'Replace' : 'Upload'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onViewSlotIn3D(slot.index);
                        onClose();
                      }}
                      title="Walk to this slot in 3D"
                      aria-label={`Walk to slot ${num}`}
                      className="rounded-md border border-white/10 bg-white/5 p-1 text-stone-300 hover:bg-white/12 hover:text-white transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      disabled={slot.index === 0}
                      onClick={() => handleSwapSlot(slot.index, slot.index - 1)}
                      title="Move to previous slot"
                      aria-label="Move slot left"
                      className="rounded p-1 text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={slot.index === 29}
                      onClick={() => handleSwapSlot(slot.index, slot.index + 1)}
                      title="Move to next slot"
                      aria-label="Move slot right"
                      className="rounded p-1 text-stone-400 hover:text-white disabled:opacity-25 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {slot.isCustom && (
                      <button
                        type="button"
                        onClick={() => handleClearSlot(slot.index)}
                        title="Remove uploaded image"
                        aria-label="Remove uploaded image"
                        className="rounded p-1 text-stone-400 hover:text-rose-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
