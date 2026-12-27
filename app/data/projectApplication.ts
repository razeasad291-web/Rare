export type BusinessOption =
  | 'Fashion & Lifestyle'
  | 'Technology / SaaS'
  | 'Automotive'
  | 'Beauty & Wellness'
  | 'Retail & E-commerce'
  | 'Real Estate'
  | 'Hospitality'
  | 'Other';

export type ServiceOption =
  | 'Brand Identity & Branding'
  | 'Website Development'
  | 'Shopify / E-commerce'
  | 'Custom Software & Applications'
  | 'Digital Marketing & Growth'
  | 'Performance Marketing'
  | 'Creative Production & Video'
  | 'Complete Digital Transformation'
  | 'Something else';

export type InvestmentOption =
  | 'Under ₹1 lakh'
  | '₹1–3 lakh'
  | '₹3–5 lakh'
  | '₹5–10 lakh'
  | '₹10–25 lakh'
  | '₹25 lakh+'
  | 'Custom Budget';

export type TimelineOption =
  | 'Immediately'
  | 'Within 2 weeks'
  | 'Within a month'
  | 'Within 3 months'
  | 'Just exploring';

export const BUSINESS_OPTIONS: BusinessOption[] = [
  'Fashion & Lifestyle',
  'Technology / SaaS',
  'Automotive',
  'Beauty & Wellness',
  'Retail & E-commerce',
  'Real Estate',
  'Hospitality',
  'Other',
];

export const SERVICE_OPTIONS: ServiceOption[] = [
  'Brand Identity & Branding',
  'Website Development',
  'Shopify / E-commerce',
  'Custom Software & Applications',
  'Digital Marketing & Growth',
  'Performance Marketing',
  'Creative Production & Video',
  'Complete Digital Transformation',
  'Something else',
];

export const INVESTMENT_OPTIONS: InvestmentOption[] = [
  'Under ₹1 lakh',
  '₹1–3 lakh',
  '₹3–5 lakh',
  '₹5–10 lakh',
  '₹10–25 lakh',
  '₹25 lakh+',
  'Custom Budget',
];

export const TIMELINE_OPTIONS: TimelineOption[] = [
  'Immediately',
  'Within 2 weeks',
  'Within a month',
  'Within 3 months',
  'Just exploring',
];

export const CALL_TIME_SLOTS = [
  '11:00 AM',
  '2:00 PM',
  '4:30 PM',
  '6:30 PM',
] as const;

export interface ProjectApplicationPayload {
  id: string;
  submittedAt: string;
  source: 'rare-build-interactive-application';
  businesses: string[];
  services: string[];
  investmentRange: string;
  startTimeline: string;
  preferredCall?: {
    dateLabel: string;
    timeSlot: string;
  };
  contact: {
    fullName: string;
    companyName: string;
    email: string;
    whatsapp: string;
  };
  description: string;
}

export type ApplicationDeliveryStatus = 'delivered' | 'local_preview';

export interface SubmissionResult {
  ok: boolean;
  deliveryStatus?: ApplicationDeliveryStatus;
  error?: string;
}

export const APPLICATIONS_STORAGE_KEY = 'rarebuild_applications_v1';

/**
 * Configure your live CRM / webhook / email backend URL via `VITE_LEAD_ENDPOINT`
 * in your environment (e.g. `.env` or hosting dashboard).
 */
export function getLeadEndpoint(): string {
  const raw = import.meta.env.VITE_LEAD_ENDPOINT;
  return typeof raw === 'string' ? raw.trim() : '';
}

function saveApplicationLocally(payload: ProjectApplicationPayload) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(APPLICATIONS_STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as ProjectApplicationPayload[]) : [];
    const next = Array.isArray(existing) ? [payload, ...existing] : [payload];
    window.localStorage.setItem(APPLICATIONS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues cleanly.
  }
}

export function formatApplicationSummary(payload: ProjectApplicationPayload): string {
  return [
    `Rare Build — New Project Application (${payload.id})`,
    ``,
    `Name: ${payload.contact.fullName}`,
    `Company: ${payload.contact.companyName}`,
    `Email: ${payload.contact.email}`,
    `WhatsApp: ${payload.contact.whatsapp}`,
    ``,
    `Business: ${payload.businesses.join(', ')}`,
    `Services: ${payload.services.join(', ')}`,
    `Investment: ${payload.investmentRange}`,
    `Timeline: ${payload.startTimeline}`,
    payload.preferredCall
      ? `Preferred Call: ${payload.preferredCall.dateLabel} · ${payload.preferredCall.timeSlot}`
      : '',
    payload.description ? `\nNotes:\n${payload.description}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

/**
 * Submits a structured Rare Build project application.
 * - If `VITE_LEAD_ENDPOINT` is configured, performs a real POST request and reports
 *   honest success/error states without pretending failed requests delivered.
 * - If no endpoint is configured, persists locally on the device and clearly returns
 *   `deliveryStatus: 'local_preview'` so the UI can disclose preview mode honestly.
 */
export async function submitProjectApplication(
  payload: ProjectApplicationPayload
): Promise<SubmissionResult> {
  const endpoint = getLeadEndpoint();

  if (endpoint) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        let message = `Unable to deliver right now (status ${response.status}). Please try again.`;
        try {
          const body = (await response.json()) as { error?: string; message?: string };
          if (body?.error || body?.message) {
            message = String(body.error || body.message);
          }
        } catch {
          // Keep generic HTTP error message.
        }
        return { ok: false, error: message };
      }

      saveApplicationLocally(payload);
      return { ok: true, deliveryStatus: 'delivered' };
    } catch {
      return {
        ok: false,
        error: 'Network error while sending your brief. Your answers are safe — please retry.',
      };
    }
  }

  // No live backend endpoint configured — save locally and report honestly.
  await new Promise((resolve) => window.setTimeout(resolve, 680));
  saveApplicationLocally(payload);
  return { ok: true, deliveryStatus: 'local_preview' };
}
