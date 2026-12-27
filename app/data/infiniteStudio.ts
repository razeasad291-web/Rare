export type DisciplineSculptureType =
  | 'strategy'
  | 'identity'
  | 'experience'
  | 'development'
  | 'growth';

export interface StudioDiscipline {
  id: string;
  index: string;
  title: string;
  shortTitle: string;
  headline: string;
  description: string;
  capabilities: string[];
  sculptureType: DisciplineSculptureType;
}

/**
 * LIGHT THROUGH GLASS — Exact five interactive optical glass disciplines.
 */
export const STUDIO_DISCIPLINES: StudioDiscipline[] = [
  {
    id: 'strategy',
    index: '01',
    title: 'STRATEGY',
    shortTitle: 'Strategy',
    headline: 'See beyond the obvious.',
    description:
      'We uncover opportunities, understand audiences and build strategic foundations that give ambitious brands a clear direction.',
    capabilities: [
      'Brand positioning',
      'Market intelligence',
      'Customer psychology',
      'Growth strategy',
    ],
    sculptureType: 'strategy',
  },
  {
    id: 'brand-identity',
    index: '02',
    title: 'BRAND IDENTITY',
    shortTitle: 'Identity',
    headline: 'Become unmistakable.',
    description:
      'We build distinctive brand identities that communicate value, create recognition and make brands impossible to confuse.',
    capabilities: [
      'Visual identity systems',
      'Art direction',
      'Brand language',
      'Creative systems',
    ],
    sculptureType: 'identity',
  },
  {
    id: 'digital-experience',
    index: '03',
    title: 'DIGITAL EXPERIENCE',
    shortTitle: 'Experience',
    headline: 'Make every interaction matter.',
    description:
      'We design digital experiences that combine beautiful interfaces, intuitive interactions and meaningful customer journeys.',
    capabilities: [
      'UI/UX design',
      'E-commerce experiences',
      'Digital interfaces',
      'Conversion optimisation',
    ],
    sculptureType: 'experience',
  },
  {
    id: 'development',
    index: '04',
    title: 'DEVELOPMENT',
    shortTitle: 'Development',
    headline: 'Built to perform.',
    description:
      'We engineer powerful digital products and platforms designed for performance, scalability and seamless experiences.',
    capabilities: [
      'Website development',
      'Application development',
      'E-commerce development',
      'Custom digital solutions',
    ],
    sculptureType: 'development',
  },
  {
    id: 'growth-marketing',
    index: '05',
    title: 'GROWTH & MARKETING',
    shortTitle: 'Growth',
    headline: 'Turn attention into momentum.',
    description:
      'We create focused marketing systems that connect brands with the right audience and turn visibility into measurable growth.',
    capabilities: [
      'Performance marketing',
      'Creative campaigns',
      'Audience acquisition',
      'Growth optimisation',
    ],
    sculptureType: 'growth',
  },
];

export interface FounderReviewVideo {
  id: string;
  index: string;
  label: string;
  /** Paste your founder review MP4 URL here anytime */
  videoUrl: string;
  /** Optional poster image URL */
  posterUrl?: string;
}

/**
 * TRUST INDEX — Right-to-left founder review video slider slots.
 * Zero fabricated names or quotes. Drop real MP4 URLs directly into `videoUrl`.
 */
export const FOUNDER_REVIEW_VIDEOS: FounderReviewVideo[] = [
  { id: 'fr-01', index: '01', label: 'Founder Review 01', videoUrl: '' },
  { id: 'fr-02', index: '02', label: 'Founder Review 02', videoUrl: '' },
  { id: 'fr-03', index: '03', label: 'Founder Review 03', videoUrl: '' },
  { id: 'fr-04', index: '04', label: 'Founder Review 04', videoUrl: '' },
  { id: 'fr-05', index: '05', label: 'Founder Review 05', videoUrl: '' },
  { id: 'fr-06', index: '06', label: 'Founder Review 06', videoUrl: '' },
];
