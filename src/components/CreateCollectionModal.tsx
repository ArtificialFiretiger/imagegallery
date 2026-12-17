import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { GALLERIES } from '../data/galleries';
import { LIGHTING_ENVIRONMENTS } from '../data/lightingEnvironments';
import type { GalleryId, LightingId } from '../types/gallery';

export interface CreateCollectionFormValues {
  name: string;
  curator: string;
  description: string;
  galleryId: GalleryId;
  lightingId: LightingId;
  isPublic: boolean;
}

interface CreateCollectionModalProps {
  open: boolean;
  initialGalleryId?: GalleryId;
  isSignedIn: boolean;
  isSubmitting: boolean;
  errorMessage: string | null;
  onSubmit: (values: CreateCollectionFormValues) => void;
  onClose: () => void;
}

export default function CreateCollectionModal({
  open,
  initialGalleryId = 'white-cube',
  isSignedIn,
  isSubmitting,
  errorMessage,
  onSubmit,
  onClose,
}: CreateCollectionModalProps) {
  const [name, setName] = useState('');
  const [curator, setCurator] = useState('');
  const [description, setDescription] = useState('');
  const [galleryId, setGalleryId] = useState<GalleryId>(initialGalleryId);
  const [lightingId, setLightingId] = useState<LightingId>('soft-daylight');
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setGalleryId(initialGalleryId);
      setIsPublic(true);
      setValidationError(null);
    }
  }, [open, initialGalleryId]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setValidationError('Please enter a collection title.');
      return;
    }
    setValidationError(null);
    onSubmit({
      name: trimmed,
      curator: curator.trim(),
      description: description.trim(),
      galleryId,
      lightingId,
      isPublic,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: 'rgba(10, 10, 12, 0.82)' }}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl border border-white/12 bg-stone-950 text-stone-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-tight text-stone-50">
              Create Exhibition Collection
            </h2>
            <p className="mt-0.5 text-xs text-stone-400">
              Choose a starting gallery and lighting mood · Persisted in Firestore for 48 hours
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create collection modal"
            className="rounded-lg border border-white/10 bg-white/5 p-2 text-stone-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="curatorial-scroll overflow-y-auto p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label
                htmlFor="collection-title-input"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Collection Title
              </label>
              <input
                id="collection-title-input"
                type="text"
                maxLength={80}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g. Autumn Monolith & Daylight Study"
                className="w-full rounded-xl border border-white/15 bg-stone-900 px-3.5 py-2.5 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-400/70 focus:outline-none"
                autoFocus
              />
            </div>

            <div>
              <label
                htmlFor="collection-curator-input"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Curator or Studio (optional)
              </label>
              <input
                id="collection-curator-input"
                type="text"
                maxLength={60}
                value={curator}
                onChange={(e) => setCurator(e.target.value)}
                placeholder="e.g. Elena Vance"
                className="w-full rounded-xl border border-white/15 bg-stone-900 px-3.5 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-400/70 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="collection-note-input"
                className="block text-xs font-medium text-stone-300 mb-1.5"
              >
                Curatorial Note (optional)
              </label>
              <input
                id="collection-note-input"
                type="text"
                maxLength={280}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief exhibition overview"
                className="w-full rounded-xl border border-white/15 bg-stone-900 px-3.5 py-2 text-sm text-stone-100 placeholder:text-stone-500 focus:border-amber-400/70 focus:outline-none"
              />
            </div>
          </div>

          {/* Starting Gallery Selection */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-medium text-stone-300">
                Starting Architectural Gallery
              </span>
              <span className="text-xs text-stone-500">Switchable anytime in 3D</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {GALLERIES.map((g) => {
                const selected = g.id === galleryId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGalleryId(g.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400/75 bg-stone-900 text-stone-50'
                        : 'border-white/10 bg-stone-900/40 text-stone-300 hover:border-white/25 hover:bg-stone-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono tabular-nums text-amber-300/90">
                          {g.number}
                        </span>
                        <span className="font-medium truncate">{g.name}</span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-400 truncate">
                        {g.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {g.palette.swatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-3 h-3 rounded-sm border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Starting Lighting Environment */}
          <div>
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-medium text-stone-300">
                Starting Lighting Environment
              </span>
              <span className="text-xs text-stone-500">10 calibrated moods</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {LIGHTING_ENVIRONMENTS.map((env) => {
                const selected = env.id === lightingId;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => setLightingId(env.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400/75 bg-stone-900 text-stone-50'
                        : 'border-white/10 bg-stone-900/40 text-stone-300 hover:border-white/25 hover:bg-stone-900'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono tabular-nums text-amber-300/90">
                          {env.number}
                        </span>
                        <span className="font-medium truncate">{env.name}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {env.swatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-3 h-3 rounded-sm border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Visibility Setting */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-stone-900/40 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-stone-200">Exhibition Visibility</p>
              <p className="text-[11px] text-stone-400">
                Public exhibitions can be viewed by visitors; private ones appear only when you sign in.
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-stone-950 p-1">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  isPublic ? 'bg-amber-400 text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
                }`}
              >
                Public
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  !isPublic ? 'bg-amber-400 text-stone-950 font-semibold' : 'text-stone-300 hover:text-white'
                }`}
              >
                Private
              </button>
            </div>
          </div>

          {(validationError || errorMessage) && (
            <p className="text-xs text-rose-300">{validationError || errorMessage}</p>
          )}

          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-stone-400">
              {isSignedIn
                ? 'Saved to Cloud Firestore for 48 hours.'
                : 'You will be asked to sign in with Google when creating.'}
            </p>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/15 px-4 py-2 text-xs font-medium text-stone-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-xl bg-amber-400 px-5 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isSubmitting ? 'Creating…' : isSignedIn ? 'Create & Open Gallery' : 'Sign in & Create'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
