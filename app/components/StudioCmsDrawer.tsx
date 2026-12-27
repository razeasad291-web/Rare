'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  INITIAL_PROJECTS,
  SANITY_PROJECT_SCHEMA_PREVIEW,
  type MediaOrientation,
  type PreviewVariant,
  type Project,
  type WorkLayoutStyle,
} from '../data/studio';

interface StudioCmsDrawerProps {
  open: boolean;
  onClose: () => void;
  projects: Project[];
  onChangeProjects: (next: Project[]) => void;
}

const VARIANTS: PreviewVariant[] = ['aperture', 'monolith', 'wave', 'orbital'];
const LAYOUTS: { id: WorkLayoutStyle; label: string }[] = [
  { id: 'panoramic', label: 'Panoramic Full-Width' },
  { id: 'pink-split', label: 'Pink Sculptural Split' },
  { id: 'atmospheric', label: 'Atmospheric Backdrop' },
  { id: 'editorial-band', label: 'Editorial Black Band' },
];

export default function StudioCmsDrawer({ open, onClose, projects, onChangeProjects }: StudioCmsDrawerProps) {
  const [selectedId, setSelectedId] = useState<string>(projects[0]?.id ?? '');
  const [showSchema, setShowSchema] = useState(false);

  const selected = projects.find((p) => p.id === selectedId) ?? projects[0];

  const updateProject = (patch: Partial<Project>) => {
    if (!selected) return;
    onChangeProjects(projects.map((p) => (p.id === selected.id ? { ...p, ...patch } : p)));
  };

  const addProject = () => {
    const nextNum = String(projects.length + 1).padStart(2, '0');
    const id = `proj-${Date.now()}`;
    const next: Project = {
      id,
      slug: `project-slot-${nextNum}-${Date.now().toString().slice(-4)}`,
      index: nextNum,
      title: `New Project Slot ${nextNum}`,
      client: 'Client Name Pending',
      industry: 'Digital',
      category: 'Commerce',
      year: String(new Date().getFullYear()),
      summary: 'Replace with concise project summary and verified outcome framing.',
      isPlaceholder: true,
      layoutStyle: LAYOUTS[projects.length % LAYOUTS.length].id,
      orientation: 'landscape',
      previewVariant: VARIANTS[projects.length % VARIANTS.length],
      additionalVideos: [],
      role: 'Strategy · Design · Engineering',
      deliverables: ['Creative direction', 'Interactive build', 'CMS integration'],
      overview: 'Project overview awaiting real case study narrative.',
      challenge: 'Original client challenge awaiting approval.',
      approach: 'Creative and technical approach taken by Rare Build.',
      visualDevelopment: 'Add real horizontal or vertical frames below.',
      implementation: 'Engineering architecture and performance notes.',
      gallery: [
        { id: `g-${Date.now()}`, caption: 'Primary reel frame', orientation: 'landscape', kind: 'procedural', variant: 'aperture' },
      ],
      outcomes: [
        { id: `o-${Date.now()}`, label: 'Verified metric', value: 'Pending verified data', context: 'Add measured delta and timeframe', verified: false },
      ],
      featured: true,
    };
    onChangeProjects([...projects, next]);
    setSelectedId(id);
    setShowSchema(false);
  };

  const deleteProject = (id: string) => {
    if (projects.length <= 1) return;
    const filtered = projects.filter((p) => p.id !== id).map((p, idx) => ({ ...p, index: String(idx + 1).padStart(2, '0') }));
    onChangeProjects(filtered);
    setSelectedId(filtered[0]?.id ?? '');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ schema: SANITY_PROJECT_SCHEMA_PREVIEW, projects }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rare-build-projects-cms.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const resetDefaults = () => {
    onChangeProjects(INITIAL_PROJECTS);
    setSelectedId(INITIAL_PROJECTS[0].id);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          style={{ position: 'fixed', inset: 0, zIndex: 130, background: 'rgba(0,0,0,0.68)', display: 'flex', justifyContent: 'flex-end' }}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Rare Build Project Manager"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(780px, 100vw)',
              height: '100vh',
              background: '#090909',
              color: '#f4f4f2',
              borderLeft: '1px solid rgba(216,216,216,0.16)',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(245,245,242,0.14)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <p className="rb-mono" style={{ fontSize: 10, color: '#a4a49e', margin: 0, letterSpacing: '0.08em' }}>
                  Reusable Portfolio CMS · Saved locally
                </p>
                <h2 style={{ fontSize: 19, fontWeight: 600, margin: '4px 0 0', letterSpacing: '-0.025em' }}>
                  Manage Projects
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close project manager"
                style={{ width: 38, height: 38, borderRadius: 999, border: '1px solid rgba(245,245,242,0.24)', background: 'transparent', color: '#f5f5f2', display: 'grid', placeItems: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '12px 24px', borderBottom: '1px solid rgba(245,245,242,0.1)', display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button type="button" onClick={addProject} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 999, background: '#f5f5f2', color: '#060606', border: 'none', fontSize: 12, fontWeight: 600 }}>
                  <Plus size={14} /> Add project
                </button>
                <button type="button" onClick={() => setShowSchema((s) => !s)} style={{ padding: '8px 14px', borderRadius: 999, background: 'transparent', color: '#e5e5e0', border: '1px solid rgba(245,245,242,0.22)', fontSize: 12 }}>
                  {showSchema ? 'Back to editor' : 'Sanity schema'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" onClick={exportJson} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 999, background: 'transparent', color: '#e5e5e0', border: '1px solid rgba(245,245,242,0.2)', fontSize: 12 }}>
                  <Download size={13} /> Export JSON
                </button>
                <button type="button" onClick={resetDefaults} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 999, background: 'transparent', color: '#9e9e99', border: '1px solid rgba(245,245,242,0.16)', fontSize: 12 }}>
                  <RotateCcw size={13} /> Reset
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
              {showSchema ? (
                <pre className="rb-mono" style={{ background: '#121213', border: '1px solid rgba(245,245,242,0.14)', padding: 18, fontSize: 12, lineHeight: 1.6, color: '#e2e2dd', overflowX: 'auto' }}>
                  {JSON.stringify(SANITY_PROJECT_SCHEMA_PREVIEW, null, 2)}
                </pre>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 24 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {projects.map((p) => {
                      const active = selected?.id === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedId(p.id)}
                          style={{
                            textAlign: 'left',
                            padding: '12px 14px',
                            border: `1px solid ${active ? '#d8d8d8' : 'rgba(216,216,216,0.14)'}`,
                            background: active ? 'rgba(216,216,216,0.1)' : 'transparent',
                            color: '#f4f4f2',
                          }}
                        >
                          <div className="rb-mono" style={{ fontSize: 10, color: '#a4a49e', marginBottom: 4 }}>
                            {p.index} · {p.category} · {p.layoutStyle}
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{p.title}</div>
                        </button>
                      );
                    })}
                  </div>

                  {selected && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                      <label style={{ fontSize: 12, color: '#b4b4af' }}>
                        Project name
                        <input className="rb-input-dark" style={{ marginTop: 6 }} value={selected.title} onChange={(e) => updateProject({ title: e.target.value, isPlaceholder: false })} />
                      </label>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <label style={{ fontSize: 12, color: '#b4b4af' }}>
                          Client
                          <input className="rb-input-dark" style={{ marginTop: 6 }} value={selected.client} onChange={(e) => updateProject({ client: e.target.value })} />
                        </label>
                        <label style={{ fontSize: 12, color: '#b4b4af' }}>
                          Industry
                          <input className="rb-input-dark" style={{ marginTop: 6 }} value={selected.industry} onChange={(e) => updateProject({ industry: e.target.value })} />
                        </label>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <label style={{ fontSize: 12, color: '#b4b4af' }}>
                          Category
                          <input className="rb-input-dark" style={{ marginTop: 6 }} value={selected.category} onChange={(e) => updateProject({ category: e.target.value })} />
                        </label>
                        <label style={{ fontSize: 12, color: '#b4b4af' }}>
                          Year
                          <input className="rb-input-dark" style={{ marginTop: 6 }} value={selected.year} onChange={(e) => updateProject({ year: e.target.value })} />
                        </label>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        <label style={{ fontSize: 12, color: '#b4b4af' }}>
                          Editorial layout
                          <select className="rb-input-dark" style={{ marginTop: 6, background: '#0f0f10' }} value={selected.layoutStyle} onChange={(e) => updateProject({ layoutStyle: e.target.value as WorkLayoutStyle })}>
                            {LAYOUTS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                          </select>
                        </label>
                        <label style={{ fontSize: 12, color: '#b4b4af' }}>
                          Orientation
                          <select className="rb-input-dark" style={{ marginTop: 6, background: '#0f0f10' }} value={selected.orientation} onChange={(e) => updateProject({ orientation: e.target.value as MediaOrientation })}>
                            <option value="landscape">Horizontal</option>
                            <option value="portrait">Vertical</option>
                          </select>
                        </label>
                      </div>

                      <label style={{ fontSize: 12, color: '#b4b4af' }}>
                        Main video URL (MP4 / WebM)
                        <input className="rb-input-dark" style={{ marginTop: 6 }} placeholder="https://.../main-reel.mp4" value={selected.heroVideoUrl ?? ''} onChange={(e) => updateProject({ heroVideoUrl: e.target.value })} />
                      </label>

                      <label style={{ fontSize: 12, color: '#b4b4af' }}>
                        Cover image URL
                        <input className="rb-input-dark" style={{ marginTop: 6 }} placeholder="https://.../cover.jpg" value={selected.heroImageUrl ?? ''} onChange={(e) => updateProject({ heroImageUrl: e.target.value })} />
                      </label>

                      <label style={{ fontSize: 12, color: '#b4b4af' }}>
                        Introductory description
                        <textarea className="rb-input-dark" style={{ marginTop: 6, minHeight: 68, resize: 'vertical' }} value={selected.summary} onChange={(e) => updateProject({ summary: e.target.value })} />
                      </label>

                      <label style={{ fontSize: 12, color: '#b4b4af' }}>
                        Case study challenge
                        <textarea className="rb-input-dark" style={{ marginTop: 6, minHeight: 56, resize: 'vertical' }} value={selected.challenge} onChange={(e) => updateProject({ challenge: e.target.value })} />
                      </label>

                      <label style={{ fontSize: 12, color: '#b4b4af' }}>
                        Creative approach
                        <textarea className="rb-input-dark" style={{ marginTop: 6, minHeight: 56, resize: 'vertical' }} value={selected.approach} onChange={(e) => updateProject({ approach: e.target.value })} />
                      </label>

                      <div style={{ paddingTop: 10, borderTop: '1px solid rgba(245,245,242,0.12)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#b4b4af' }}>
                          <input type="checkbox" checked={selected.isPlaceholder} onChange={(e) => updateProject({ isPlaceholder: e.target.checked })} />
                          Temporary placeholder
                        </label>
                        {projects.length > 1 && (
                          <button type="button" onClick={() => deleteProject(selected.id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: '#d8d8d8', opacity: 0.78, fontSize: 12 }}>
                            <Trash2 size={14} /> Remove
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
