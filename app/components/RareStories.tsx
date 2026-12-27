'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import type { RareStory } from '../data/studio';
import { isLightweightPreviewVideo } from './portfolioWorldMedia';
import StoryLamp3D from './StoryLamp3D';

interface StoryCircleProps {
  story: RareStory;
  seen: boolean;
  isViewerOpen: boolean;
  reducedMotion: boolean;
  lit: boolean;
  index: number;
  isMobile: boolean;
  onOpen: () => void;
}

function StoryCircle({ story, seen, isViewerOpen, reducedMotion, lit, index, isMobile, onOpen }: StoryCircleProps) {
  const wrapRef = useRef<HTMLButtonElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasEntered, setHasEntered] = useState(false);
  const [inView, setInView] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [hovered, setHovered] = useState(false);

  const isFastClip = isLightweightPreviewVideo(story.videoUrl);
  const hasVideo = Boolean(
    story.videoUrl &&
      story.videoUrl.trim().length > 0 &&
      !videoFailed &&
      (isFastClip && (!isMobile || index < 4))
  );
  const allowPreviewPlay = hasVideo && !reducedMotion && !isViewerOpen;

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setHasEntered(true);
          setInView(true);
        } else {
          setInView(false);
        }
      },
      { rootMargin: '220px 0px', threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !hasVideo) return;
    v.muted = true;
    v.defaultMuted = true;
    if (allowPreviewPlay && hasEntered && inView) {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else if (!allowPreviewPlay) {
      v.pause();
    }
  }, [allowPreviewPlay, inView, hasEntered, hasVideo]);

  return (
    <button
      ref={wrapRef}
      type="button"
      onClick={() => onOpen()}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      data-cursor="WATCH"
      aria-label={`Open story: ${story.title}`}
      style={{
        position: 'relative',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 12,
        background: 'transparent',
        border: 'none',
        padding: 0,
        textAlign: 'center',
        cursor: 'pointer',
        touchAction: 'pan-x pan-y',
        WebkitTapHighlightColor: 'transparent',
        width: isMobile ? 124 : 172,
        flexShrink: 0,
        scrollSnapAlign: 'start',
      }}
    >
      {/* Circular frame with thin animated metallic chrome ring */}
      <span
        style={{
          pointerEvents: 'none',
          position: 'relative',
          display: 'block',
          width: '100%',
          aspectRatio: '1 / 1',
          borderRadius: 999,
          transform: hovered ? 'scale(1.05)' : 'scale(1)',
          transition: 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        <span
          aria-hidden="true"
          className={!seen && !reducedMotion ? 'rb-story-ring-spin' : ''}
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            inset: 0,
            borderRadius: 999,
            background: seen
              ? 'conic-gradient(from 40deg, rgba(216,216,216,0.16), rgba(110,112,118,0.28), rgba(216,216,216,0.12), rgba(64,66,70,0.24), rgba(216,216,216,0.16))'
              : 'conic-gradient(from 0deg, #101113 0deg, #686d75 48deg, #e2e4e8 92deg, #23252a 152deg, #a6abb2 214deg, #f4f4f2 256deg, #181a1e 314deg, #101113 360deg)',
            boxShadow: hovered
              ? '0 0 32px rgba(216,216,216,0.22), 0 18px 44px rgba(0,0,0,0.82)'
              : lit
                ? '0 -6px 24px rgba(216,216,216,0.1), 0 16px 38px rgba(0,0,0,0.78)'
                : '0 14px 36px rgba(0,0,0,0.78)',
            transition: lit
              ? `box-shadow 1.2s cubic-bezier(0.22, 1, 0.36, 1) ${0.28 + index * 0.08}s`
              : 'box-shadow 220ms ease 0s',
          }}
        />

        <span
          style={{
            pointerEvents: 'none',
            position: 'absolute',
            inset: 2.5,
            borderRadius: 999,
            background: '#030304',
            padding: 3.5,
            display: 'block',
          }}
        >
          <span
            style={{
              pointerEvents: 'none',
              position: 'relative',
              display: 'block',
              width: '100%',
              height: '100%',
              overflow: 'hidden',
              borderRadius: 999,
              background: '#0e0e11',
            }}
          >
            {!hasVideo && (
              <img
                src={story.posterUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block',
                  transform: hovered ? 'scale(1.08)' : 'scale(1)',
                  transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            )}

            {hasVideo && (
              <video
                ref={videoRef}
                src={story.videoUrl}
                muted
                loop
                playsInline
                autoPlay={allowPreviewPlay && inView}
                preload={hasEntered ? 'metadata' : 'none'}
                onCanPlay={(e) => {
                  if (allowPreviewPlay && inView && e.currentTarget.paused) {
                    e.currentTarget.muted = true;
                    e.currentTarget.play().catch(() => {});
                  }
                }}
                onError={() => setVideoFailed(true)}
                style={{
                  pointerEvents: 'none',
                  position: 'relative',
                  display: 'block',
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  opacity: 1,
                  transform: hovered ? 'scale(1.08) translateZ(0)' : 'scale(1) translateZ(0)',
                  transition: 'transform 600ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              />
            )}

            <span
              aria-hidden="true"
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                inset: 0,
                borderRadius: 999,
                background:
                  'radial-gradient(ellipse 72% 48% at 50% 8%, rgba(255,255,255,0.22) 0%, rgba(240,244,252,0.06) 44%, transparent 68%), radial-gradient(circle at 30% 22%, rgba(255,255,255,0.12) 0%, transparent 45%, rgba(0,0,0,0.42) 100%)',
                opacity: lit ? 1 : 0.35,
                boxShadow: lit
                  ? 'inset 0 1px 0 rgba(255,255,255,0.22), inset 0 0 0 1px rgba(255,255,255,0.1)'
                  : 'inset 0 0 0 1px rgba(255,255,255,0.06)',
                transition: lit
                  ? `opacity 1.3s cubic-bezier(0.22, 1, 0.36, 1) ${0.28 + index * 0.08}s, box-shadow 1.3s cubic-bezier(0.22, 1, 0.36, 1) ${0.28 + index * 0.08}s`
                  : 'opacity 220ms ease 0s, box-shadow 220ms ease 0s',
              }}
            />

            {!hasVideo && (
              <span
                aria-hidden="true"
                style={{
                  pointerEvents: 'none',
                  position: 'absolute',
                  inset: 0,
                  background: 'rgba(6,6,8,0.34)',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <span
                  className="rb-mono"
                  style={{
                    fontSize: 9,
                    letterSpacing: '0.18em',
                    color: 'rgba(244,244,242,0.72)',
                    textTransform: 'uppercase',
                    padding: '4px 9px',
                    borderRadius: 999,
                    border: '1px solid rgba(244,244,242,0.22)',
                    background: 'rgba(5,5,7,0.58)',
                  }}
                >
                  Soon
                </span>
              </span>
            )}

            <span
              aria-hidden="true"
              style={{
                pointerEvents: 'none',
                position: 'absolute',
                inset: 0,
                display: 'grid',
                placeItems: 'center',
                background: 'rgba(4,4,6,0.3)',
                opacity: hovered ? 1 : 0,
                transition: 'opacity 260ms ease',
              }}
            >
              <span
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 38,
                  height: 38,
                  borderRadius: 999,
                  border: '1px solid rgba(245,245,242,0.52)',
                  background: 'rgba(5,5,7,0.72)',
                  color: '#f5f5f2',
                }}
              >
                <Play size={14} fill="currentColor" style={{ marginLeft: 1.5 }} />
              </span>
            </span>
          </span>
        </span>
      </span>

      {/* Minimal title & index beneath circle */}
      <span
        style={{
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 4,
          minWidth: 0,
          width: '100%',
          padding: '0 2px',
        }}
      >
        <span
          className="rb-mono"
          style={{
            fontSize: 9,
            letterSpacing: '0.16em',
            color: hovered ? '#d0d4dc' : '#7c7c77',
            transition: 'color 200ms ease',
          }}
        >
          {story.index}
        </span>
        <span
          style={{
            fontWeight: 500,
            letterSpacing: '-0.02em',
            color: hovered ? '#ffffff' : 'rgba(245,245,242,0.92)',
            fontSize: 'clamp(10.5px, 1.1vw, 14px)',
            lineHeight: 1.24,
            textWrap: 'balance',
            transition: 'color 200ms ease',
          }}
        >
          {story.title}
        </span>
      </span>
    </button>
  );
}

interface RareStoriesProps {
  stories: RareStory[];
  reducedMotion?: boolean;
  id?: string;
}

export default function RareStories({
  stories,
  reducedMotion = false,
  id = 'stories',
}: RareStoriesProps) {
  const [mounted, setMounted] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [seenIds, setSeenIds] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [spotlightLit, setSpotlightLit] = useState(reducedMotion);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const sectionRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef<number>(0);
  const railRef = useRef<HTMLDivElement>(null);
  const railDragRef = useRef<{ active: boolean; startX: number; scrollLeft: number; moved: number }>({
    active: false,
    startX: 0,
    scrollLeft: 0,
    moved: 0,
  });
  const videoRef = useRef<HTMLVideoElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const wasHoldRef = useRef(false);
  const rafRef = useRef<number>(0);
  const fallbackStartRef = useRef<number>(0);
  const fallbackElapsedRef = useRef<number>(0);

  useEffect(() => {
    setMounted(true);
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  // Replayable scroll-triggered articulated 3D lamp sequence:
  // rises and illuminates fresh every time the visitor enters this section from either direction.
  useEffect(() => {
    if (reducedMotion) {
      setSpotlightLit(true);
      scrollProgressRef.current = 0.5;
      sectionRef.current?.style.setProperty('--rb-lamp-glow', '1');
      return;
    }
    const el = sectionRef.current;
    if (!el) return;
    el.style.setProperty('--rb-lamp-glow', '0');

    const updateScrollProgress = () => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = Math.max(1, vh + rect.height);
      const raw = (vh - rect.top) / total;
      scrollProgressRef.current = Math.max(0, Math.min(1, raw));
    };

    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting && entry.intersectionRatio >= 0.12) {
          setSpotlightLit(true);
        } else if (!entry.isIntersecting) {
          setSpotlightLit(false);
          el.style.setProperty('--rb-lamp-glow', '0');
        }
      },
      { threshold: [0, 0.12] }
    );
    io.observe(el);
    updateScrollProgress();
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    window.addEventListener('resize', updateScrollProgress);

    return () => {
      io.disconnect();
      window.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('resize', updateScrollProgress);
    };
  }, [reducedMotion]);

  const handleLampGlowUpdate = useCallback((glow: number) => {
    sectionRef.current?.style.setProperty('--rb-lamp-glow', glow.toFixed(3));
  }, []);

  const displayedStories = stories;
  const activeStory = activeIndex !== null ? displayedStories[activeIndex] ?? null : null;
  const activeHasVideo = Boolean(activeStory?.videoUrl && activeStory.videoUrl.trim().length > 0);
  const nextStory =
    activeIndex !== null && activeIndex < displayedStories.length - 1
      ? displayedStories[activeIndex + 1]
      : null;

  const updateRailScrollState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanScrollLeft(rail.scrollLeft > 4);
    setCanScrollRight(rail.scrollLeft < rail.scrollWidth - rail.clientWidth - 4);
  }, []);

  useEffect(() => {
    updateRailScrollState();
    window.addEventListener('resize', updateRailScrollState);
    return () => window.removeEventListener('resize', updateRailScrollState);
  }, [updateRailScrollState, displayedStories.length, isMobile]);

  const scrollRailBy = useCallback((dir: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    const step = Math.max(260, rail.clientWidth * 0.72);
    rail.scrollBy({ left: dir * step, behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [reducedMotion]);

  const handleRailPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rail = railRef.current;
    if (!rail) return;
    railDragRef.current = {
      active: true,
      startX: e.clientX,
      scrollLeft: rail.scrollLeft,
      moved: 0,
    };
  };

  const handleRailPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const drag = railDragRef.current;
    const rail = railRef.current;
    if (!drag.active || !rail) return;
    const dx = e.clientX - drag.startX;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 4) {
      rail.scrollLeft = drag.scrollLeft - dx;
    }
  };

  const handleRailPointerUp = () => {
    if (!railDragRef.current.active) return;
    railDragRef.current.active = false;
    window.setTimeout(() => {
      railDragRef.current.moved = 0;
    }, 0);
  };

  const markSeen = useCallback((storyId: string) => {
    setSeenIds((prev) => (prev[storyId] ? prev : { ...prev, [storyId]: true }));
  }, []);

  const closeViewer = useCallback(() => {
    setActiveIndex(null);
    setPaused(false);
    setProgress(0);
  }, []);

  const openStory = useCallback(
    (index: number) => {
      setPaused(false);
      setProgress(0);
      setActiveIndex(index);
      const s = displayedStories[index];
      if (s) markSeen(s.id);
    },
    [displayedStories, markSeen]
  );

  const goNext = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null) return null;
      if (prev >= displayedStories.length - 1) {
        return null; // Auto-close after final story
      }
      const nextIdx = prev + 1;
      setPaused(false);
      setProgress(0);
      if (displayedStories[nextIdx]) markSeen(displayedStories[nextIdx].id);
      return nextIdx;
    });
  }, [displayedStories, markSeen]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => {
      if (prev === null) return null;
      const v = videoRef.current;
      if (prev === 0) {
        if (v) v.currentTime = 0;
        setProgress(0);
        return 0;
      }
      const prevIdx = prev - 1;
      setPaused(false);
      setProgress(0);
      if (displayedStories[prevIdx]) markSeen(displayedStories[prevIdx].id);
      return prevIdx;
    });
  }, [displayedStories, markSeen]);

  // Lock body scroll while viewer is open
  useEffect(() => {
    if (activeIndex === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeIndex]);

  // Autoplay & mute sync whenever active story / paused / muted changes
  useEffect(() => {
    if (!activeStory || !activeHasVideo) return;
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    v.defaultMuted = true;
    if (!paused) {
      const p = v.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          v.muted = true;
          setMuted(true);
          v.play().catch(() => {});
        });
      }
    } else {
      v.pause();
    }
  }, [activeIndex, activeStory, activeHasVideo, muted, paused]);

  // Smooth 60fps progress bar synced directly to video currentTime/duration
  useEffect(() => {
    if (!activeStory) return;
    window.cancelAnimationFrame(rafRef.current);

    if (activeHasVideo) {
      const tick = () => {
        const v = videoRef.current;
        if (v && v.duration && Number.isFinite(v.duration) && v.duration > 0) {
          setProgress(Math.min(1, v.currentTime / v.duration));
        }
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);
      return () => window.cancelAnimationFrame(rafRef.current);
    }

    const durationMs = (activeStory.fallbackDurationSec ?? 6) * 1000;
    fallbackStartRef.current = performance.now();
    if (paused) return;

    const tick = (now: number) => {
      const elapsed = fallbackElapsedRef.current + (now - fallbackStartRef.current);
      const frac = Math.min(1, elapsed / durationMs);
      setProgress(frac);
      if (frac >= 1) {
        fallbackElapsedRef.current = 0;
        goNext();
        return;
      }
      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafRef.current);
      fallbackElapsedRef.current += performance.now() - fallbackStartRef.current;
    };
  }, [activeStory, activeHasVideo, paused, goNext]);

  useEffect(() => {
    fallbackElapsedRef.current = 0;
    fallbackStartRef.current = performance.now();
    setProgress(0);
  }, [activeIndex]);

  // Desktop keyboard shortcuts
  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeViewer();
      else if (e.key === 'ArrowRight' || e.key === 'Enter') {
        e.preventDefault();
        goNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((m) => !m);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, closeViewer, goNext, goPrev]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    wasHoldRef.current = false;
    touchStartRef.current = { x: e.clientX, y: e.clientY };
    holdTimerRef.current = window.setTimeout(() => {
      wasHoldRef.current = true;
      setPaused(true);
    }, 220);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    const start = touchStartRef.current;
    touchStartRef.current = null;

    if (wasHoldRef.current) {
      setPaused(false);
      wasHoldRef.current = false;
      return;
    }

    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;

    // Swipe down closes viewer on mobile
    if (dy > 80 && Math.abs(dy) > Math.abs(dx) * 1.15) {
      closeViewer();
      return;
    }

    // Horizontal swipe moves next/prev
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
      return;
    }

    // Tap left 35% -> previous, right 65% -> next
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    if (relX < 0.35) goPrev();
    else goNext();
  };

  const handlePointerCancel = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (wasHoldRef.current) {
      setPaused(false);
      wasHoldRef.current = false;
    }
    touchStartRef.current = null;
  };

  const viewerNode =
    mounted && activeStory && activeIndex !== null
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Rare Stories: ${activeStory.title}`}
            onClick={closeViewer}
            onWheel={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              inset: 0,
              width: '100vw',
              height: '100dvh',
              zIndex: 10000,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#020203',
              touchAction: 'none',
            }}
          >
            {/* Preload next story MP4 silently */}
            {nextStory?.videoUrl && (
              <video
                key={`preload-${nextStory.id}`}
                src={nextStory.videoUrl}
                preload="auto"
                muted
                playsInline
                aria-hidden="true"
                style={{ display: 'none' }}
              />
            )}

            {/* Desktop side arrows */}
            {!isMobile && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  aria-label="Previous story"
                  disabled={activeIndex === 0}
                  style={{
                    position: 'fixed',
                    left: 28,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 10020,
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    border: '1px solid rgba(245,245,242,0.24)',
                    background: 'rgba(10,10,12,0.86)',
                    color: '#f5f5f2',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: activeIndex === 0 ? 'default' : 'pointer',
                    opacity: activeIndex === 0 ? 0.25 : 1,
                  }}
                >
                  <ChevronLeft size={19} />
                </button>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  aria-label={activeIndex >= displayedStories.length - 1 ? 'Close stories' : 'Next story'}
                  style={{
                    position: 'fixed',
                    right: 28,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    zIndex: 10020,
                    width: 44,
                    height: 44,
                    borderRadius: 999,
                    border: '1px solid rgba(245,245,242,0.24)',
                    background: 'rgba(10,10,12,0.86)',
                    color: '#f5f5f2',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <ChevronRight size={19} />
                </button>
              </>
            )}

            {/* Full-screen vertical 9:16 Reel/Story Player */}
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                zIndex: 10010,
                width: isMobile ? '100vw' : 'auto',
                height: isMobile ? '100dvh' : 'min(90dvh, 840px)',
                aspectRatio: isMobile ? undefined : '9 / 16',
                maxWidth: '100vw',
                overflow: 'hidden',
                borderRadius: isMobile ? 0 : 22,
                border: isMobile ? 'none' : '1px solid rgba(245,245,242,0.2)',
                background: '#050507',
                boxShadow: isMobile ? 'none' : '0 40px 120px rgba(0,0,0,0.92)',
                userSelect: 'none',
                WebkitUserSelect: 'none',
              }}
            >
              {/* Interactive tap/swipe media layer */}
              <div
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerCancel}
                onPointerLeave={handlePointerCancel}
                style={{ position: 'relative', width: '100%', height: '100%', cursor: 'pointer' }}
              >
                {activeHasVideo ? (
                  <video
                    key={activeStory.id}
                    ref={videoRef}
                    src={activeStory.videoUrl}
                    poster={activeStory.posterUrl}
                    muted={muted}
                    playsInline
                    autoPlay
                    preload="auto"
                    onCanPlay={(e) => {
                      if (!paused && e.currentTarget.paused) {
                        e.currentTarget.muted = muted;
                        e.currentTarget.play().catch(() => {
                          e.currentTarget.muted = true;
                          setMuted(true);
                          e.currentTarget.play().catch(() => {});
                        });
                      }
                    }}
                    onEnded={goNext}
                    style={{
                      display: 'block',
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                    }}
                  />
                ) : (
                  <div
                    style={{
                      position: 'relative',
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '0 32px',
                      textAlign: 'center',
                    }}
                  >
                    <img
                      src={activeStory.posterUrl}
                      alt=""
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                    <div style={{ position: 'relative', zIndex: 2, background: 'rgba(4,4,6,0.58)', padding: '20px 24px', borderRadius: 16 }}>
                      <div className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.2em', color: 'rgba(245,245,242,0.7)', marginBottom: 8 }}>
                        RARE / {activeStory.index}
                      </div>
                      <div style={{ fontSize: 24, fontWeight: 600, color: '#f5f5f2' }}>
                        {activeStory.title}
                      </div>
                    </div>
                  </div>
                )}

                {/* Top & bottom gradient scrims */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 0,
                    height: 150,
                    pointerEvents: 'none',
                    background: 'linear-gradient(to bottom, rgba(2,2,3,0.85) 0%, rgba(2,2,3,0.34) 55%, transparent 100%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 160,
                    pointerEvents: 'none',
                    background: 'linear-gradient(to top, rgba(2,2,3,0.88) 0%, rgba(2,2,3,0.3) 60%, transparent 100%)',
                  }}
                />
              </div>

              {/* TOP OVERLAY: Segmented Progress Bars + Header + Controls */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  zIndex: 20,
                  padding: 'calc(env(safe-area-inset-top, 0px) + 14px) 16px 0',
                  pointerEvents: 'none',
                }}
              >
                <div
                  style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 14 }}
                  role="progressbar"
                  aria-valuenow={Math.round(progress * 100)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  {displayedStories.map((s, idx) => {
                    const fill = idx < activeIndex ? 1 : idx === activeIndex ? progress : 0;
                    return (
                      <div
                        key={s.id}
                        style={{
                          height: 2,
                          flex: 1,
                          overflow: 'hidden',
                          borderRadius: 999,
                          background: 'rgba(245,245,242,0.28)',
                        }}
                      >
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            transformOrigin: 'left center',
                            background: '#f5f5f2',
                            transform: `scaleX(${fill})`,
                          }}
                        />
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    <span
                      style={{
                        display: 'block',
                        width: 32,
                        height: 32,
                        flexShrink: 0,
                        borderRadius: 999,
                        padding: 1.5,
                        background:
                          'conic-gradient(from 30deg, #25272d, #aeb4c0, #ffffff, #383b42, #dce1ea, #25272d)',
                      }}
                    >
                      <img
                        src={activeStory.posterUrl}
                        alt=""
                        aria-hidden="true"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 999, display: 'block' }}
                      />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: '#f5f5f2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {activeStory.title}
                      </div>
                      <div className="rb-mono" style={{ fontSize: 9, letterSpacing: '0.14em', color: 'rgba(245,245,242,0.7)' }}>
                        RARE / STORIES · {activeStory.index} / {String(displayedStories.length).padStart(2, '0')}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'auto' }}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPaused((p) => !p);
                      }}
                      aria-label={paused ? 'Resume story' : 'Pause story'}
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 999,
                        border: '1px solid rgba(245,245,242,0.28)',
                        background: 'rgba(5,5,7,0.68)',
                        color: '#f5f5f2',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      {paused ? <Play size={13} fill="currentColor" style={{ marginLeft: 1 }} /> : <Pause size={13} />}
                    </button>

                    {activeHasVideo && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMuted((m) => !m);
                        }}
                        aria-label={muted ? 'Unmute story' : 'Mute story'}
                        style={{
                          width: 36,
                          height: 36,
                          borderRadius: 999,
                          border: '1px solid rgba(245,245,242,0.28)',
                          background: 'rgba(5,5,7,0.68)',
                          color: '#f5f5f2',
                          display: 'grid',
                          placeItems: 'center',
                          cursor: 'pointer',
                        }}
                      >
                        {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeViewer();
                      }}
                      aria-label="Close stories viewer"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 999,
                        border: '1px solid rgba(245,245,242,0.28)',
                        background: 'rgba(5,5,7,0.68)',
                        color: '#f5f5f2',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
              </div>

              {/* BOTTOM CAPTION */}
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 20,
                  padding: '0 20px calc(env(safe-area-inset-bottom, 0px) + 22px)',
                  pointerEvents: 'none',
                }}
              >
                <div style={{ fontSize: 14, fontWeight: 500, color: '#f5f5f2' }}>
                  {activeStory.subtitle}
                </div>
                <div className="rb-mono" style={{ marginTop: 4, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.16em', color: 'rgba(245,245,242,0.62)' }}>
                  Tap left/right · Hold to pause · Swipe down to close
                </div>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section
      ref={sectionRef}
      id={id}
      data-tone="dark"
      className="rb-dark"
      style={{
        position: 'relative',
        zIndex: 12,
        overflow: 'hidden',
        borderTop: '1px solid rgba(244,244,242,0.08)',
        background: '#050505',
        color: '#f4f4f2',
        padding: isMobile
          ? '206px var(--rb-pad-x) 56px'
          : 'clamp(72px, 9.5vw, 132px) var(--rb-pad-x) clamp(84px, 10.5vw, 146px)',
        minHeight: isMobile ? 510 : undefined,
      }}
    >
      {/* Directional studio beam wash synced directly to the 3D lamp bulb brightness */}
      <div aria-hidden="true" className="rb-stories-lamp-wash">
        <div className="rb-stories-beam-cone" />
        <div className="rb-stories-ambient-spill" />
        <div className="rb-stories-vignette" />
      </div>

      {/* Unified full-section 3D luxury walnut lamp stage on both desktop & mobile */}
      <div
        aria-hidden="true"
        className={isMobile ? 'rb-stories-lamp-stage-mobile' : 'rb-stories-lamp-stage-desktop'}
      >
        <StoryLamp3D
          active={spotlightLit}
          reducedMotion={reducedMotion}
          isMobile={isMobile}
          scrollProgressRef={scrollProgressRef}
          onGlowUpdate={handleLampGlowUpdate}
        />
      </div>

      <div style={{ position: 'relative', zIndex: 2, maxWidth: 1440, margin: '0 auto' }}>
        <div
          style={{
            marginTop: 0,
            marginBottom: isMobile ? 28 : 'clamp(36px, 5vw, 60px)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: isMobile ? 10 : 16,
          }}
        >
          <div>
            <p
              className="rb-kicker"
              style={{
                marginBottom: 12,
                color: spotlightLit ? '#b4b8c0' : '#4a4a48',
                transition: spotlightLit
                  ? 'color 1.1s cubic-bezier(0.22, 1, 0.36, 1) 1.05s'
                  : 'color 180ms ease 0s',
              }}
            >
              RARE / STORIES
            </p>
            <h2
              className="rb-h2"
              style={{
                color: spotlightLit ? '#f4f4f2' : 'rgba(216,216,216,0.28)',
                textShadow: spotlightLit ? '0 0 32px rgba(244,244,242,0.14)' : 'none',
                margin: 0,
                transition: spotlightLit
                  ? 'color 1.2s cubic-bezier(0.22, 1, 0.36, 1) 1.1s, text-shadow 1.4s cubic-bezier(0.22, 1, 0.36, 1) 1.25s'
                  : 'color 180ms ease 0s, text-shadow 180ms ease 0s',
              }}
            >
              Moments in <span className="rb-serif">motion.</span>
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span
              className="rb-mono"
              style={{
                fontSize: 10.5,
                letterSpacing: '0.08em',
                color: spotlightLit ? '#92969e' : '#3d3d3c',
                transition: spotlightLit
                  ? 'color 1.2s cubic-bezier(0.22, 1, 0.36, 1) 1.25s'
                  : 'color 180ms ease 0s',
              }}
            >
              Swipe to explore · {String(displayedStories.length).padStart(2, '0')} Stories
            </span>

            {!isMobile && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => scrollRailBy(-1)}
                  disabled={!canScrollLeft}
                  aria-label="Scroll stories left"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    border: '1px solid rgba(244,244,242,0.2)',
                    background: 'rgba(12,12,14,0.84)',
                    color: '#f4f4f2',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: canScrollLeft ? 'pointer' : 'default',
                    opacity: canScrollLeft ? 1 : 0.28,
                    transition: 'opacity 200ms ease, border-color 200ms ease',
                  }}
                >
                  <ChevronLeft size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => scrollRailBy(1)}
                  disabled={!canScrollRight}
                  aria-label="Scroll stories right"
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 999,
                    border: '1px solid rgba(244,244,242,0.2)',
                    background: 'rgba(12,12,14,0.84)',
                    color: '#f4f4f2',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: canScrollRight ? 'pointer' : 'default',
                    opacity: canScrollRight ? 1 : 0.28,
                    transition: 'opacity 200ms ease, border-color 200ms ease',
                  }}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Swipeable horizontal stories rail */}
        <div style={{ position: 'relative', margin: isMobile ? '0 calc(-1 * var(--rb-pad-x))' : 0 }}>
          <div
            ref={railRef}
            className="rb-stories-rail"
            onScroll={updateRailScrollState}
            onPointerDown={handleRailPointerDown}
            onPointerMove={handleRailPointerMove}
            onPointerUp={handleRailPointerUp}
            onPointerLeave={handleRailPointerUp}
            onPointerCancel={handleRailPointerUp}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: isMobile ? 16 : 'clamp(22px, 3vw, 40px)',
              overflowX: 'auto',
              scrollSnapType: 'x proximity',
              padding: isMobile ? '14px var(--rb-pad-x) 18px' : '18px 8px 22px',
              cursor: 'grab',
              userSelect: 'none',
              WebkitUserSelect: 'none',
            }}
          >
            {displayedStories.map((story, idx) => (
              <StoryCircle
                key={story.id}
                story={story}
                seen={Boolean(seenIds[story.id])}
                isViewerOpen={activeIndex !== null}
                reducedMotion={reducedMotion}
                lit={spotlightLit}
                index={idx}
                isMobile={isMobile}
                onOpen={() => {
                  if (railDragRef.current.moved > 6) return;
                  openStory(idx);
                }}
              />
            ))}
          </div>

          {/* Subtle right edge fade signaling more circles to swipe */}
          {canScrollRight && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                right: 0,
                width: isMobile ? 42 : 76,
                pointerEvents: 'none',
                background: 'linear-gradient(270deg, #050505 0%, transparent 100%)',
              }}
            />
          )}
          {canScrollLeft && !isMobile && (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: 0,
                width: 64,
                pointerEvents: 'none',
                background: 'linear-gradient(90deg, #050505 0%, transparent 100%)',
              }}
            />
          )}
        </div>
      </div>

      {viewerNode}
    </section>
  );
}
