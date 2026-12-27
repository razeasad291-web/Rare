'use client';

import { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { PreviewVariant } from '../data/studio';

interface MotionPreviewProps {
  variant: PreviewVariant;
  label: string;
  index: string;
  videoUrl?: string;
  imageUrl?: string;
  controls?: boolean;
  autoPlay?: boolean;
  onExpand?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

const DURATION_SEC = 12;

export default function MotionPreview({
  variant,
  label,
  index,
  videoUrl,
  imageUrl,
  controls = false,
  autoPlay = true,
  onExpand,
  className,
  style,
}: MotionPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef(0);
  const [playing, setPlaying] = useState(autoPlay);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  const hasVideo = Boolean(videoUrl && videoUrl.trim().length > 0 && !videoFailed);
  const hasImage = Boolean(!hasVideo && imageUrl && imageUrl.trim().length > 0 && !imgFailed);

  useEffect(() => {
    setVideoReady(false);
    setVideoFailed(false);
  }, [videoUrl]);

  // Sync video element muted & play state explicitly for reliable autoplay across browsers
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !hasVideo) return;
    v.muted = muted;
    v.defaultMuted = true;
    if (playing) {
      const p = v.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      v.pause();
    }
  }, [playing, muted, hasVideo, videoUrl]);

  useEffect(() => {
    if (!hasVideo && !hasImage) {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      let raf = 0;
      let lastTs = performance.now();
      let lastUiUpdate = 0;

      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.max(1, Math.floor(rect.width * dpr));
        canvas.height = Math.max(1, Math.floor(rect.height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      const draw = (ts: number) => {
        const dt = Math.min((ts - lastTs) / 1000, 0.05);
        lastTs = ts;
        if (playing) {
          progressRef.current = (progressRef.current + dt / DURATION_SEC) % 1;
        }
        const p = progressRef.current;
        const phase = p * Math.PI * 2;
        const rect = canvas.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;

        // Clear with studio dark base
        ctx.fillStyle = variant === 'monolith' ? '#e9e9e3' : '#0f0f10';
        ctx.fillRect(0, 0, w, h);

        const ink = variant === 'monolith' ? '#0e0e0f' : '#f2f2ee';
        const subtle = variant === 'monolith' ? 'rgba(10,10,10,0.1)' : 'rgba(245,245,242,0.09)';

        // Architectural background hairline grid
        ctx.strokeStyle = subtle;
        ctx.lineWidth = 1;
        const step = Math.max(36, Math.round(w / 10));
        ctx.beginPath();
        for (let x = step; x < w; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        }
        for (let y = step; y < h; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();

        ctx.save();
        ctx.translate(w / 2, h / 2);

        if (variant === 'aperture') {
          const baseR = Math.min(w, h) * 0.34;
          for (let i = 0; i < 14; i++) {
            const ratio = 1 - i * 0.062;
            const rx = baseR * ratio * (1 + Math.sin(phase + i * 0.35) * 0.08);
            const ry = baseR * ratio * (0.72 + Math.cos(phase - i * 0.25) * 0.14);
            ctx.save();
            ctx.rotate(phase * 0.25 + i * 0.12);
            ctx.strokeStyle = i < 2 ? ink : `rgba(245,245,242,${0.12 + (14 - i) * 0.045})`;
            ctx.lineWidth = i === 0 ? 1.5 : 1;
            ctx.beginPath();
            ctx.ellipse(0, 0, Math.max(4, rx), Math.max(4, ry), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          const coreGrad = ctx.createRadialGradient(-baseR * 0.2, -baseR * 0.2, 2, 0, 0, baseR * 0.48);
          coreGrad.addColorStop(0, '#f5f5f2');
          coreGrad.addColorStop(0.45, '#6a6d73');
          coreGrad.addColorStop(1, '#0c0c0d');
          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.arc(0, 0, baseR * 0.44, 0, Math.PI * 2);
          ctx.fill();
        } else if (variant === 'monolith') {
          const bars = 9;
          const bw = Math.min(w, h) * 0.56;
          const bh = Math.min(w, h) * 0.048;
          for (let i = 0; i < bars; i++) {
            const offset = (i - (bars - 1) / 2) * (bh * 1.65);
            const shift = Math.sin(phase + i * 0.55) * (w * 0.08);
            const widthScale = 0.55 + Math.cos(phase * 2 + i * 0.4) * 0.4;
            ctx.fillStyle = i === 4 ? '#080808' : `rgba(12,12,12,${0.18 + ((bars - Math.abs(i - 4)) / bars) * 0.72})`;
            ctx.fillRect(shift - (bw * widthScale) / 2, offset - bh / 2, bw * widthScale, bh);
          }
        } else if (variant === 'wave') {
          const rows = 11;
          const amp = Math.min(w, h) * 0.095;
          for (let r = 0; r < rows; r++) {
            const y0 = (r - (rows - 1) / 2) * (h * 0.068);
            ctx.beginPath();
            ctx.strokeStyle = r === 5 ? '#f5f5f2' : `rgba(245,245,242,${0.14 + (1 - Math.abs(r - 5) / 6) * 0.62})`;
            ctx.lineWidth = r === 5 ? 1.8 : 1;
            const segments = 56;
            for (let s = 0; s <= segments; s++) {
              const x = -w * 0.44 + (s / segments) * (w * 0.88);
              const env = Math.sin((s / segments) * Math.PI);
              const y = y0 + Math.sin(s * 0.24 - phase + r * 0.45) * amp * env;
              if (s === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        } else {
          // orbital
          const maxR = Math.min(w, h) * 0.36;
          for (let i = 0; i < 6; i++) {
            const r = maxR * (0.28 + i * 0.14);
            ctx.strokeStyle = i === 5 ? ink : `rgba(245,245,242,${0.16 + i * 0.11})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();

            const ang = phase * (i % 2 === 0 ? 1 : -1) + i * 1.1;
            const px = Math.cos(ang) * r;
            const py = Math.sin(ang) * r;
            ctx.fillStyle = ink;
            ctx.beginPath();
            ctx.arc(px, py, i === 5 ? 5.5 : 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#f5f5f2';
          ctx.beginPath();
          ctx.arc(0, 0, Math.max(6, maxR * 0.08), 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        if (controls && ts - lastUiUpdate > 80) {
          lastUiUpdate = ts;
          setProgress(p);
        }

        raf = window.requestAnimationFrame(draw);
      };

      raf = window.requestAnimationFrame(draw);
      return () => {
        window.cancelAnimationFrame(raf);
        ro.disconnect();
      };
    }
  }, [variant, playing, hasVideo, hasImage, controls]);

  const handleScrub = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    progressRef.current = clamped;
    setProgress(clamped);
    if (videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime = clamped * videoRef.current.duration;
    }
  };

  const isLight = !hasVideo && !hasImage && variant === 'monolith';
  const fgColor = isLight ? '#0e0e0f' : '#f5f5f2';
  const mutedColor = isLight ? 'rgba(14,14,15,0.62)' : 'rgba(245,245,242,0.64)';

  const formatTime = (frac: number) => {
    const total = hasVideo && videoRef.current?.duration ? videoRef.current.duration : DURATION_SEC;
    const sec = Math.floor(frac * total);
    return `00:${String(sec).padStart(2, '0')} / 00:${String(Math.floor(total)).padStart(2, '0')}`;
  };

  return (
    <div
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: isLight ? '#e9e9e3' : '#0f0f10',
        ...style,
      }}
    >
      {hasVideo ? (
        <>
          {imageUrl && !videoReady && (
            <img
              src={imageUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          )}
          <video
            ref={videoRef}
            src={videoUrl}
            poster={imageUrl}
            muted={muted}
            loop
            playsInline
            autoPlay={autoPlay}
            preload={autoPlay ? 'metadata' : 'none'}
            onLoadedData={() => setVideoReady(true)}
            onCanPlay={(e) => {
              setVideoReady(true);
              if (playing && e.currentTarget.paused) {
                e.currentTarget.muted = muted;
                e.currentTarget.play().catch(() => {});
              }
            }}
            onPlaying={() => setVideoReady(true)}
            onError={() => {
              setVideoFailed(true);
              setVideoReady(false);
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (v.duration) setProgress(v.currentTime / v.duration);
            }}
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              opacity: videoReady || !imageUrl ? 1 : 0,
              transition: 'opacity 260ms ease',
              transform: 'translateZ(0)',
            }}
          />
        </>
      ) : hasImage ? (
        <img
          src={imageUrl}
          alt={label}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        <canvas
          ref={canvasRef}
          aria-label={`Procedural motion preview for ${label}`}
          style={{ width: '100%', height: '100%', display: 'block' }}
        />
      )}

      {/* Subtle corner index */}
      <div
        className="rb-mono"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          padding: '16px 18px 28px',
          background: hasVideo || hasImage ? 'linear-gradient(to bottom, rgba(6,6,6,0.52), transparent)' : 'none',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: 10,
          letterSpacing: '0.08em',
          color: fgColor,
          pointerEvents: 'none',
          opacity: 0.92,
        }}
      >
        <span>RB / {index}</span>
        <span>{hasVideo ? 'VIDEO REEL' : hasImage ? 'STILL PLATE' : 'TEMP REEL SLOT'}</span>
      </div>

      {/* Measured scrim + real playback controls */}
      {controls && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            padding: '28px 18px 16px',
            background: isLight
              ? 'linear-gradient(to top, rgba(233,233,227,0.92), transparent)'
              : 'linear-gradient(to top, rgba(6,6,6,0.86), transparent)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause preview' : 'Play preview'}
            style={{
              width: 34,
              height: 34,
              borderRadius: 999,
              border: `1px solid ${mutedColor}`,
              background: 'transparent',
              color: fgColor,
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            {playing ? <Pause size={13} /> : <Play size={13} />}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.005}
            value={progress}
            onChange={(e) => handleScrub(parseFloat(e.target.value))}
            aria-label="Scrub reel timeline"
            style={{
              flex: 1,
              accentColor: fgColor,
              height: 2,
              cursor: 'pointer',
            }}
          />

          <span className="rb-mono" style={{ fontSize: 10, color: mutedColor, whiteSpace: 'nowrap' }}>
            {formatTime(progress)}
          </span>

          {hasVideo && (
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute video' : 'Mute video'}
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: `1px solid ${mutedColor}`,
                background: 'transparent',
                color: fgColor,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
          )}

          {onExpand && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Open fullscreen cinema preview"
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                border: `1px solid ${mutedColor}`,
                background: 'transparent',
                color: fgColor,
                display: 'grid',
                placeItems: 'center',
                flexShrink: 0,
              }}
            >
              <Maximize2 size={13} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
