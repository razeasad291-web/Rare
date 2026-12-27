export type MediaOrientation = 'landscape' | 'portrait';
export type PreviewVariant = 'aperture' | 'monolith' | 'wave' | 'orbital';
export type WorkLayoutStyle = 'panoramic' | 'pink-split' | 'atmospheric' | 'editorial-band';

export const STUDIO_TEXTURES = {
  chromeRings: '/src/assets/images/rb_chrome_texture_1798140839016.jpg',
  mistGallery: '/src/assets/images/rb_mist_texture_1798140837361.jpg',
  pinkSculpture: '/src/assets/images/rb_pink_sculpture_1798140838167.jpg',
};

export interface ProjectMediaItem {
  id: string;
  caption: string;
  orientation: MediaOrientation;
  kind: 'procedural' | 'video' | 'image';
  url?: string;
  variant: PreviewVariant;
}

export interface ProjectOutcomeSlot {
  id: string;
  label: string;
  value: string;
  context: string;
  verified: boolean;
}

export interface Project {
  id: string;
  slug: string;
  index: string;
  title: string;
  client: string;
  industry: string;
  category: string;
  year: string;
  summary: string;
  isPlaceholder: boolean;
  layoutStyle: WorkLayoutStyle;
  orientation: MediaOrientation;
  previewVariant: PreviewVariant;
  heroVideoUrl?: string;
  heroImageUrl?: string;
  additionalVideos: { id: string; label: string; url: string }[];
  role: string;
  deliverables: string[];
  overview: string;
  challenge: string;
  approach: string;
  visualDevelopment: string;
  implementation: string;
  gallery: ProjectMediaItem[];
  outcomes: ProjectOutcomeSlot[];
  featured: boolean;
}

export interface Capability {
  number: string;
  id: string;
  title: string;
  shortTitle: string;
  summary: string;
  detail: string;
  deliverables: string[];
  geometry: 'rings' | 'grid' | 'prism' | 'axis' | 'orbit' | 'aperture' | 'wave' | 'monolith';
}

export interface TransformationSlot {
  id: string;
  number: string;
  dimension: string;
  headline: string;
  description: string;
  metricPlaceholder: string;
  evidenceNote: string;
}

export interface EnquiryRecord {
  id: string;
  name: string;
  email: string;
  company: string;
  projectType: string;
  budget: string;
  timeline: string;
  message: string;
  createdAt: string;
}

export interface StudioReel {
  id: string;
  index: string;
  label: string;
  videoUrl: string;
  durationLabel: string;
  aspect: string;
}

export const STUDIO_REELS: StudioReel[] = [
  {
    id: 'reel-01',
    index: '01',
    label: 'Reel 01',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/c608b8d8057d46c79286d42237930c03.mp4',
    durationLabel: '00:08',
    aspect: '9 / 16',
  },
  {
    id: 'reel-02',
    index: '02',
    label: 'Reel 02',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/87afcdcdb72f4996a7a34ef3a1300601.mp4',
    durationLabel: '00:05',
    aspect: '9 / 16',
  },
  {
    id: 'reel-03',
    index: '03',
    label: 'Reel 03',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/3fddce01d9b9463b9edff9f2e6a2a507.mp4',
    durationLabel: '00:18',
    aspect: '9 / 16',
  },
  {
    id: 'reel-04',
    index: '04',
    label: 'Reel 04',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/64a7c8944f6c495fba9f6a2d2cfad69f.mp4',
    durationLabel: '00:30',
    aspect: '9 / 16',
  },
  {
    id: 'reel-05',
    index: '05',
    label: 'Reel 05',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/8632493529424018823ec4f3b9de118f.mp4',
    durationLabel: '00:15',
    aspect: '9 / 16',
  },
  {
    id: 'reel-06',
    index: '06',
    label: 'Reel 06',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/1e8034f3379945c3ae5b9cd53533f41d.mov',
    durationLabel: '00:12',
    aspect: '9 / 16',
  },
  {
    id: 'reel-07',
    index: '07',
    label: 'Reel 07',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/1ee9d9b23b53438e8b24aa23059abdfa.mp4',
    durationLabel: '00:14',
    aspect: '9 / 16',
  },
  {
    id: 'reel-08',
    index: '08',
    label: 'Reel 08',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/b5b0a6dc352a41968f9485a410145b95.mp4',
    durationLabel: '00:16',
    aspect: '9 / 16',
  },
  {
    id: 'reel-09',
    index: '09',
    label: 'Reel 09',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/566499bfd63846b987878ef56f96adf2.mp4',
    durationLabel: '00:12',
    aspect: '9 / 16',
  },
  {
    id: 'reel-10',
    index: '10',
    label: 'Reel 10',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/15aec6ff255047d3b4de8e2880373072.mp4',
    durationLabel: '00:18',
    aspect: '9 / 16',
  },
];

export interface RareStory {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  posterUrl: string;
  /** Fallback duration (seconds) when a slot uses a still poster instead of an MP4 */
  fallbackDurationSec?: number;
}

/**
 * RARE / STORIES — Replace any `videoUrl` below with your own vertical 9:16 MP4 URL.
 * Setting `videoUrl` to an empty string gracefully displays the poster plate with a timed bar.
 */
export const RARE_STORIES: RareStory[] = [
  {
    id: 'story-01',
    index: '01',
    title: 'Fashion Commerce',
    subtitle: 'Editorial storefronts & lookbook motion',
    // Story 1 — Uploaded Shopify vertical MP4
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/c608b8d8057d46c79286d42237930c03.mp4',
    posterUrl: STUDIO_TEXTURES.chromeRings,
    fallbackDurationSec: 8,
  },
  {
    id: 'story-02',
    index: '02',
    title: 'Beauty Commerce',
    subtitle: 'Tactile product worlds & launch films',
    // Replaceable MP4 slot 2
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/87afcdcdb72f4996a7a34ef3a1300601.mp4',
    posterUrl: STUDIO_TEXTURES.pinkSculpture,
    fallbackDurationSec: 6,
  },
  {
    id: 'story-03',
    index: '03',
    title: 'Product Commerce',
    subtitle: 'Sculptural merchandising & conversion craft',
    // Replaceable MP4 slot 3
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/3fddce01d9b9463b9edff9f2e6a2a507.mp4',
    posterUrl: STUDIO_TEXTURES.mistGallery,
    fallbackDurationSec: 8,
  },
  {
    id: 'story-04',
    index: '04',
    title: 'Digital Experiences',
    subtitle: 'Interactive flagships & WebGL direction',
    // Replaceable MP4 slot 4
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/64a7c8944f6c495fba9f6a2d2cfad69f.mp4',
    posterUrl: STUDIO_TEXTURES.chromeRings,
    fallbackDurationSec: 8,
  },
  {
    id: 'story-05',
    index: '05',
    title: 'Brand Worlds',
    subtitle: 'Sculptural campaigns & moving identity',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/1e8034f3379945c3ae5b9cd53533f41d.mov',
    posterUrl: STUDIO_TEXTURES.pinkSculpture,
    fallbackDurationSec: 8,
  },
  {
    id: 'story-06',
    index: '06',
    title: 'Motion Craft',
    subtitle: 'Kinetic direction & film studies',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/1ee9d9b23b53438e8b24aa23059abdfa.mp4',
    posterUrl: STUDIO_TEXTURES.mistGallery,
    fallbackDurationSec: 8,
  },
  {
    id: 'story-07',
    index: '07',
    title: 'Spatial 3D',
    subtitle: 'Interactive worlds & real-time light',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/b5b0a6dc352a41968f9485a410145b95.mp4',
    posterUrl: STUDIO_TEXTURES.chromeRings,
    fallbackDurationSec: 8,
  },
  {
    id: 'story-08',
    index: '08',
    title: 'Launch Films',
    subtitle: 'Campaign reveals & digital premieres',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/566499bfd63846b987878ef56f96adf2.mp4',
    posterUrl: STUDIO_TEXTURES.mistGallery,
    fallbackDurationSec: 8,
  },
  {
    id: 'story-09',
    index: '09',
    title: 'Flagship Systems',
    subtitle: 'End-to-end digital craft in motion',
    videoUrl: 'https://cdn.shopify.com/videos/c/o/v/15aec6ff255047d3b4de8e2880373072.mp4',
    posterUrl: STUDIO_TEXTURES.chromeRings,
    fallbackDurationSec: 8,
  },
];

export const STUDIO_INFO = {
  brand: 'RARE BUILD',
  tagline: 'We make brands impossible to ignore.',
  supporting: 'We build digital experiences, brands and technology that move businesses forward.',
  email: 'hello@rarebuild.com',
  location: 'India — Working globally',
  availability: 'Accepting selected Q1–Q2 studio commissions',
};

export const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-01',
    slug: 'commerce-concept-01',
    index: '01',
    title: 'Placeholder 01 — Digital Flagship',
    client: 'Client Name Pending',
    industry: 'Digital Commerce',
    category: 'Commerce',
    year: 'Template',
    summary: 'Panoramic flagship slot built for widescreen product film, editorial storytelling, and seamless mobile checkout choreography.',
    isPlaceholder: true,
    layoutStyle: 'panoramic',
    orientation: 'portrait',
    previewVariant: 'aperture',
    heroVideoUrl: 'https://cdn.shopify.com/videos/c/o/v/7a99fa93488e49bcadc959cb4e55851a.mp4',
    heroImageUrl: STUDIO_TEXTURES.chromeRings,
    additionalVideos: [
      { id: 'r1', label: 'Reel 01', url: 'https://cdn.shopify.com/videos/c/o/v/c608b8d8057d46c79286d42237930c03.mp4' },
      { id: 'r6', label: 'Reel 06', url: 'https://cdn.shopify.com/videos/c/o/v/1e8034f3379945c3ae5b9cd53533f41d.mov' },
    ],
    role: 'Strategy · Design · WebGL · Commerce',
    deliverables: ['Digital flagship', 'Interactive lookbook', 'Headless commerce architecture', 'Motion system'],
    overview: 'A full-width editorial flagship slot demonstrating how Rare Build stages cinema reels and sculptural product stories. Replace this copy and attach your approved MP4 reel or photography inside Manage Projects.',
    challenge: 'Reserved for the original client brief, commercial friction points, and market positioning challenge.',
    approach: 'Reserved for the strategic thesis, creative direction, interaction architecture, and engineering plan.',
    visualDevelopment: 'Supports full-bleed horizontal films, vertical mobile captures, and high-resolution editorial galleries.',
    implementation: 'Document frontend systems, performance budgets, CMS workflows, and commerce integrations shipped in production.',
    gallery: [
      { id: 'g1-1', caption: 'Primary looping film — portrait reel (4:5)', orientation: 'portrait', kind: 'video', url: 'https://cdn.shopify.com/videos/c/o/v/7a99fa93488e49bcadc959cb4e55851a.mp4', variant: 'aperture' },
      { id: 'g1-2', caption: 'Editorial still plate — landscape slot (16:9)', orientation: 'landscape', kind: 'image', url: STUDIO_TEXTURES.chromeRings, variant: 'monolith' },
      { id: 'g1-3', caption: 'Motion choreography study — landscape slot (16:9)', orientation: 'landscape', kind: 'procedural', variant: 'wave' },
    ],
    outcomes: [
      { id: 'o1-1', label: 'Conversion impact', value: 'Pending verified data', context: 'Add measured delta and timeframe after launch', verified: false },
      { id: 'o1-2', label: 'Revenue influence', value: 'Pending verified data', context: 'Add audited commercial figure with client approval', verified: false },
      { id: 'o1-3', label: 'Performance score', value: 'Pending verified data', context: 'Add post-launch Core Web Vitals snapshot', verified: false },
    ],
    featured: true,
  },
  {
    id: 'proj-02',
    slug: 'identity-concept-02',
    index: '02',
    title: 'Placeholder 02 — Brand World',
    client: 'Client Name Pending',
    industry: 'Brand & Culture',
    category: 'Identity',
    year: 'Template',
    summary: 'Unexpected editorial pink sculptural split designed for vertical identity films, typographic posters, and campaign art direction.',
    isPlaceholder: true,
    layoutStyle: 'pink-split',
    orientation: 'landscape',
    previewVariant: 'monolith',
    heroVideoUrl: 'https://cdn.shopify.com/videos/c/o/v/d708df58050845c19227757573306dc8.mp4',
    heroImageUrl: STUDIO_TEXTURES.pinkSculpture,
    additionalVideos: [
      { id: 'r2', label: 'Reel 02', url: 'https://cdn.shopify.com/videos/c/o/v/87afcdcdb72f4996a7a34ef3a1300601.mp4' },
      { id: 'r7', label: 'Reel 07', url: 'https://cdn.shopify.com/videos/c/o/v/1ee9d9b23b53438e8b24aa23059abdfa.mp4' },
    ],
    role: 'Brand Strategy · Identity · Art Direction',
    deliverables: ['Brand positioning', 'Visual identity system', 'Typography & grid rules', 'Art direction bible'],
    overview: 'Built for brands that require more than a logo: a coherent sculptural world spanning typography, motion language, editorial photography, and digital presence.',
    challenge: 'Reserved for the positioning problem, category sameness, or brand transformation mandate.',
    approach: 'Reserved for how strategic clarity translated into a distinctive editorial identity system.',
    visualDevelopment: 'Replace with real vertical posters, print monographs, packaging studies, or identity motion reels via Manage Projects.',
    implementation: 'Outline rollout guidelines across web, campaign production, social presence, and internal brand tooling.',
    gallery: [
      { id: 'g2-1', caption: 'Primary looping film — landscape reel (4:3)', orientation: 'landscape', kind: 'video', url: 'https://cdn.shopify.com/videos/c/o/v/d708df58050845c19227757573306dc8.mp4', variant: 'monolith' },
      { id: 'g2-2', caption: 'Sculptural still plate — portrait slot (3:4)', orientation: 'portrait', kind: 'image', url: STUDIO_TEXTURES.pinkSculpture, variant: 'orbital' },
    ],
    outcomes: [
      { id: 'o2-1', label: 'Brand clarity', value: 'Pending verified data', context: 'Replace with approved client feedback or research', verified: false },
      { id: 'o2-2', label: 'Launch reach', value: 'Pending verified data', context: 'Replace with audited campaign reporting', verified: false },
    ],
    featured: true,
  },
  {
    id: 'proj-03',
    slug: 'product-concept-03',
    index: '03',
    title: 'Placeholder 03 — Digital Product',
    client: 'Client Name Pending',
    industry: 'Software & Technology',
    category: 'Product',
    year: 'Template',
    summary: 'Full-bleed atmospheric architectural backdrop framing an interactive software walkthrough, product system, and UX architecture.',
    isPlaceholder: true,
    layoutStyle: 'atmospheric',
    orientation: 'landscape',
    previewVariant: 'wave',
    heroVideoUrl: 'https://cdn.shopify.com/videos/c/o/v/f22287e957214c789192a510a2db7843.mp4',
    heroImageUrl: STUDIO_TEXTURES.mistGallery,
    additionalVideos: [
      { id: 'r3', label: 'Reel 03', url: 'https://cdn.shopify.com/videos/c/o/v/3fddce01d9b9463b9edff9f2e6a2a507.mp4' },
      { id: 'r8', label: 'Reel 08', url: 'https://cdn.shopify.com/videos/c/o/v/b5b0a6dc352a41968f9485a410145b95.mp4' },
    ],
    role: 'Product Strategy · UX/UI · Engineering',
    deliverables: ['Product architecture', 'Design system', 'Full-stack web application', 'Interactive prototyping'],
    overview: 'A cinematic storytelling layout for complex software products, platforms, and digital transformation tools crafted to feel calm and intuitive.',
    challenge: 'Reserved for the operational bottleneck, legacy UX friction, or scaling challenge.',
    approach: 'Reserved for research insights, interaction principles, and modular engineering choices.',
    visualDevelopment: 'Designed to house screen-recorded demo loops, component matrices, and real-time 3D prototypes.',
    implementation: 'Capture architecture notes, accessibility compliance, responsiveness benchmarks, and deployment lifecycle.',
    gallery: [
      { id: 'g3-1', caption: 'Primary looping film — landscape reel (3:2)', orientation: 'landscape', kind: 'video', url: 'https://cdn.shopify.com/videos/c/o/v/f22287e957214c789192a510a2db7843.mp4', variant: 'wave' },
      { id: 'g3-2', caption: 'Atmospheric space plate — landscape slot (16:9)', orientation: 'landscape', kind: 'image', url: STUDIO_TEXTURES.mistGallery, variant: 'aperture' },
    ],
    outcomes: [
      { id: 'o3-1', label: 'Adoption metric', value: 'Pending verified data', context: 'Add verified active-user or workflow outcome', verified: false },
      { id: 'o3-2', label: 'Efficiency gain', value: 'Pending verified data', context: 'Add measured time or cost reduction', verified: false },
    ],
    featured: true,
  },
  {
    id: 'proj-04',
    slug: 'campaign-concept-04',
    index: '04',
    title: 'Placeholder 04 — Campaign Film',
    client: 'Client Name Pending',
    industry: 'Creative Production',
    category: 'Campaign',
    year: 'Template',
    summary: 'Monumental editorial band paired with a live orbital motion canvas built for widescreen film drops and launch orchestration.',
    isPlaceholder: true,
    layoutStyle: 'editorial-band',
    orientation: 'portrait',
    previewVariant: 'orbital',
    heroVideoUrl: 'https://cdn.shopify.com/videos/c/o/v/c2c2b14fb27a4b2caccb8df14eb0d5eb.mp4',
    heroImageUrl: STUDIO_TEXTURES.pinkSculpture,
    additionalVideos: [
      { id: 'r4', label: 'Reel 04', url: 'https://cdn.shopify.com/videos/c/o/v/64a7c8944f6c495fba9f6a2d2cfad69f.mp4' },
      { id: 'r9', label: 'Reel 09', url: 'https://cdn.shopify.com/videos/c/o/v/566499bfd63846b987878ef56f96adf2.mp4' },
    ],
    role: 'Creative Direction · Content · Growth',
    deliverables: ['Campaign concept', 'Film & motion direction', 'Landing experience', 'PR & launch toolkit'],
    overview: 'Designed to showcase launch campaigns where film, digital experience, and cultural narrative operate as one integrated system.',
    challenge: 'Reserved for the launch objective, audience ambition, and cultural positioning brief.',
    approach: 'Reserved for the creative hook, visual pacing, and multi-channel rollout sequence.',
    visualDevelopment: 'Add real hero campaign films, vertical cutdowns, stills, and behind-the-scenes frames in Manage Projects.',
    implementation: 'Document channel orchestration, creative iterations, and post-launch optimization.',
    gallery: [
      { id: 'g4-1', caption: 'Primary looping campaign film — vertical reel (9:16)', orientation: 'portrait', kind: 'video', url: 'https://cdn.shopify.com/videos/c/o/v/c2c2b14fb27a4b2caccb8df14eb0d5eb.mp4', variant: 'orbital' },
      { id: 'g4-2', caption: 'Editorial still plate — portrait slot (3:4)', orientation: 'portrait', kind: 'image', url: STUDIO_TEXTURES.pinkSculpture, variant: 'wave' },
    ],
    outcomes: [
      { id: 'o4-1', label: 'Engagement lift', value: 'Pending verified data', context: 'Insert verified campaign analytics', verified: false },
      { id: 'o4-2', label: 'Press & presence', value: 'Pending verified data', context: 'Insert verified earned media placements', verified: false },
    ],
    featured: true,
  },
  {
    id: 'proj-05',
    slug: 'spatial-concept-05',
    index: '05',
    title: 'Placeholder 05 — Spatial Experience',
    client: 'Client Name Pending',
    industry: 'Interactive 3D & WebGL',
    category: 'Spatial',
    year: 'Template',
    summary: 'Sculptural exhibition slot prepared for interactive 3D showreels, spatial product previews, and experimental motion studies.',
    isPlaceholder: true,
    layoutStyle: 'panoramic',
    orientation: 'landscape',
    previewVariant: 'aperture',
    heroVideoUrl: 'https://cdn.shopify.com/videos/c/o/v/a48179190d4440ed89cd6629d777f360.mp4',
    heroImageUrl: STUDIO_TEXTURES.chromeRings,
    additionalVideos: [
      { id: 'r5', label: 'Reel 05', url: 'https://cdn.shopify.com/videos/c/o/v/8632493529424018823ec4f3b9de118f.mp4' },
      { id: 'r10', label: 'Reel 10', url: 'https://cdn.shopify.com/videos/c/o/v/15aec6ff255047d3b4de8e2880373072.mp4' },
    ],
    role: 'Creative Technology · 3D · Engineering',
    deliverables: ['3D exhibition environment', 'Real-time shaders', 'Responsive WebGL build', 'Motion choreography'],
    overview: 'A flexible fifth project slot built for real-time 3D web experiences and flagship launches. Replace copy, poster image, and MP4 reel inside Manage Projects.',
    challenge: 'Reserved for the original brief, spatial storytelling challenge, and performance targets.',
    approach: 'Reserved for camera choreography, PBR material direction, and mobile-first optimization strategy.',
    visualDevelopment: 'Attach real widescreen film loops, poster frames, and additional video studies via Manage Projects.',
    implementation: 'Document WebGL optimizations, lazy asset pipelines, and responsive fallbacks.',
    gallery: [
      { id: 'g5-1', caption: 'Primary looping film — landscape reel (4:3)', orientation: 'landscape', kind: 'video', url: 'https://cdn.shopify.com/videos/c/o/v/a48179190d4440ed89cd6629d777f360.mp4', variant: 'aperture' },
      { id: 'g5-2', caption: 'Chrome reflection plate — landscape slot (16:9)', orientation: 'landscape', kind: 'image', url: STUDIO_TEXTURES.chromeRings, variant: 'orbital' },
    ],
    outcomes: [
      { id: 'o5-1', label: 'Session engagement', value: 'Pending verified data', context: 'Add verified post-launch measurement with approval', verified: false },
      { id: 'o5-2', label: 'Load performance', value: 'Pending verified data', context: 'Add audited mobile & desktop benchmark', verified: false },
    ],
    featured: true,
  },
  {
    id: 'proj-06',
    slug: 'launch-system-06',
    index: '06',
    title: 'Placeholder 06 — Launch System',
    client: 'Client Name Pending',
    industry: 'Brand & Digital Production',
    category: 'Launch',
    year: 'Template',
    summary: 'Widescreen launch cinema slot built for high-impact flagship film loops, editorial product stories, and multi-channel rollouts.',
    isPlaceholder: true,
    layoutStyle: 'atmospheric',
    orientation: 'landscape',
    previewVariant: 'wave',
    heroVideoUrl: 'https://cdn.shopify.com/videos/c/o/v/4946e41a76d94791943c9221e261daa0.mp4',
    heroImageUrl: STUDIO_TEXTURES.mistGallery,
    additionalVideos: [],
    role: 'Direction · Design · Engineering · Film',
    deliverables: ['Launch film system', 'Editorial flagship', 'Interactive showcase', 'Multi-market rollout'],
    overview: 'A sixth dedicated showcase slot bringing together film production, interactive architecture, and high-speed digital delivery.',
    challenge: 'Reserved for the launch challenge, audience positioning, and creative direction mandate.',
    approach: 'Reserved for film direction, digital storytelling architecture, and rollout execution.',
    visualDevelopment: 'Replace with final approved stills, cutdowns, and behind-the-scenes frames via Manage Projects.',
    implementation: 'Document video delivery pipeline, caching strategy, and responsive playback tuning.',
    gallery: [
      { id: 'g6-1', caption: 'Primary looping film — landscape reel (4:3)', orientation: 'landscape', kind: 'video', url: 'https://cdn.shopify.com/videos/c/o/v/4946e41a76d94791943c9221e261daa0.mp4', variant: 'wave' },
      { id: 'g6-2', caption: 'Atmospheric gallery plate — landscape slot (16:9)', orientation: 'landscape', kind: 'image', url: STUDIO_TEXTURES.mistGallery, variant: 'aperture' },
    ],
    outcomes: [
      { id: 'o6-1', label: 'Launch reach', value: 'Pending verified data', context: 'Add verified post-launch analytics', verified: false },
      { id: 'o6-2', label: 'Conversion lift', value: 'Pending verified data', context: 'Add audited commercial figure with approval', verified: false },
    ],
    featured: true,
  },
];

export const CAPABILITIES: Capability[] = [
  {
    number: '01',
    id: 'brand-strategy',
    title: 'Brand strategy and identity',
    shortTitle: 'Brand Strategy',
    summary: 'Positioning, naming, identity systems, and art direction built to hold attention.',
    detail: 'We strip away category clichés to define a sharp strategic point of view, then build the visual, verbal, and typographic language that makes every touchpoint unmistakably yours.',
    deliverables: ['Brand positioning & narrative', 'Naming & architecture', 'Identity & typographic systems', 'Art direction guidelines'],
    geometry: 'rings',
  },
  {
    number: '02',
    id: 'web-design-dev',
    title: 'Website design and development',
    shortTitle: 'Web Development',
    summary: 'Editorial websites, interactive WebGL flagships, and high-speed frontend engineering.',
    detail: 'From experimental brand launches to multi-market platforms, we craft bespoke digital flagships engineered for fluid motion, crisp typography, and measurable speed.',
    deliverables: ['Interactive art direction', 'Three.js / WebGL scenes', 'Scroll & motion choreography', 'Headless CMS engineering'],
    geometry: 'grid',
  },
  {
    number: '03',
    id: 'apps-software',
    title: 'Application and software development',
    shortTitle: 'Software & Apps',
    summary: 'Web applications, custom platforms, and internal tools shaped around real human workflows.',
    detail: 'We partner from product discovery through production engineering to ship scalable software with clean interfaces, thoughtful state design, and resilient architecture.',
    deliverables: ['Product discovery & UX', 'Design systems', 'Full-stack web apps', 'API & workflow integration'],
    geometry: 'prism',
  },
  {
    number: '04',
    id: 'ecommerce-cro',
    title: 'E-commerce and conversion optimisation',
    shortTitle: 'Conversion',
    summary: 'Distinctive digital storefronts tuned to turn visual desire into repeatable revenue.',
    detail: 'Great commerce never forces a choice between brand craft and conversion rigor. We pair editorial merchandising with frictionless checkout flows and continuous testing.',
    deliverables: ['Headless storefronts', 'Product storytelling pages', 'Checkout & funnel audits', 'Conversion experimentation'],
    geometry: 'axis',
  },
  {
    number: '05',
    id: 'digital-growth',
    title: 'Digital marketing and growth',
    shortTitle: 'Marketing',
    summary: 'Structured acquisition, retention, and performance creative grounded in clear data.',
    detail: 'We align creative direction with distribution so every campaign compounds equity while driving qualified demand across search, social, and lifecycle channels.',
    deliverables: ['Growth strategy', 'Performance creative', 'Lifecycle & retention flows', 'Analytics & attribution setup'],
    geometry: 'orbit',
  },
  {
    number: '06',
    id: 'campaigns-content',
    title: 'Creative campaigns and content production',
    shortTitle: 'Production',
    summary: 'Launch concepts, film direction, 3D visual assets, and editorial content systems.',
    detail: 'We conceive and direct cohesive campaign worlds designed to live natively across widescreen hero reels, vertical social formats, and interactive landing experiences.',
    deliverables: ['Campaign concepting', 'Motion & 3D direction', 'Editorial photo & film briefs', 'Multi-format asset kits'],
    geometry: 'aperture',
  },
  {
    number: '07',
    id: 'digital-transformation',
    title: 'Digital transformation & brand presence',
    shortTitle: 'Transformation',
    summary: 'Modernising legacy platforms, launch narratives, and digital operating models.',
    detail: 'When businesses outgrow scattered tools and dated positioning, we bring strategy, design, and engineering under one roof to rebuild foundations for the next decade.',
    deliverables: ['Digital maturity audits', 'Platform modernisation', 'PR & launch narratives', 'AI workflow integration'],
    geometry: 'monolith',
  },
];

export const TRANSFORMATION_SLOTS: TransformationSlot[] = [
  {
    id: 'tx-01',
    number: '01',
    dimension: 'Conversion Architecture',
    headline: 'Turning visitor attention into measurable commercial intent.',
    description: 'Dedicated slot for verified checkout, lead-funnel, and onboarding transformation case studies once client data is approved for publication.',
    metricPlaceholder: 'Awaiting verified delta',
    evidenceNote: 'Requires approved baseline, timeframe, and attribution source.',
  },
  {
    id: 'tx-02',
    number: '02',
    dimension: 'Revenue & Commerce Impact',
    headline: 'Connecting brand distinction directly to sustained revenue growth.',
    description: 'Dedicated slot for audited post-launch revenue, average order value, or repeat-purchase outcomes from Rare Build commerce engagements.',
    metricPlaceholder: 'Awaiting verified figure',
    evidenceNote: 'No estimated or projected numbers are published here.',
  },
  {
    id: 'tx-03',
    number: '03',
    dimension: 'Digital Modernisation',
    headline: 'Replacing fragmented legacy stacks with cohesive, fast platforms.',
    description: 'Dedicated slot for engineering velocity, page performance, and operational efficiency results documented after platform cutover.',
    metricPlaceholder: 'Awaiting verified benchmark',
    evidenceNote: 'Documented with real production telemetry and client sign-off.',
  },
];

export const PROJECT_TYPES = [
  'Brand Strategy & Identity',
  'Website & 3D Experience',
  'Application & Software',
  'E-Commerce Flagship',
  'Campaign & Content',
  'Digital Transformation',
];

export const BUDGET_RANGES = [
  'Under $15k',
  '$15k – $35k',
  '$35k – $75k',
  '$75k – $150k',
  '$150k+',
  'To be defined',
];

export const SANITY_PROJECT_SCHEMA_PREVIEW = {
  name: 'project',
  title: 'Rare Build Project',
  type: 'document',
  fields: [
    'title (string)',
    'client (string)',
    'industry (string)',
    'category (string)',
    'slug (slug)',
    'index (string)',
    'year (string)',
    'layoutStyle (panoramic | pink-split | atmospheric | editorial-band)',
    'orientation (landscape | portrait)',
    'summary (text)',
    'heroImageUrl (image)',
    'heroVideoUrl (url)',
    'additionalVideos (array<url>)',
    'gallery (array<projectMedia>)',
    'role (string)',
    'deliverables (array<string>)',
    'overview / challenge / approach / visualDevelopment / implementation (text)',
    'outcomes (array<verifiedOutcome>)',
  ],
};

export const PROJECTS_STORAGE_KEY = 'rarebuild_projects_v6';
export const ENQUIRIES_STORAGE_KEY = 'rarebuild_enquiries_v1';

export function loadProjects(): Project[] {
  if (typeof window === 'undefined') return INITIAL_PROJECTS;
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return INITIAL_PROJECTS;
    const parsed = JSON.parse(raw) as Project[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_PROJECTS;
  } catch {
    return INITIAL_PROJECTS;
  }
}

export function saveProjects(projects: Project[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota issues cleanly.
  }
}

export function loadEnquiries(): EnquiryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ENQUIRIES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as EnquiryRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveEnquiries(enquiries: EnquiryRecord[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ENQUIRIES_STORAGE_KEY, JSON.stringify(enquiries));
  } catch {
    // Ignore storage quota issues cleanly.
  }
}
