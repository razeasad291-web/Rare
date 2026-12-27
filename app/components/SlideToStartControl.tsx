'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, ChevronsRight } from 'lucide-react';
import type { LaunchOrigin } from './ProjectApplication';

interface SlideToStartControlProps {
  onUnlock: (origin?: LaunchOrigin) => void;
  reducedMotion?: boolean;
  label?: string;
  variant?: 'hero' | 'footer';
  className?: string;
}

/**
 * Classic iPhone-inspired "slide to start a project" unlock control.
 * Supports smooth pointer dragging with real-time progress fill, elastic snap-back
 * on early release, completion flash, tap/click, and keyboard activation.
 */
export default function SlideToStartControl({
  onUnlock,
  reducedMotion = false,
  label = 'slide to start a project',
  variant = 'footer',
  className = '',
}: SlideToStartControlProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number>(0);
  const startRatioRef = useRef<number>(0);
  const draggingRef = useRef<boolean>(false);
  const movedRef = useRef<number>(0);
  const unlockingRef = useRef<boolean>(false);
  const resetTimerRef = useRef<number | null>(null);
  const unlockTimerRef = useRef<number | null>(null);

  const [ratio, setRatio] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [travelPx, setTravelPx] = useState(250);

  const measureTravel = useCallback(() => {
    const el = trackRef.current;
    if (!el) return 240;
    const pad = variant === 'hero' ? 4 : 5;
    const knobSize = Math.max(36, el.clientHeight - pad * 2);
    const max = Math.max(80, el.clientWidth - knobSize - pad * 2);
    setTravelPx(max);
    return max;
  }, [variant]);

  useEffect(() => {
    measureTravel();
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measureTravel, { passive: true });
      return () => window.removeEventListener('resize', measureTravel);
    }
    const ro = new ResizeObserver(() => measureTravel());
    ro.observe(el);
    return () => ro.disconnect();
  }, [measureTravel]);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current !== null) window.clearTimeout(unlockTimerRef.current);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
    };
  }, []);

  const getTrackOrigin = useCallback((): LaunchOrigin | undefined => {
    const el = trackRef.current;
    if (!el) return undefined;
    const rect = el.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }, []);

  const triggerUnlock = useCallback(() => {
    if (unlockingRef.current) return;
    unlockingRef.current = true;
    setUnlocked(true);
    setRatio(1);

    const origin = getTrackOrigin();
    const delay = reducedMotion ? 40 : 280;

    unlockTimerRef.current = window.setTimeout(() => {
      onUnlock(origin);
      resetTimerRef.current = window.setTimeout(() => {
        setUnlocked(false);
        setRatio(0);
        unlockingRef.current = false;
      }, 420);
    }, delay);
  }, [getTrackOrigin, onUnlock, reducedMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (unlockingRef.current) return;
    measureTravel();
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore synthetic pointer ids.
    }
    draggingRef.current = true;
    movedRef.current = 0;
    startXRef.current = e.clientX;
    startRatioRef.current = ratio;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || unlockingRef.current) return;
    const dx = e.clientX - startXRef.current;
    movedRef.current = Math.max(movedRef.current, Math.abs(dx));
    const maxTravel = measureTravel();
    const next = Math.max(0, Math.min(1, startRatioRef.current + dx / maxTravel));
    setRatio(next);
    if (next >= 0.78) {
      draggingRef.current = false;
      setDragging(false);
      triggerUnlock();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingRef.current) {
      try {
        if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore released pointers.
      }
    }
    const wasTap = movedRef.current < 8;
    draggingRef.current = false;
    setDragging(false);

    if (unlockingRef.current) return;
    if (ratio >= 0.72 || wasTap) {
      triggerUnlock();
    } else {
      setRatio(0);
    }
  };

  const knobShiftPx = ratio * travelPx;
  const labelOpacity = Math.max(0, 1 - ratio * 1.5);
  const fillWidthPct = Math.min(100, Math.max(0, ratio * 100));

  return (
    <div
      ref={trackRef}
      role="button"
      tabIndex={0}
      aria-label={label}
      data-cursor="SLIDE"
      className={`rb-slide-unlock${variant === 'hero' ? ' is-hero' : ''}${dragging ? ' is-dragging' : ''}${unlocked ? ' is-unlocked' : ''}${className ? ` ${className}` : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          triggerUnlock();
        }
      }}
    >
      <div
        className="rb-slide-unlock-fill"
        style={{
          width: `${fillWidthPct}%`,
          transition: dragging ? 'none' : 'width 360ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        aria-hidden="true"
      />

      <span
        className="rb-slide-unlock-label"
        style={{
          opacity: unlocked ? 0 : labelOpacity,
          transition: dragging ? 'none' : 'opacity 200ms ease',
        }}
      >
        {label}
      </span>

      <span
        className="rb-slide-unlock-thumb"
        aria-hidden="true"
        style={{
          transform: `translate3d(${knobShiftPx.toFixed(1)}px, 0, 0)`,
          transition: dragging
            ? 'none'
            : unlocked
              ? 'transform 240ms cubic-bezier(0.16, 1, 0.3, 1)'
              : 'transform 440ms cubic-bezier(0.22, 1.32, 0.36, 1)',
        }}
      >
        {unlocked ? (
          <Check size={variant === 'hero' ? 16 : 18} strokeWidth={2.5} />
        ) : (
          <ChevronsRight
            size={variant === 'hero' ? 18 : 20}
            strokeWidth={2.2}
            className="rb-slide-unlock-chevrons"
          />
        )}
      </span>
    </div>
  );
}
