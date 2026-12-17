import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  Clock,
  FolderPlus,
  Layers,
  Lock,
  LogIn,
  LogOut,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { GALLERIES, GALLERY_MAP } from '../data/galleries';
import { LIGHTING_ENVIRONMENTS, LIGHTING_MAP } from '../data/lightingEnvironments';
import type { CollectionSummary, GalleryId } from '../types/gallery';
import { formatTimeRemaining, getExpiryProgress } from '../utils/collectionsApi';

interface LandingPageProps {
  collections: CollectionSummary[];
  isLoading: boolean;
  errorMessage: string | null;
  openingId: string | null;
  user: User | null;
  authReady: boolean;
  isSigningIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onRefresh: () => void;
  onOpenCreate: (preselectedGalleryId?: GalleryId) => void;
  onOpenCollection: (id: string) => void;
  onDeleteCollection: (id: string) => Promise<void>;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_museum_gallery_1796488588183.jpg';

export default function LandingPage({
  collections,
  isLoading,
  errorMessage,
  openingId,
  user,
  authReady,
  isSigningIn,
  onSignIn,
  onSignOut,
  onRefresh,
  onOpenCreate,
  onOpenCollection,
  onDeleteCollection,
}: LandingPageProps) {
  const [heroError, setHeroError] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  // Tick remaining 48h countdown every 30s
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteCollection(id);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="h-full w-full overflow-y-auto curatorial-scroll bg-stone-950 text-stone-100">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-stone-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="font-serif text-2xl font-medium tracking-tight text-stone-50 whitespace-nowrap shrink-0"
          >
            Atelier 30
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-stone-300">
            <a
              href="#collections"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Collections
            </a>
            <a
              href="#spaces"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Spaces
            </a>
            <a
              href="#lighting"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Lighting
            </a>
            <a
              href="#retention"
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              48h Storage
            </a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            {authReady && (
              user ? (
                <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs text-stone-200">
                  <span className="max-w-[120px] truncate font-medium">
                    {user.displayName || user.email || 'Signed in'}
                  </span>
                  <button
                    type="button"
                    onClick={onSignOut}
                    title="Sign out"
                    aria-label="Sign out"
                    className="rounded-md p-1 text-stone-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={onSignIn}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-medium text-stone-100 hover:bg-white/15 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isSigningIn ? 'Signing in…' : 'Sign In'}</span>
                </button>
              )
            )}
            <button
              type="button"
              onClick={() => onOpenCreate()}
              className="flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Create Collection</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Split Section */}
      <section id="top" className="mx-auto max-w-7xl px-6 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <p className="text-xs text-stone-400">
                10 Architectural Galleries
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                30 Framed Positions
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                10 Lighting Moods
              </p>

              <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-stone-50 leading-[1.08] text-balance">
                Walk Through Curated 3D Exhibitions
              </h1>

              <p className="max-w-prose text-base leading-relaxed text-stone-400">
                Build an exhibition collection, hang up to 30 uploaded photographs or artworks at
                varied wall scales, switch between ten architectural rooms and lighting atmospheres,
                and save your space for 48 hours.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <button
                type="button"
                onClick={() => onOpenCreate()}
                className="flex items-center gap-2.5 rounded-xl bg-amber-400 px-5 py-3 text-sm font-semibold text-stone-950 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Create New Collection</span>
              </button>

              <a
                href="#collections"
                className="flex items-center gap-1.5 text-sm font-medium text-stone-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>Browse Active Collections</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="relative h-full min-h-[300px] sm:min-h-[360px] overflow-hidden rounded-2xl border border-white/10 bg-stone-900">
              {!heroError ? (
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Contemplative contemporary gallery space with warm travertine floor and framed works hung at varied heights"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-stone-900 via-stone-800 to-stone-950 p-10 text-center">
                  <Layers className="w-8 h-8 text-amber-300/80 mb-3" />
                  <p className="font-serif text-2xl text-stone-200">
                    Atelier 30 Architectural Pavilion
                  </p>
                  <p className="mt-1 text-xs text-stone-400">
                    10 Three.js Walkthrough Galleries · 30 Wall Positions
                  </p>
                </div>
              )}
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-stone-950/85 via-stone-950/35 to-transparent px-6 py-4"
              >
                <p className="text-xs text-stone-300">
                  Fig. 01
                  <span className="mx-2 text-stone-500" aria-hidden="true">
                    ·
                  </span>
                  Asymmetric wall curation in Soft Museum Daylight
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Saved Collections Grid */}
      <section
        id="collections"
        className="border-t border-white/10 bg-stone-950 py-14"
      >
        <div className="mx-auto max-w-7xl px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-stone-50">
                Active Collections
              </h2>
              <p className="mt-1 text-sm text-stone-400">
                <span className="font-mono tabular-nums text-stone-200">
                  {collections.length}
                </span>{' '}
                {collections.length === 1 ? 'saved collection' : 'saved collections'}
                <span className="mx-2 text-stone-600" aria-hidden="true">
                  ·
                </span>
                Automatically removed 48 hours after last save
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoading}
                className="flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-stone-200 hover:bg-white/10 hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenCreate()}
                className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5 text-amber-300" />
                <span>New Collection</span>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={onRefresh}
                className="rounded-lg border border-rose-400/30 px-3 py-1 text-xs font-medium hover:bg-rose-500/20 transition-colors cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {isLoading && collections.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-72 rounded-2xl border border-white/10 bg-stone-900/50 p-5"
                >
                  <div className="h-32 rounded-xl bg-stone-800/60" />
                  <div className="mt-4 h-4 w-2/3 rounded bg-stone-800/60" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-stone-800/40" />
                </div>
              ))}
            </div>
          ) : collections.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-stone-900/40 px-6 py-14 text-center">
              <p className="font-serif text-2xl font-medium text-stone-100">
                No Saved Collections Yet
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-stone-400">
                Create a collection to arrange up to 30 images inside any of our 10 3D galleries.
                Saved exhibitions remain hosted for 48 hours.
              </p>
              <button
                type="button"
                onClick={() => onOpenCreate()}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-semibold text-stone-950 hover:bg-amber-300 transition-colors whitespace-nowrap cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Create First Collection</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {collections.map((col) => {
                const gallery = GALLERY_MAP[col.galleryId] ?? GALLERIES[0];
                const lighting = LIGHTING_MAP[col.lightingId] ?? LIGHTING_ENVIRONMENTS[0];
                const timeLeft = formatTimeRemaining(col.expiresAt, now);
                const progress = getExpiryProgress(col.expiresAt, now);
                const isOpening = openingId === col.id;
                const isConfirming = confirmDeleteId === col.id;

                return (
                  <article
                    key={col.id}
                    className="flex flex-col rounded-2xl border border-white/10 bg-stone-900/60 overflow-hidden hover:border-white/22 transition-colors"
                  >
                    {/* Preview Strip */}
                    <button
                      type="button"
                      onClick={() => onOpenCollection(col.id)}
                      className="relative h-44 w-full overflow-hidden border-b border-white/10 bg-stone-950 text-left cursor-pointer group"
                    >
                      {col.previewImages.length > 0 ? (
                        <div
                          className={`grid h-full w-full gap-0.5 bg-stone-950 ${
                            col.previewImages.length === 1
                              ? 'grid-cols-1'
                              : col.previewImages.length === 2
                              ? 'grid-cols-2'
                              : col.previewImages.length === 3
                              ? 'grid-cols-3'
                              : 'grid-cols-2 grid-rows-2'
                          }`}
                        >
                          {col.previewImages.map((src, idx) => (
                            <img
                              key={idx}
                              src={src}
                              alt={`${col.name} preview ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover group-hover:opacity-90 transition-opacity"
                            />
                          ))}
                        </div>
                      ) : (
                        <div
                          className="flex h-full w-full flex-col justify-between p-5"
                          style={{
                            background: `linear-gradient(135deg, ${gallery.palette.wall} 0%, ${gallery.palette.floor} 55%, ${gallery.palette.background} 100%)`,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="font-mono text-xs font-medium px-2 py-0.5 rounded bg-stone-950/75 text-stone-100"
                            >
                              Space {gallery.number}
                            </span>
                            <div className="flex items-center gap-1">
                              {gallery.palette.swatch.map((hex, idx) => (
                                <span
                                  key={idx}
                                  className="w-3.5 h-3.5 rounded-sm border border-white/25"
                                  style={{ backgroundColor: hex }}
                                />
                              ))}
                            </div>
                          </div>
                          <div className="rounded-lg bg-stone-950/75 px-3 py-2 text-xs text-stone-200">
                            {gallery.name} · 30 Curated Studies Ready
                          </div>
                        </div>
                      )}
                    </button>

                    {/* Body */}
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-xs text-stone-400 truncate">
                          {gallery.name}
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          {lighting.name}
                          {col.hasRecordedTour && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-amber-300/90">Recorded tour</span>
                            </>
                          )}
                        </p>

                        <h3 className="mt-1.5 font-serif text-2xl font-medium text-stone-50 flex items-center gap-2 min-w-0">
                          <span className="truncate">{col.name}</span>
                          {!col.isPublic && (
                            <span
                              title="Private collection (visible only to you)"
                              className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/8 px-1.5 py-0.5 font-sans text-[10px] font-medium text-stone-300 shrink-0"
                            >
                              <Lock className="w-2.5 h-2.5" />
                              Private
                            </span>
                          )}
                        </h3>

                        {(col.curator || col.description) && (
                          <p className="mt-1 text-xs text-stone-400 line-clamp-2">
                            {col.curator ? `${col.curator}` : ''}
                            {col.curator && col.description ? ' — ' : ''}
                            {col.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 space-y-3">
                        {/* 48h Expiry Bar */}
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="flex items-center gap-1.5 font-mono tabular-nums text-amber-300/90">
                              <Clock className="w-3.5 h-3.5" />
                              {timeLeft}
                            </span>
                            <span className="font-mono tabular-nums text-stone-400">
                              {col.customCount}/30 uploaded
                            </span>
                          </div>
                          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className="h-full rounded-full bg-amber-400/80 transition-all"
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-2 border-t border-white/8 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={isOpening}
                            onClick={() => onOpenCollection(col.id)}
                            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-stone-100 hover:bg-amber-400 hover:text-stone-950 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <span>{isOpening ? 'Loading 3D Space…' : 'Enter 3D Gallery'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>

                          {user && col.ownerId === user.uid && (
                            isConfirming ? (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={deletingId === col.id}
                                  onClick={() => void handleConfirmDelete(col.id)}
                                  className="rounded-lg bg-rose-500/80 px-2.5 py-2 text-[11px] font-semibold text-white hover:bg-rose-500 transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  {deletingId === col.id ? 'Deleting…' : 'Delete'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="rounded-lg border border-white/15 px-2 py-2 text-[11px] text-stone-300 hover:text-white transition-colors cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(col.id)}
                                aria-label={`Delete ${col.name}`}
                                title="Delete collection and images from Firestore"
                                className="rounded-xl border border-white/10 bg-white/5 p-2 text-stone-400 hover:border-rose-400/40 hover:text-rose-300 transition-colors shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 10 Architectural Spaces Index */}
      <section id="spaces" className="border-t border-white/10 py-14">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-stone-50">
                10 Architectural Galleries
              </h2>
              <p className="mt-1 text-sm text-stone-400">
                Every collection can move freely between any room with varied artwork scaling across
                all 30 wall slots.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {GALLERIES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onOpenCreate(g.id)}
                className="group flex flex-col justify-between rounded-xl border border-white/10 bg-stone-900/40 p-4 text-left hover:border-amber-400/50 hover:bg-stone-900 transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs tabular-nums text-amber-300/90">
                      {g.number}
                    </span>
                    <div className="flex items-center gap-1">
                      {g.palette.swatch.map((hex, i) => (
                        <span
                          key={i}
                          className="w-3 h-3 rounded-sm border border-white/20"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-medium text-stone-100 group-hover:text-amber-200 transition-colors">
                    {g.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-400 line-clamp-2">{g.subtitle}</p>
                </div>

                <span className="mt-3 text-[11px] text-stone-400 group-hover:text-stone-200 transition-colors">
                  Create in space →
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 10 Lighting Environments + 48-Hour Retention Policy */}
      <section id="lighting" className="border-t border-white/10 py-14">
        <div className="mx-auto max-w-7xl px-6 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7">
            <h2 className="font-serif text-2xl font-medium tracking-tight text-stone-50">
              10 Universal Lighting Moods
            </h2>
            <p className="mt-1 text-sm text-stone-400 mb-5">
              Low-glare daylight, warm tungsten, dusk blue hour, and nocturnal atmospheres apply
              live across all spaces.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {LIGHTING_ENVIRONMENTS.map((env) => (
                <div
                  key={env.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-stone-900/40 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-stone-200">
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
                </div>
              ))}
            </div>
          </div>

          <div
            id="retention"
            className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-white/10 bg-stone-900/50 p-6"
          >
            <div>
              <p className="text-xs font-mono tabular-nums text-amber-300">48-Hour Cloud Hosting</p>
              <h2 className="mt-2 font-serif text-2xl font-medium text-stone-50">
                Persistent Firestore Retention
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-stone-400">
                Every saved collection—including its gallery layout, lighting selection, artwork
                plaques, recorded tours, and uploaded images—is persisted in Cloud Firestore for{' '}
                <strong className="font-medium text-stone-200">48 hours</strong> from the last save.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-stone-400">
                Collections persist across reloads and published deployments, and expire automatically
                after 48 hours. Saving changes refreshes the 48-hour window.
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-stone-400">
              <span>Max 30 images per collection</span>
              <span>Auto-purged after 48h</span>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-white/10 py-6">
        <div className="mx-auto max-w-7xl px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-500">
          <span className="font-serif text-sm text-stone-300">Atelier 30</span>
          <span>10 Galleries · 30 Wall Positions · 10 Lighting Moods · 48h Firestore Persistence</span>
        </div>
      </footer>
    </div>
  );
}
