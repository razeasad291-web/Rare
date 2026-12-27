'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, X } from 'lucide-react';
import type { Project } from '../data/studio';
import MotionPreview from './MotionPreview';

interface CaseStudyPageProps {
  project: Project;
  allProjects: Project[];
  onBack: () => void;
  onSelectProject: (slug: string) => void;
  onOpenCms: () => void;
  onStartProject: () => void;
  backLabel?: string;
}

export default function CaseStudyPage({
  project,
  allProjects,
  onBack,
  onSelectProject,
  onOpenCms,
  onStartProject,
  backLabel = 'Back to Selected Works',
}: CaseStudyPageProps) {
  const [lightboxMedia, setLightboxMedia] = useState<{ label: string; index: string; variant: Project['previewVariant']; url?: string; kind: 'procedural' | 'video' | 'image' } | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [project.slug]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxMedia(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const related = allProjects.filter((p) => p.slug !== project.slug).slice(0, 2);

  return (
    <motion.article
      key={project.slug}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      style={{ background: '#050505', color: '#f4f4f2', minHeight: '100vh', paddingTop: 72 }}
    >
      {/* Top breadcrumb bar */}
      <div
        className="rb-hairline-b"
        style={{
          padding: '18px var(--rb-pad-x)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <button type="button" onClick={onBack} className="rb-link-underline" style={{ borderBottom: 'none', paddingBottom: 0 }}>
          <ArrowLeft size={14} /> {backLabel}
        </button>

        <div className="rb-mono" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: '#9e9e99', flexWrap: 'wrap' }}>
          <span>Project {project.index}</span>
          <span aria-hidden="true">·</span>
          <span>{project.client}</span>
          <span aria-hidden="true">·</span>
          <span>{project.industry}</span>
          <span aria-hidden="true">·</span>
          <span>{project.isPlaceholder ? 'Temporary Template' : project.year}</span>
        </div>

        <button
          type="button"
          onClick={onOpenCms}
          className="rb-mono"
          style={{
            background: 'none',
            border: '1px solid rgba(216,216,216,0.26)',
            color: '#e6e6e2',
            padding: '7px 14px',
            borderRadius: 999,
            fontSize: 11,
            whiteSpace: 'nowrap',
          }}
        >
          Edit in Project Manager
        </button>
      </div>

      {/* Title & Full-screen Opening Video/Motion Stage */}
      <section style={{ padding: 'clamp(48px, 6vw, 88px) var(--rb-pad-x) 40px', maxWidth: 1440, margin: '0 auto' }}>
        <p className="rb-kicker" style={{ marginBottom: 20 }}>
          {project.role}
        </p>
        <h1 className="rb-display" style={{ marginBottom: 28, maxWidth: '16ch' }}>
          {project.title}
        </h1>
        <p className="rb-lead" style={{ maxWidth: 660 }}>
          {project.summary}
        </p>
      </section>

      <section style={{ padding: '0 var(--rb-pad-x)', maxWidth: 1440, margin: '0 auto' }}>
        <div
          style={{
            width: '100%',
            maxWidth: project.orientation === 'portrait' ? 540 : '100%',
            margin: project.orientation === 'portrait' ? '0 auto' : 0,
            aspectRatio: project.orientation === 'portrait' ? '4 / 5' : '16 / 9',
            border: '1px solid rgba(245,245,242,0.14)',
          }}
          data-cursor="PLAY"
        >
          <MotionPreview
            variant={project.previewVariant}
            label={project.title}
            index={project.index}
            videoUrl={project.heroVideoUrl}
            imageUrl={project.heroImageUrl}
            controls
            autoPlay
            onExpand={() =>
              setLightboxMedia({
                label: project.title,
                index: project.index,
                variant: project.previewVariant,
                url: project.heroVideoUrl || project.heroImageUrl,
                kind: project.heroVideoUrl ? 'video' : project.heroImageUrl ? 'image' : 'procedural',
              })
            }
          />
        </div>
      </section>

      {/* Project Overview + Deliverables */}
      <section className="rb-section rb-light" style={{ marginTop: 96 }}>
        <div className="rb-section-inner">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '48px 72px', alignItems: 'start' }}>
            <div>
              <p className="rb-kicker" style={{ marginBottom: 16 }}>01. Project overview</p>
              <h2 className="rb-h2" style={{ fontSize: 'clamp(1.9rem, 3.4vw, 3rem)', marginBottom: 22 }}>
                Setting the brief<br /><span className="rb-serif">in motion.</span>
              </h2>
              <p className="rb-lead">{project.overview}</p>
            </div>
            <div style={{ borderTop: '1px solid var(--rb-line-light)', paddingTop: 22 }}>
              <p className="rb-kicker" style={{ marginBottom: 16 }}>Deliverables</p>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {project.deliverables.map((item, idx) => (
                  <li
                    key={item}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '12px 0',
                      borderBottom: '1px solid var(--rb-line-light)',
                      fontSize: 14,
                    }}
                  >
                    <span>{item}</span>
                    <span className="rb-mono" style={{ fontSize: 11, color: '#6b6b66' }}>0{idx + 1}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Challenge & Approach */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '48px 72px',
              marginTop: 88,
              paddingTop: 56,
              borderTop: '1px solid var(--rb-line-light)',
            }}
          >
            <div>
              <p className="rb-kicker" style={{ marginBottom: 14 }}>02. The original challenge</p>
              <p style={{ fontSize: 15, lineHeight: 1.75, color: '#333330', margin: 0 }}>{project.challenge}</p>
            </div>
            <div>
              <p className="rb-kicker" style={{ marginBottom: 14 }}>03. Our creative approach</p>
              <p style={{ fontSize: 15, lineHeight: 1.75, color: '#333330', margin: 0 }}>{project.approach}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Visual Development Gallery (Horizontal + Vertical support) */}
      <section className="rb-section rb-dark">
        <div className="rb-section-inner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 24, marginBottom: 56 }}>
            <div>
              <p className="rb-kicker" style={{ marginBottom: 14 }}>04. Visual development</p>
              <h2 className="rb-h2" style={{ fontSize: 'clamp(2rem, 4vw, 3.6rem)' }}>
                Frames, reels <span className="rb-serif">&amp; studies.</span>
              </h2>
            </div>
            <p className="rb-lead" style={{ maxWidth: 420 }}>{project.visualDevelopment}</p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24, alignItems: 'start' }}>
            {project.gallery.map((item, idx) => (
              <figure key={item.id} style={{ margin: 0 }}>
                <div
                  style={{
                    aspectRatio: item.orientation === 'portrait' ? '4 / 5' : '16 / 10',
                    border: '1px solid rgba(245,245,242,0.14)',
                    cursor: 'pointer',
                  }}
                  data-cursor="EXPAND"
                  onClick={() =>
                    setLightboxMedia({
                      label: item.caption,
                      index: `${project.index}.${idx + 1}`,
                      variant: item.variant,
                      url: item.url,
                      kind: item.kind,
                    })
                  }
                >
                  <MotionPreview
                    variant={item.variant}
                    label={item.caption}
                    index={`${project.index}.${idx + 1}`}
                    videoUrl={item.kind === 'video' ? item.url : undefined}
                    imageUrl={item.kind === 'image' ? item.url : undefined}
                    autoPlay
                  />
                </div>
                <figcaption className="rb-mono" style={{ marginTop: 12, fontSize: 11, color: '#9e9e99', display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span>{item.caption}</span>
                  <span style={{ whiteSpace: 'nowrap' }}>{item.orientation === 'portrait' ? 'Vertical' : 'Horizontal'}</span>
                </figcaption>
              </figure>
            ))}
          </div>

          {/* Implementation */}
          <div style={{ marginTop: 96, paddingTop: 56, borderTop: '1px solid var(--rb-line-dark)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 36 }}>
            <p className="rb-kicker">05. Final implementation</p>
            <p className="rb-lead" style={{ maxWidth: 680 }}>{project.implementation}</p>
          </div>
        </div>
      </section>

      {/* Results & Impact (Strictly verified-data placeholders) */}
      <section className="rb-section rb-light">
        <div className="rb-section-inner">
          <div style={{ marginBottom: 48 }}>
            <p className="rb-kicker" style={{ marginBottom: 14 }}>06. Results and impact</p>
            <h2 className="rb-h2" style={{ fontSize: 'clamp(2rem, 4vw, 3.4rem)' }}>
              Verified outcomes <span className="rb-serif">only.</span>
            </h2>
          </div>

          <div style={{ borderTop: '1px solid var(--rb-line-light)' }}>
            {project.outcomes.map((outcome) => (
              <div
                key={outcome.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: 16,
                  padding: '28px 0',
                  borderBottom: '1px solid var(--rb-line-light)',
                  alignItems: 'baseline',
                }}
              >
                <span style={{ fontSize: 15, fontWeight: 600 }}>{outcome.label}</span>
                <span className="rb-mono" style={{ fontSize: 14, color: outcome.verified ? '#0a0a0a' : '#6c6c67' }}>
                  {outcome.value}
                </span>
                <span style={{ fontSize: 13, color: '#575754' }}>{outcome.context}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Related Projects */}
      <section className="rb-section rb-dark">
        <div className="rb-section-inner">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginBottom: 48 }}>
            <div>
              <p className="rb-kicker" style={{ marginBottom: 12 }}>07. Continue exploring</p>
              <h2 className="rb-h2" style={{ fontSize: 'clamp(1.8rem, 3.6vw, 3rem)' }}>Related works</h2>
            </div>
            <button type="button" onClick={onStartProject} className="rb-btn-solid">
              Start a project <ArrowUpRight size={15} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28 }}>
            {related.map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectProject(rel.slug)}
                data-cursor="OPEN"
                style={{
                  textAlign: 'left',
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  color: 'inherit',
                }}
              >
                <div style={{ aspectRatio: '16 / 10', border: '1px solid rgba(245,245,242,0.14)', marginBottom: 16 }}>
                  <MotionPreview
                    variant={rel.previewVariant}
                    label={rel.title}
                    index={rel.index}
                    videoUrl={rel.heroVideoUrl}
                    imageUrl={rel.heroImageUrl}
                    autoPlay={false}
                  />
                </div>
                <div className="rb-mono" style={{ fontSize: 11, color: '#9e9e99', marginBottom: 6 }}>
                  {rel.index} · {rel.category}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 20, fontWeight: 600, letterSpacing: '-0.03em' }}>{rel.title}</span>
                  <ArrowUpRight size={18} />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Fullscreen Lightbox */}
      {lightboxMedia && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxMedia.label}
          onClick={() => setLightboxMedia(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 140,
            background: 'rgba(5,5,5,0.96)',
            padding: 'clamp(16px, 4vw, 48px)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="rb-mono" style={{ fontSize: 12, color: '#c8c8c3' }}>
              {lightboxMedia.index} — {lightboxMedia.label}
            </span>
            <button
              type="button"
              onClick={() => setLightboxMedia(null)}
              aria-label="Close fullscreen preview"
              style={{
                width: 40,
                height: 40,
                borderRadius: 999,
                border: '1px solid rgba(245,245,242,0.28)',
                background: 'transparent',
                color: '#f5f5f2',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <X size={16} />
            </button>
          </div>
          <div style={{ flex: 1, minHeight: 0, border: '1px solid rgba(245,245,242,0.16)' }} onClick={(e) => e.stopPropagation()}>
            <MotionPreview
              variant={lightboxMedia.variant}
              label={lightboxMedia.label}
              index={lightboxMedia.index}
              videoUrl={lightboxMedia.kind === 'video' ? lightboxMedia.url : undefined}
              imageUrl={lightboxMedia.kind === 'image' ? lightboxMedia.url : undefined}
              controls
              autoPlay
            />
          </div>
        </div>
      )}
    </motion.article>
  );
}
