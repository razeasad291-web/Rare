'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Play, X } from 'lucide-react';
import { FOUNDER_REVIEW_VIDEOS, type FounderReviewVideo } from '../data/infiniteStudio';
import { useInViewport } from './useInViewport';

interface TrustIndexSectionProps {
  reducedMotion?: boolean;
}

function FounderVideoCard({
  item,
  sectionInView,
  onOpen,
}: {
  item: FounderReviewVideo;
  sectionInView: boolean;
  onOpen: (item: FounderReviewVideo) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoFailed, setVideoFailed] = useState(false);
  const hasVideo = Boolean(item.videoUrl && item.videoUrl.trim().length > 0 && !videoFailed);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !hasVideo) return;
    v.muted = true;
    v.defaultMuted = true;
    if (sectionInView) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [sectionInView, hasVideo]);

  return (
    <button
      type="button"
      className="rb-trust-card"
      onClick={() => hasVideo && onOpen(item)}
      aria-label={hasVideo ? `Watch ${item.label}` : item.label}
      style={{
        position: 'relative',
        flex: '0 0 auto',
        width: 'clamp(220px, 24vw, 310px)',
        aspectRatio: '9 / 14',
        padding: 0,
        marginRight: 'clamp(14px, 2vw, 24px)',
        borderRadius: 20,
        overflow: 'hidden',
        border: '1px solid rgba(216,216,216,0.16)',
        background:
          'linear-gradient(155deg, rgba(216,216,216,0.055) 0%, rgba(16,16,18,0.88) 52%, rgba(5,5,5,0.96) 100%)',
        boxShadow:
          'inset 0 1px 0 rgba(244,244,242,0.18), 0 28px 70px rgba(0,0,0,0.72)',
        color: '#f4f4f2',
        cursor: hasVideo ? 'pointer' : 'default',
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      {hasVideo ? (
        <video
          ref={videoRef}
          src={item.videoUrl}
          muted
          loop
          playsInline
          autoPlay={sectionInView}
          preload={sectionInView ? 'metadata' : 'none'}
          onCanPlay={(e) => {
            if (sectionInView && e.currentTarget.paused) {
              e.currentTarget.muted = true;
              e.currentTarget.play().catch(() => {});
            }
          }}
          onError={() => setVideoFailed(true)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            opacity: 1,
            transform: 'translateZ(0)',
          }}
        />
      ) : (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              width: 54,
              height: 54,
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.2)',
              background: 'rgba(255,255,255,0.03)',
              display: 'grid',
              placeItems: 'center',
              color: 'rgba(245,245,242,0.52)',
            }}
          >
            <Play size={18} fill="currentColor" style={{ marginLeft: 2 }} />
          </span>
        </div>
      )}

      {/* Subtle top & bottom gradient scrim */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background:
            'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, transparent 28%, transparent 66%, rgba(0,0,0,0.82) 100%)',
        }}
      />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '18px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
        }}
      >
        <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.18em', color: 'rgba(245,245,242,0.68)' }}>
          {item.index}
        </span>
        {hasVideo && (
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.28)',
              background: 'rgba(4,4,6,0.5)',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <Play size={11} fill="currentColor" style={{ marginLeft: 1 }} />
          </span>
        )}
      </div>

      <div style={{ position: 'relative', zIndex: 2, padding: '18px 20px 20px' }}>
        <div style={{ fontSize: 15, fontWeight: 500, letterSpacing: '-0.02em', color: '#f5f5f2' }}>
          {item.label}
        </div>
        {!hasVideo && (
          <div className="rb-mono" style={{ marginTop: 4, fontSize: 9.5, letterSpacing: '0.14em', color: 'rgba(245,245,242,0.42)' }}>
            VIDEO SLOT READY
          </div>
        )}
      </div>
    </button>
  );
}

/**
 * Simplified TRUST INDEX:
 * One bold headline, one restrained line, and a continuous right-to-left
 * horizontal slider of founder review videos.
 */
export default function TrustIndexSection({ reducedMotion = false }: TrustIndexSectionProps) {
  const { ref: sectionRef, inView: sectionInView } = useInViewport<HTMLElement>('200px 0px', false);
  const [activeVideo, setActiveVideo] = useState<FounderReviewVideo | null>(null);

  // Duplicate list for seamless infinite right-to-left loop
  const looped = [...FOUNDER_REVIEW_VIDEOS, ...FOUNDER_REVIEW_VIDEOS];

  return (
    <section
      ref={sectionRef}
      id="trust-index"
      data-tone="dark"
      className="rb-dark"
      style={{
        position: 'relative',
        background: '#090909',
        color: '#f4f4f2',
        borderTop: '1px solid rgba(244,244,242,0.08)',
        padding: 'clamp(72px, 9vw, 124px) 0 clamp(56px, 7vw, 96px)',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          maxWidth: 1440,
          margin: '0 auto',
          padding: '0 var(--rb-pad-x)',
          marginBottom: 'clamp(36px, 5vw, 60px)',
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: 'clamp(2.2rem, 5.2vw, 4.6rem)',
            fontWeight: 500,
            letterSpacing: '-0.048em',
            lineHeight: 0.94,
            color: '#f5f5f2',
            textTransform: 'uppercase',
          }}
        >
          BUILT ON TRUST.{' '}
          <span className="rb-serif" style={{ fontWeight: 400, textTransform: 'none', color: '#d8d8d8' }}>
            Proven through work.
          </span>
        </h2>

        <p
          style={{
            marginTop: 16,
            fontSize: 'clamp(14.5px, 1.25vw, 17.5px)',
            color: 'rgba(245,245,242,0.58)',
            letterSpacing: '-0.01em',
          }}
        >
          Real founders. Real perspective. Built to last.
        </p>
      </div>

      {/* Continuous right-to-left founder review video slider */}
      <div
        className="rb-trust-marquee-shell"
        style={{
          position: 'relative',
          width: '100%',
          overflow: 'hidden',
          padding: '6px 0',
        }}
      >
        <div
          className={reducedMotion ? '' : 'rb-trust-marquee-track'}
          style={
            reducedMotion
              ? { display: 'flex', overflowX: 'auto', paddingLeft: 'var(--rb-pad-x)' }
              : undefined
          }
        >
          {looped.map((item, idx) => (
            <FounderVideoCard
              key={`${item.id}-${idx}`}
              item={item}
              sectionInView={sectionInView}
              onOpen={setActiveVideo}
            />
          ))}
        </div>

        {/* Soft edge fade masks */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: 'clamp(24px, 6vw, 96px)',
            pointerEvents: 'none',
            background: 'linear-gradient(90deg, #090909 0%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: 'clamp(24px, 6vw, 96px)',
            pointerEvents: 'none',
            background: 'linear-gradient(270deg, #090909 0%, transparent 100%)',
          }}
        />
      </div>

      {/* Fullscreen sound-enabled founder video modal when a video URL is active */}
      {typeof document !== 'undefined' &&
        activeVideo &&
        activeVideo.videoUrl &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.label}
            onClick={() => setActiveVideo(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 10000,
              background: 'rgba(2,2,4,0.92)',
              display: 'grid',
              placeItems: 'center',
              padding: 20,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'relative',
                height: 'min(88dvh, 780px)',
                aspectRatio: '9 / 16',
                maxWidth: '94vw',
                borderRadius: 20,
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.22)',
                background: '#000',
              }}
            >
              <video
                src={activeVideo.videoUrl}
                poster={activeVideo.posterUrl}
                controls
                autoPlay
                playsInline
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Close video"
                style={{
                  position: 'absolute',
                  top: 14,
                  right: 14,
                  width: 36,
                  height: 36,
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.32)',
                  background: 'rgba(0,0,0,0.68)',
                  color: '#fff',
                  display: 'grid',
                  placeItems: 'center',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
