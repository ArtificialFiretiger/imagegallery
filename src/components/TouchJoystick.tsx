import { useEffect, useRef, useState } from 'react';
import { Move } from 'lucide-react';

interface TouchJoystickProps {
  touchMoveRef: React.MutableRefObject<{ x: number; y: number }>;
  onInteract?: () => void;
}

export default function TouchJoystick({ touchMoveRef, onInteract }: TouchJoystickProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const onInteractRef = useRef(onInteract);
  onInteractRef.current = onInteract;

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isActive, setIsActive] = useState(false);

  // Prevent iOS Safari from intercepting touch gestures on the thumbstick for browser scroll
  useEffect(() => {
    const pad = padRef.current;
    if (!pad) return;

    const preventTouchScroll = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
    };

    pad.addEventListener('touchstart', preventTouchScroll, { passive: false });
    pad.addEventListener('touchmove', preventTouchScroll, { passive: false });

    return () => {
      pad.removeEventListener('touchstart', preventTouchScroll);
      pad.removeEventListener('touchmove', preventTouchScroll);
      touchMoveRef.current.x = 0;
      touchMoveRef.current.y = 0;
    };
  }, [touchMoveRef]);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const maxRadius = Math.max(24, rect.width / 2 - 22);

    const dx = clientX - centerX;
    const dy = clientY - centerY;
    const dist = Math.hypot(dx, dy);

    const clampedDist = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const clampedX = dist > 0 ? Math.cos(angle) * clampedDist : 0;
    const clampedY = dist > 0 ? Math.sin(angle) * clampedDist : 0;

    setKnobOffset({ x: clampedX, y: clampedY });

    const normX = clampedX / maxRadius;
    const normY = -clampedY / maxRadius; // Up on pad = +1 forward
    const magnitude = Math.hypot(normX, normY);

    if (magnitude < 0.1) {
      touchMoveRef.current.x = 0;
      touchMoveRef.current.y = 0;
    } else {
      touchMoveRef.current.x = normX;
      touchMoveRef.current.y = normY;
    }
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    setIsActive(false);
    setKnobOffset({ x: 0, y: 0 });
    touchMoveRef.current.x = 0;
    touchMoveRef.current.y = 0;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerIdRef.current !== null) return;
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    setIsActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic pointers
    }
    updateFromPointer(e.clientX, e.clientY);
    onInteractRef.current?.();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerIdRef.current) return;
    e.stopPropagation();
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerIdRef.current) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if already released
    }
    resetStick();
  };

  return (
    <div
      className="fixed left-3.5 bottom-44 sm:bottom-28 md:bottom-24 xl:bottom-6 xl:left-6 z-20 flex flex-col items-center gap-1.5 select-none touch-none overscroll-none"
      aria-label="Walkthrough joystick"
    >
      <div
        ref={padRef}
        role="slider"
        aria-label="Walk forward, back, or strafe"
        aria-valuetext={isActive ? 'Moving' : 'Idle'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full border transition-colors touch-none overscroll-none cursor-grab active:cursor-grabbing ${
          isActive ? 'border-amber-400/55' : 'border-white/15'
        }`}
        style={{
          backgroundColor: 'rgba(18, 18, 21, 0.84)',
          touchAction: 'none',
        }}
      >
        {/* Inner guide ring */}
        <div
          className="pointer-events-none absolute inset-3 rounded-full border border-white/10"
          aria-hidden="true"
        />

        {/* Cardinal ticks */}
        <span
          className="pointer-events-none absolute top-1.5 h-1.5 w-0.5 rounded-full bg-white/25"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute bottom-1.5 h-1.5 w-0.5 rounded-full bg-white/25"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute left-1.5 h-0.5 w-1.5 rounded-full bg-white/25"
          aria-hidden="true"
        />
        <span
          className="pointer-events-none absolute right-1.5 h-0.5 w-1.5 rounded-full bg-white/25"
          aria-hidden="true"
        />

        {/* Draggable Thumb Puck (>= 44px touch target) */}
        <div
          className={`pointer-events-none flex h-11 w-11 items-center justify-center rounded-full border shadow-md transition-colors ${
            isActive
              ? 'border-amber-300 bg-amber-400 text-stone-950'
              : 'border-white/25 bg-stone-800/95 text-stone-200'
          }`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        >
          <Move className="h-4 w-4" />
        </div>
      </div>
      <span className="pointer-events-none font-mono text-[10px] uppercase tracking-wider text-stone-300/80">
        Walk
      </span>
    </div>
  );
}
