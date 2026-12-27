import { STUDIO_REELS, type Project } from '../data/studio';

export interface ExhibitionMediaItem {
  id: string;
  project: Project;
  projectIndex: number;
  title: string;
  subtitle: string;
  category: string;
  videoUrl: string;
  posterUrl: string;
  isReel: boolean;
  tone: 'obsidian' | 'pearl' | 'rose' | 'mist' | 'graphite';
}

export interface PortfolioWorldCameraState {
  x: number;
  z: number;
  yaw: number; // radians; 0 looks toward -Z
  pitch: number; // radians; positive looks up, negative looks down
  focusedProjectIndex: number;
}

const DEFAULT_CAMERA: PortfolioWorldCameraState = {
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0.04,
  focusedProjectIndex: 0,
};

let savedCameraState: PortfolioWorldCameraState = { ...DEFAULT_CAMERA };

export function saveWorldCameraState(next: PortfolioWorldCameraState) {
  savedCameraState = {
    x: Number.isFinite(next.x) ? next.x : 0,
    z: Number.isFinite(next.z) ? next.z : 0,
    yaw: Number.isFinite(next.yaw) ? next.yaw : 0,
    pitch: Number.isFinite(next.pitch) ? next.pitch : 0.04,
    focusedProjectIndex: next.focusedProjectIndex,
  };
}

export function getSavedWorldCameraState(): PortfolioWorldCameraState {
  return { ...savedCameraState };
}

export function cleanProjectTitle(title: string): string {
  return title.replace(/^Placeholder\s+\d+\s+[—-]\s+/i, '').trim() || title;
}

const HEAVY_PREVIEW_IDS = new Set([
  '1e8034f3379945c3ae5b9cd53533f41d.mov',
  '1ee9d9b23b53438e8b24aa23059abdfa.mp4',
  'b5b0a6dc352a41968f9485a410145b95.mp4',
  '566499bfd63846b987878ef56f96adf2.mp4',
  '15aec6ff255047d3b4de8e2880373072.mp4',
]);

/** True when a clip is a compact web-ready MP4 suitable for instant autoplay mosaics & thumbnails. */
export function isLightweightPreviewVideo(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  if (!trimmed || trimmed.endsWith('.mov')) return false;
  for (const id of HEAVY_PREVIEW_IDS) {
    if (trimmed.includes(id)) return false;
  }
  return true;
}

function getToneForProject(project: Project, variantOffset: number): ExhibitionMediaItem['tone'] {
  if (project.layoutStyle === 'pink-split') {
    return variantOffset % 2 === 0 ? 'rose' : 'obsidian';
  }
  if (project.layoutStyle === 'atmospheric') {
    return variantOffset % 2 === 0 ? 'mist' : 'graphite';
  }
  if (project.previewVariant === 'monolith') {
    return variantOffset % 2 === 0 ? 'pearl' : 'graphite';
  }
  return variantOffset % 2 === 0 ? 'obsidian' : 'pearl';
}

/**
 * Centralized media registry collecting ALL real existing portfolio videos
 * (each project's hero MP4 + each project's real additional motion reels + STUDIO_REELS)
 * linked directly to their corresponding Rare Build project case study.
 */
export function buildExhibitionMediaCatalog(projects: Project[]): ExhibitionMediaItem[] {
  const items: ExhibitionMediaItem[] = [];
  const seenUrls = new Set<string>();

  // 1. Primary project hero videos first
  projects.forEach((project, idx) => {
    const url = project.heroVideoUrl?.trim();
    if (!url || seenUrls.has(url)) return;
    seenUrls.add(url);

    const services = project.role
      ? project.role.split('·').map((s) => s.trim()).slice(0, 2).join(' · ')
      : project.category;

    items.push({
      id: `hero-${project.id}`,
      project,
      projectIndex: idx,
      title: cleanProjectTitle(project.title),
      subtitle: services || project.category,
      category: project.category,
      videoUrl: url,
      posterUrl: project.heroImageUrl || '',
      isReel: false,
      tone: getToneForProject(project, idx),
    });
  });

  // 2. Additional project motion reels linked to their owning projects
  projects.forEach((project, idx) => {
    for (const extra of project.additionalVideos || []) {
      const url = extra.url?.trim();
      if (!url || seenUrls.has(url)) continue;
      seenUrls.add(url);

      const services = project.role
        ? project.role.split('·').map((s) => s.trim()).slice(0, 2).join(' · ')
        : project.category;

      items.push({
        id: `extra-${project.id}-${extra.id}`,
        project,
        projectIndex: idx,
        title: `${cleanProjectTitle(project.title)} — ${extra.label}`,
        subtitle: services || project.category,
        category: project.category,
        videoUrl: url,
        posterUrl: project.heroImageUrl || '',
        isReel: true,
        tone: getToneForProject(project, idx + 1),
      });
    }
  });

  // 3. Any remaining unique STUDIO_REELS mapped cleanly to existing projects
  STUDIO_REELS.forEach((reel, rIdx) => {
    const url = reel.videoUrl?.trim();
    if (!url || seenUrls.has(url) || projects.length === 0) return;
    seenUrls.add(url);
    const projectIdx = rIdx % projects.length;
    const project = projects[projectIdx];
    items.push({
      id: `studio-${reel.id}`,
      project,
      projectIndex: projectIdx,
      title: `${cleanProjectTitle(project.title)} — ${reel.label}`,
      subtitle: project.category,
      category: project.category,
      videoUrl: url,
      posterUrl: project.heroImageUrl || '',
      isReel: true,
      tone: getToneForProject(project, projectIdx + rIdx),
    });
  });

  // Guarantee fallback items if a user ever deletes videos via CMS
  if (items.length === 0) {
    projects.forEach((project, idx) => {
      items.push({
        id: `poster-${project.id}`,
        project,
        projectIndex: idx,
        title: cleanProjectTitle(project.title),
        subtitle: project.category,
        category: project.category,
        videoUrl: '',
        posterUrl: project.heroImageUrl || '',
        isReel: false,
        tone: getToneForProject(project, idx),
      });
    });
  }

  return items;
}

export interface RotundaScreenPlacement {
  id: string;
  tier: 'lower' | 'mid' | 'upper' | 'crown';
  col: number;
  colsInRing: number;
  theta: number; // angle around Y axis (0 = -Z straight ahead)
  radius: number;
  arcAngle: number;
  height: number;
  y: number;
  media: ExhibitionMediaItem;
}

/**
 * Generates a balanced 360-degree multi-tier curved rotunda screen layout
 * using every unique video in the Rare Build catalog with zero adjacent duplicates.
 */
export function buildRotundaLayout(
  catalog: ExhibitionMediaItem[],
  rotundaRadius: number
): RotundaScreenPlacement[] {
  if (catalog.length === 0) return [];
  const placements: RotundaScreenPlacement[] = [];
  const total = catalog.length;

  const tiers: Array<{
    tier: RotundaScreenPlacement['tier'];
    cols: number;
    y: number;
    height: number;
    radiusOffset: number;
    arcFill: number;
    angleShift: number;
    phaseOffset: number;
  }> = [
    // Lower panoramic ring
    {
      tier: 'lower',
      cols: 10,
      y: 1.72,
      height: 2.38,
      radiusOffset: 0,
      arcFill: 0.88,
      angleShift: 0,
      phaseOffset: 0,
    },
    // Eye-level primary panoramic ring
    {
      tier: 'mid',
      cols: 10,
      y: 4.46,
      height: 2.54,
      radiusOffset: -0.14,
      arcFill: 0.88,
      angleShift: Math.PI / 10, // subtly staggered architectural masonry
      phaseOffset: 3,
    },
    // Upper gallery ring
    {
      tier: 'upper',
      cols: 10,
      y: 7.2,
      height: 2.38,
      radiusOffset: 0,
      arcFill: 0.88,
      angleShift: 0,
      phaseOffset: 6,
    },
    // Elevated curved clerestory crown ring visible when looking up
    {
      tier: 'crown',
      cols: 8,
      y: 9.52,
      height: 1.68,
      radiusOffset: -0.78,
      arcFill: 0.82,
      angleShift: Math.PI / 8,
      phaseOffset: 1,
    },
  ];

  for (const cfg of tiers) {
    const step = (Math.PI * 2) / cfg.cols;
    for (let col = 0; col < cfg.cols; col++) {
      let mediaIdx = (col + cfg.phaseOffset) % total;
      if (col === cfg.cols - 1 && total > 2 && mediaIdx === cfg.phaseOffset % total) {
        mediaIdx = (mediaIdx + 1) % total;
      }
      const media = catalog[mediaIdx];
      placements.push({
        id: `scr-${cfg.tier}-${col}`,
        tier: cfg.tier,
        col,
        colsInRing: cfg.cols,
        theta: col * step + cfg.angleShift,
        radius: rotundaRadius + cfg.radiusOffset,
        arcAngle: step * cfg.arcFill,
        height: cfg.height,
        y: cfg.y,
        media,
      });
    }
  }

  return placements;
}

/**
 * Curated subset for the homepage curved live-video preview aperture.
 */
export function buildPreviewVideoWall(
  catalog: ExhibitionMediaItem[],
  cols: number,
  rows: number
): Array<{ id: string; col: number; row: number; media: ExhibitionMediaItem }> {
  if (catalog.length === 0) return [];
  const total = catalog.length;
  const out: Array<{ id: string; col: number; row: number; media: ExhibitionMediaItem }> = [];
  for (let row = 0; row < rows; row++) {
    const shift = (row * Math.max(2, Math.floor(total / 2))) % total;
    for (let col = 0; col < cols; col++) {
      const idx = (col + shift) % total;
      out.push({
        id: `pvw-r${row}-c${col}`,
        col,
        row,
        media: catalog[idx],
      });
    }
  }
  return out;
}
