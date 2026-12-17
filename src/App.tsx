import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ControlDock from './components/ControlDock';
import CreateCollectionModal, {
  type CreateCollectionFormValues,
} from './components/CreateCollectionModal';
import CuratorPasswordModal from './components/CuratorPasswordModal';
import GallerySwitcherModal from './components/GallerySwitcherModal';
import GalleryViewport from './components/GalleryViewport';
import LandingPage from './components/LandingPage';
import LightingSwitcherModal from './components/LightingSwitcherModal';
import TopHeader from './components/TopHeader';
import TouchJoystick from './components/TouchJoystick';
import UploadStudioModal from './components/UploadStudioModal';
import { GALLERIES, GALLERY_MAP } from './data/galleries';
import { LIGHTING_ENVIRONMENTS, LIGHTING_MAP } from './data/lightingEnvironments';
import {
  clearCuratorAuthentication,
  isCuratorAuthenticated,
  subscribeToCuratorAuth,
} from './lib/curatorAuth';
import type {
  ArtworkSlot,
  CameraMode,
  CollectionSummary,
  GalleryId,
  LightingId,
  RecordedTour,
} from './types/gallery';
import { createDefaultArtworks } from './utils/artworkStorage';
import {
  createSavedCollection,
  deleteSavedCollection,
  fetchCollectionById,
  fetchCollections,
  updateSavedCollection,
} from './utils/collectionsApi';

function formatErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  const raw = err.message;
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as { error?: string };
      if (parsed.error) return parsed.error;
    } catch {
      // Fall through to raw message
    }
  }
  if (
    raw.includes('auth/popup-closed-by-user') ||
    raw.includes('auth/cancelled-popup-request')
  ) {
    return 'Google sign-in was cancelled.';
  }
  return raw || fallback;
}

export default function App() {
  const [view, setView] = useState<'landing' | 'studio'>('landing');

  // Curator Password State (SecretPassword)
  const [isCurator, setIsCurator] = useState<boolean>(() => isCuratorAuthenticated());
  const [curatorModalOpen, setCuratorModalOpen] = useState<boolean>(false);
  const [curatorPendingAction, setCuratorPendingAction] = useState<(() => void) | null>(null);
  const [curatorActionDesc, setCuratorActionDesc] = useState<string | undefined>(undefined);

  // Landing Page Collection List State
  const [collections, setCollections] = useState<CollectionSummary[]>([]);
  const [isLoadingCollections, setIsLoadingCollections] = useState<boolean>(true);
  const [collectionsError, setCollectionsError] = useState<string | null>(null);
  const [openingId, setOpeningId] = useState<string | null>(null);

  // Create Collection Modal State
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [createInitialGalleryId, setCreateInitialGalleryId] = useState<GalleryId>('white-cube');
  const [isCreatingCollection, setIsCreatingCollection] = useState<boolean>(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Active 3D Studio Collection State
  const [collectionId, setCollectionId] = useState<string | null>(null);
  const [collectionOwnerId, setCollectionOwnerId] = useState<string | null>(null);
  const [collectionIsPublic, setCollectionIsPublic] = useState<boolean>(true);
  const [collectionName, setCollectionName] = useState<string>('Untitled Exhibition');
  const [collectionCurator, setCollectionCurator] = useState<string>('');
  const [collectionDescription, setCollectionDescription] = useState<string>('');
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveBanner, setSaveBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // 3D Gallery & Exhibition State
  const [activeGalleryId, setActiveGalleryId] = useState<GalleryId>('white-cube');
  const [activeLightingId, setActiveLightingId] = useState<LightingId>('soft-daylight');
  const [slots, setSlots] = useState<ArtworkSlot[]>(() => createDefaultArtworks());
  const [activeSlotIndex, setActiveSlotIndex] = useState<number>(0);
  const [focusedArtwork, setFocusedArtwork] = useState<boolean>(false);
  const [cameraMode, setCameraMode] = useState<CameraMode>('walk');
  const [autoTour, setAutoTour] = useState<boolean>(false);
  const [isRecordingTour, setIsRecordingTour] = useState<boolean>(false);
  const [isPlayingRecordedTour, setIsPlayingRecordedTour] = useState<boolean>(false);
  const [recordedTour, setRecordedTour] = useState<RecordedTour | null>(null);
  const [recordingElapsedMs, setRecordingElapsedMs] = useState<number>(0);
  const [playbackElapsedMs, setPlaybackElapsedMs] = useState<number>(0);
  const [hudHidden, setHudHidden] = useState<boolean>(false);

  const [galleriesModalOpen, setGalleriesModalOpen] = useState<boolean>(false);
  const [lightingModalOpen, setLightingModalOpen] = useState<boolean>(false);
  const [uploadModalOpen, setUploadModalOpen] = useState<boolean>(false);
  const [highlightSlotIndex, setHighlightSlotIndex] = useState<number | null>(null);

  const [glideTrigger, setGlideTrigger] = useState<{ slotIndex: number; seq: number } | null>(null);
  const [resetTrigger, setResetTrigger] = useState<number>(0);
  const touchMoveRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const userToggledTouchRef = useRef(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(pointer: coarse)').matches ||
      navigator.maxTouchPoints > 0
    );
  });

  const preset = GALLERY_MAP[activeGalleryId] ?? GALLERIES[0];
  const lightingEnv = LIGHTING_MAP[activeLightingId] ?? LIGHTING_ENVIRONMENTS[0];
  const customCount = useMemo(() => slots.filter((s) => s.isCustom).length, [slots]);
  const activeSlot = slots[activeSlotIndex] ?? slots[0];

  useEffect(() => {
    return subscribeToCuratorAuth((authed) => setIsCurator(authed));
  }, []);

  const requireCurator = useCallback(
    (action: () => void, description?: string) => {
      if (isCuratorAuthenticated()) {
        action();
      } else {
        setCuratorActionDesc(description);
        setCuratorPendingAction(() => action);
        setCuratorModalOpen(true);
      }
    },
    []
  );

  const handleCuratorLogout = useCallback(() => {
    clearCuratorAuthentication();
    setIsCurator(false);
  }, []);

  const loadCollectionsList = useCallback(async () => {
    setIsLoadingCollections(true);
    setCollectionsError(null);
    try {
      const list = await fetchCollections();
      setCollections(list);
    } catch (err) {
      setCollectionsError(
        formatErrorMessage(err, 'Unable to load collections from Cloud Firestore.')
      );
    } finally {
      setIsLoadingCollections(false);
    }
  }, []);

  useEffect(() => {
    void loadCollectionsList();
  }, [loadCollectionsList]);

  // Auto-dismiss transient save confirmation banner after 4.5s
  useEffect(() => {
    if (!saveBanner) return;
    const t = window.setTimeout(() => setSaveBanner(null), 4500);
    return () => window.clearTimeout(t);
  }, [saveBanner]);

  // Prevent iOS Safari document bounce, scroll & native pinch-zoom while walking inside the 3D studio
  useEffect(() => {
    if (view !== 'studio') return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';

    const preventSafariGesture = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };
    document.addEventListener('gesturestart', preventSafariGesture, { passive: false });
    document.addEventListener('gesturechange', preventSafariGesture, { passive: false });

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      document.removeEventListener('gesturestart', preventSafariGesture);
      document.removeEventListener('gesturechange', preventSafariGesture);
    };
  }, [view]);

  const handleOpenCreateModal = useCallback(
    (preselectedGalleryId?: GalleryId) => {
      requireCurator(
        () => {
          setCreateInitialGalleryId(preselectedGalleryId ?? 'white-cube');
          setCreateError(null);
          setCreateModalOpen(true);
        },
        'Enter the curator password (SecretPassword) to create a new exhibition.'
      );
    },
    [requireCurator]
  );

  const handleCreateCollection = useCallback(
    async (values: CreateCollectionFormValues) => {
      setIsCreatingCollection(true);
      setCreateError(null);
      try {
        const defaultSlots = createDefaultArtworks();
        const saved = await createSavedCollection({
          name: values.name,
          curator: values.curator,
          description: values.description,
          galleryId: values.galleryId,
          lightingId: values.lightingId,
          isPublic: values.isPublic,
          slots: defaultSlots,
        });

        setCollectionId(saved.id);
        setCollectionOwnerId(saved.ownerId);
        setCollectionIsPublic(saved.isPublic);
        setCollectionName(saved.name);
        setCollectionCurator(saved.curator);
        setCollectionDescription(saved.description);
        setExpiresAt(saved.expiresAt);
        setActiveGalleryId(saved.galleryId);
        setActiveLightingId(saved.lightingId);
        setSlots(saved.slots);
        setActiveSlotIndex(0);
        setFocusedArtwork(false);
        setAutoTour(false);
        setIsRecordingTour(false);
        setIsPlayingRecordedTour(false);
        setRecordedTour(null);
        setCameraMode('walk');
        setHudHidden(false);
        setHasUnsavedChanges(false);
        setSaveBanner({
          type: 'success',
          message: 'Collection created and saved to Cloud Firestore for 48 hours.',
        });

        setCreateModalOpen(false);
        setView('studio');
        void loadCollectionsList();
      } catch (err) {
        setCreateError(
          formatErrorMessage(err, 'Unable to create collection in Cloud Firestore.')
        );
      } finally {
        setIsCreatingCollection(false);
      }
    },
    [loadCollectionsList]
  );

  const handleOpenCollection = useCallback(async (id: string) => {
    setOpeningId(id);
    setCollectionsError(null);
    try {
      const loaded = await fetchCollectionById(id);
      setCollectionId(loaded.id);
      setCollectionOwnerId(loaded.ownerId);
      setCollectionIsPublic(loaded.isPublic);
      setCollectionName(loaded.name);
      setCollectionCurator(loaded.curator);
      setCollectionDescription(loaded.description);
      setExpiresAt(loaded.expiresAt);
      setActiveGalleryId(loaded.galleryId);
      setActiveLightingId(loaded.lightingId);
      setSlots(loaded.slots);
      setActiveSlotIndex(0);
      setFocusedArtwork(false);
      setAutoTour(false);
      setIsRecordingTour(false);
      setIsPlayingRecordedTour(false);
      setRecordedTour(loaded.recordedTour ?? null);
      setCameraMode('walk');
      setHudHidden(false);
      setHasUnsavedChanges(false);
      setSaveBanner(null);
      setView('studio');
    } catch (err) {
      setCollectionsError(
        formatErrorMessage(err, 'Collection could not be opened or has expired.')
      );
      void loadCollectionsList();
    } finally {
      setOpeningId(null);
    }
  }, [loadCollectionsList]);

  const handleDeleteCollection = useCallback(async (id: string) => {
    try {
      await deleteSavedCollection(id);
      setCollections((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      setCollectionsError(formatErrorMessage(err, 'Unable to delete collection.'));
      throw err;
    }
  }, []);

  const handleSaveCollection = useCallback(() => {
    requireCurator(
      async () => {
        setIsSaving(true);
        setSaveBanner(null);
        try {
          const payload = {
            name: collectionName,
            curator: collectionCurator,
            description: collectionDescription,
            galleryId: activeGalleryId,
            lightingId: activeLightingId,
            isPublic: collectionIsPublic,
            slots,
            recordedTour,
          };
          const saved = collectionId
            ? await updateSavedCollection(collectionId, payload)
            : await createSavedCollection(payload);

          setCollectionId(saved.id);
          setCollectionOwnerId(saved.ownerId);
          setCollectionIsPublic(saved.isPublic);
          setExpiresAt(saved.expiresAt);
          setSlots(saved.slots);
          setRecordedTour(saved.recordedTour ?? null);
          setHasUnsavedChanges(false);
          setSaveBanner({
            type: 'success',
            message: 'Saved to Cloud Firestore — hosted for 48 hours before automatic cleanup.',
          });
          void loadCollectionsList();
        } catch (err) {
          const message = formatErrorMessage(err, 'Failed to save collection.');
          setSaveBanner({ type: 'error', message });
        } finally {
          setIsSaving(false);
        }
      },
      'Enter the curator password (SecretPassword) to save changes to Firestore.'
    );
  }, [
    requireCurator,
    collectionId,
    collectionIsPublic,
    collectionName,
    collectionCurator,
    collectionDescription,
    activeGalleryId,
    activeLightingId,
    slots,
    recordedTour,
    loadCollectionsList,
  ]);

  const handleBackToCollections = useCallback(() => {
    setAutoTour(false);
    setIsRecordingTour(false);
    setIsPlayingRecordedTour(false);
    setFocusedArtwork(false);
    setGalleriesModalOpen(false);
    setLightingModalOpen(false);
    setUploadModalOpen(false);
    setView('landing');
    void loadCollectionsList();
  }, [loadCollectionsList]);

  const handleUpdateSlots = useCallback((nextSlots: ArtworkSlot[]) => {
    setSlots(nextSlots);
    setHasUnsavedChanges(true);
  }, []);

  const handleResetAllSlots = useCallback(() => {
    setSlots(createDefaultArtworks());
    setHasUnsavedChanges(true);
  }, []);

  const jumpToSlot = useCallback((idx: number) => {
    const wrapped = ((idx % 30) + 30) % 30;
    setIsPlayingRecordedTour(false);
    setActiveSlotIndex(wrapped);
    setFocusedArtwork(true);
    setCameraMode('walk');
    setGlideTrigger((prev) => ({ slotIndex: wrapped, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  const handlePrevArtwork = useCallback(() => {
    setAutoTour(false);
    setIsPlayingRecordedTour(false);
    jumpToSlot(activeSlotIndex - 1);
  }, [activeSlotIndex, jumpToSlot]);

  const handleNextArtwork = useCallback(() => {
    setAutoTour(false);
    setIsPlayingRecordedTour(false);
    jumpToSlot(activeSlotIndex + 1);
  }, [activeSlotIndex, jumpToSlot]);

  const handleSelectGallery = useCallback((id: GalleryId) => {
    setActiveGalleryId(id);
    setAutoTour(false);
    setIsPlayingRecordedTour(false);
    setFocusedArtwork(false);
    setCameraMode('walk');
    setActiveSlotIndex(0);
    setHasUnsavedChanges(true);
  }, []);

  const handleSelectLighting = useCallback((id: LightingId) => {
    setActiveLightingId(id);
    setHasUnsavedChanges(true);
  }, []);

  const handleToggleRecordTour = useCallback(() => {
    setIsRecordingTour((prev) => {
      if (!prev) {
        setAutoTour(false);
        setIsPlayingRecordedTour(false);
        setRecordingElapsedMs(0);
        return true;
      }
      return false;
    });
  }, []);

  const handleTogglePlayRecordedTour = useCallback(() => {
    if (!recordedTour) return;
    setIsPlayingRecordedTour((prev) => {
      if (!prev) {
        setAutoTour(false);
        setIsRecordingTour(false);
        setFocusedArtwork(false);
        setPlaybackElapsedMs(0);
        if (recordedTour.galleryId !== activeGalleryId) {
          setActiveGalleryId(recordedTour.galleryId);
        }
        return true;
      }
      return false;
    });
  }, [recordedTour, activeGalleryId]);

  const handleClearRecordedTour = useCallback(() => {
    setIsPlayingRecordedTour(false);
    setRecordedTour(null);
    setHasUnsavedChanges(true);
  }, []);

  // Global keyboard shortcuts inside 3D studio (H = toggle HUD, [ / ] = prev/next artwork, Esc = close modals)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        if (createModalOpen) setCreateModalOpen(false);
        else if (uploadModalOpen) setUploadModalOpen(false);
        else if (galleriesModalOpen) setGalleriesModalOpen(false);
        else if (lightingModalOpen) setLightingModalOpen(false);
        else if (view === 'studio') {
          setFocusedArtwork(false);
          setAutoTour(false);
        }
        return;
      }

      if (view !== 'studio' || uploadModalOpen || galleriesModalOpen || lightingModalOpen) return;

      if (e.key === 'h' || e.key === 'H') {
        setHudHidden((prev) => !prev);
      } else if (e.key === '[') {
        handlePrevArtwork();
      } else if (e.key === ']') {
        handleNextArtwork();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    view,
    createModalOpen,
    uploadModalOpen,
    galleriesModalOpen,
    lightingModalOpen,
    handlePrevArtwork,
    handleNextArtwork,
  ]);

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          collections={collections}
          isLoading={isLoadingCollections}
          errorMessage={collectionsError}
          openingId={openingId}
          isCurator={isCurator}
          onOpenCuratorLogin={() => {
            setCuratorActionDesc('Enter the curator password (SecretPassword) to unlock management.');
            setCuratorPendingAction(null);
            setCuratorModalOpen(true);
          }}
          onCuratorLogout={handleCuratorLogout}
          onRefresh={() => void loadCollectionsList()}
          onOpenCreate={handleOpenCreateModal}
          onOpenCollection={(id) => void handleOpenCollection(id)}
          onDeleteCollection={handleDeleteCollection}
        />

        <CreateCollectionModal
          open={createModalOpen}
          initialGalleryId={createInitialGalleryId}
          isCurator={isCurator}
          isSubmitting={isCreatingCollection}
          errorMessage={createError}
          onSubmit={(values) => void handleCreateCollection(values)}
          onClose={() => setCreateModalOpen(false)}
        />

        <CuratorPasswordModal
          open={curatorModalOpen}
          actionDescription={curatorActionDesc}
          onSuccess={() => {
            setIsCurator(true);
            if (curatorPendingAction) {
              const action = curatorPendingAction;
              setCuratorPendingAction(null);
              action();
            }
          }}
          onClose={() => {
            setCuratorModalOpen(false);
            setCuratorPendingAction(null);
          }}
        />
      </>
    );
  }

  return (
    <main
      className="studio-viewport-lock bg-stone-950 text-stone-100"
      onTouchStartCapture={() => {
        if (!userToggledTouchRef.current && !showTouchControls) {
          setShowTouchControls(true);
        }
      }}
    >
      <GalleryViewport
        preset={preset}
        lightingEnv={lightingEnv}
        slots={slots}
        activeSlotIndex={activeSlotIndex}
        cameraMode={cameraMode}
        autoTour={autoTour}
        isRecordingTour={isRecordingTour}
        isPlayingRecordedTour={isPlayingRecordedTour}
        recordedTour={recordedTour}
        glideTrigger={glideTrigger}
        resetTrigger={resetTrigger}
        touchMoveRef={touchMoveRef}
        onSelectArtwork={(idx) => {
          setAutoTour(false);
          setIsPlayingRecordedTour(false);
          setActiveSlotIndex(idx);
          setFocusedArtwork(true);
          setCameraMode('walk');
        }}
        onReachArtwork={(idx) => {
          setActiveSlotIndex(idx);
          setFocusedArtwork(true);
        }}
        onUserMove={() => {
          if (autoTour) setAutoTour(false);
          if (isPlayingRecordedTour) setIsPlayingRecordedTour(false);
        }}
        onTourRecorded={(tour) => {
          setRecordedTour(tour);
          setHasUnsavedChanges(true);
          setSaveBanner({
            type: 'success',
            message: 'Tour recorded. Click Play Tour to replay or Save Changes to keep it.',
          });
        }}
        onRecordingProgress={setRecordingElapsedMs}
        onPlaybackProgress={setPlaybackElapsedMs}
        onPlaybackEnded={() => {
          setIsPlayingRecordedTour(false);
        }}
      />

      <TopHeader
        collectionName={collectionName}
        expiresAt={expiresAt}
        hasUnsavedChanges={hasUnsavedChanges}
        preset={preset}
        lightingEnv={lightingEnv}
        customCount={customCount}
        hudHidden={hudHidden}
        onBackToCollections={handleBackToCollections}
      />

      <ControlDock
        preset={preset}
        lightingEnv={lightingEnv}
        activeSlot={activeSlot}
        focusedArtwork={focusedArtwork}
        customCount={customCount}
        cameraMode={cameraMode}
        autoTour={autoTour}
        isRecordingTour={isRecordingTour}
        isPlayingRecordedTour={isPlayingRecordedTour}
        recordedTour={recordedTour}
        recordingElapsedMs={recordingElapsedMs}
        playbackElapsedMs={playbackElapsedMs}
        hudHidden={hudHidden}
        isSaving={isSaving}
        isSavedOnServer={Boolean(collectionId)}
        isOwner={isCurator}
        hasUnsavedChanges={hasUnsavedChanges}
        showTouchControls={showTouchControls}
        saveBanner={saveBanner}
        onToggleHud={() => setHudHidden((prev) => !prev)}
        onOpenGalleries={() => {
          setUploadModalOpen(false);
          setLightingModalOpen(false);
          setGalleriesModalOpen(true);
        }}
        onOpenLighting={() => {
          setUploadModalOpen(false);
          setGalleriesModalOpen(false);
          setLightingModalOpen(true);
        }}
        onOpenUpload={(slotIdx) => {
          setGalleriesModalOpen(false);
          setLightingModalOpen(false);
          setHighlightSlotIndex(typeof slotIdx === 'number' ? slotIdx : null);
          setUploadModalOpen(true);
        }}
        onSaveCollection={() => void handleSaveCollection()}
        onPrevArtwork={handlePrevArtwork}
        onNextArtwork={handleNextArtwork}
        onToggleAutoTour={() => {
          setIsPlayingRecordedTour(false);
          setCameraMode('walk');
          setAutoTour((prev) => {
            const next = !prev;
            if (next) {
              setFocusedArtwork(true);
              setGlideTrigger((g) => ({ slotIndex: activeSlotIndex, seq: (g?.seq ?? 0) + 1 }));
            }
            return next;
          });
        }}
        onToggleRecordTour={handleToggleRecordTour}
        onTogglePlayRecordedTour={handleTogglePlayRecordedTour}
        onClearRecordedTour={handleClearRecordedTour}
        onToggleCameraMode={() => {
          setAutoTour(false);
          setIsPlayingRecordedTour(false);
          setFocusedArtwork(false);
          setCameraMode((prev) => (prev === 'walk' ? 'overview' : 'walk'));
        }}
        onToggleTouchControls={() => {
          userToggledTouchRef.current = true;
          setShowTouchControls((prev) => !prev);
        }}
        onResetView={() => {
          setAutoTour(false);
          setIsPlayingRecordedTour(false);
          setFocusedArtwork(false);
          setCameraMode('walk');
          setResetTrigger((n) => n + 1);
        }}
        onDismissFocus={() => {
          setFocusedArtwork(false);
          setAutoTour(false);
        }}
      />

      {showTouchControls &&
        !hudHidden &&
        !galleriesModalOpen &&
        !lightingModalOpen &&
        !uploadModalOpen &&
        !isPlayingRecordedTour && (
          <TouchJoystick
            touchMoveRef={touchMoveRef}
            onInteract={() => {
              if (autoTour) setAutoTour(false);
              if (isPlayingRecordedTour) setIsPlayingRecordedTour(false);
            }}
          />
        )}

      <GallerySwitcherModal
        open={galleriesModalOpen}
        galleries={GALLERIES}
        activeId={activeGalleryId}
        onSelect={handleSelectGallery}
        onClose={() => setGalleriesModalOpen(false)}
      />

      <LightingSwitcherModal
        open={lightingModalOpen}
        environments={LIGHTING_ENVIRONMENTS}
        activeId={activeLightingId}
        onSelect={handleSelectLighting}
        onClose={() => setLightingModalOpen(false)}
      />

      <UploadStudioModal
        open={uploadModalOpen}
        slots={slots}
        highlightSlotIndex={highlightSlotIndex}
        isSaving={isSaving}
        onUpdateSlots={handleUpdateSlots}
        onResetAll={handleResetAllSlots}
        onViewSlotIn3D={jumpToSlot}
        onSaveCollection={() => void handleSaveCollection()}
        onClose={() => setUploadModalOpen(false)}
      />

      <CuratorPasswordModal
        open={curatorModalOpen}
        actionDescription={curatorActionDesc}
        onSuccess={() => {
          setIsCurator(true);
          if (curatorPendingAction) {
            const action = curatorPendingAction;
            setCuratorPendingAction(null);
            action();
          }
        }}
        onClose={() => {
          setCuratorModalOpen(false);
          setCuratorPendingAction(null);
        }}
      />
    </main>
  );
}
