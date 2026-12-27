'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Clock,
  Copy,
  Loader2,
  X,
} from 'lucide-react';
import { STUDIO_INFO } from '../data/studio';
import {
  BUSINESS_OPTIONS,
  CALL_TIME_SLOTS,
  INVESTMENT_OPTIONS,
  SERVICE_OPTIONS,
  TIMELINE_OPTIONS,
  formatApplicationSummary,
  submitProjectApplication,
  type ApplicationDeliveryStatus,
  type ProjectApplicationPayload,
} from '../data/projectApplication';

export interface LaunchOrigin {
  x: number;
  y: number;
}

interface ProjectApplicationProps {
  open: boolean;
  origin: LaunchOrigin | null;
  onClose: () => void;
  reducedMotion?: boolean;
}

type StepIndex = 0 | 1 | 2 | 3 | 4 | 5;
const TOTAL_INPUT_STEPS = 5;

const STEP_META = [
  {
    number: '01',
    island: 'YOUR WORLD',
    heading: 'What business',
    accent: 'do you run?',
    helper: 'Tap one or more categories.',
  },
  {
    number: '02',
    island: 'SCOPE',
    heading: 'What should we',
    accent: 'create together?',
    helper: 'Select every discipline you envision.',
  },
  {
    number: '03',
    island: 'INVESTMENT',
    heading: 'Project',
    accent: 'investment?',
    helper: 'Shapes the right team & craft.',
  },
  {
    number: '04',
    island: 'BOOK CALL',
    heading: 'Kickoff &',
    accent: 'discovery call.',
    helper: 'Pick your rhythm and preferred call slot.',
  },
  {
    number: '05',
    island: 'CONFIRM',
    heading: 'Direct',
    accent: 'contact.',
    helper: 'Your brief stays private with our studio.',
  },
] as const;

interface UpcomingDay {
  key: string;
  weekday: string;
  dayNum: string;
  month: string;
  label: string;
}

function buildUpcomingDays(count = 6): UpcomingDay[] {
  const days: UpcomingDay[] = [];
  const d = new Date();
  let safety = 0;
  while (days.length < count && safety < 21) {
    safety++;
    d.setDate(d.getDate() + 1);
    const dow = d.getDay();
    if (dow === 0) continue; // Skip Sundays for cleaner studio scheduling
    const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
    const month = d.toLocaleDateString('en-US', { month: 'short' });
    const dayNum = String(d.getDate()).padStart(2, '0');
    days.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${dayNum}`,
      weekday,
      dayNum,
      month,
      label: `${weekday}, ${dayNum} ${month}`,
    });
  }
  return days;
}

/** Deterministic subtle star positions for the ambient studio backdrop behind the phone */
const BACKDROP_STARS = Array.from({ length: 42 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 1.1) * 43758.5453;
  const s2 = Math.sin(i * 78.233 + 3.7) * 43758.5453;
  const s3 = Math.sin(i * 39.425 + 7.3) * 43758.5453;
  return {
    left: `${(s1 - Math.floor(s1)) * 100}%`,
    top: `${(s2 - Math.floor(s2)) * 100}%`,
    size: 1 + (s3 - Math.floor(s3)) * 1.8,
    opacity: 0.18 + (s3 - Math.floor(s3)) * 0.52,
    delay: (i % 7) * 0.45,
  };
});

/** Platinum sparkle burst rays used on the Appointment Booked celebration seal */
const SPARK_RAYS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 54 + (i % 3) * 18;
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist,
    size: i % 2 === 0 ? 4 : 2.5,
    delay: 0.08 + (i % 4) * 0.035,
  };
});

export default function ProjectApplication({
  open,
  origin,
  onClose,
  reducedMotion = false,
}: ProjectApplicationProps) {
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [step, setStep] = useState<StepIndex>(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [liveTime, setLiveTime] = useState('9:41');

  // Structured application state
  const [businesses, setBusinesses] = useState<string[]>([]);
  const [services, setServices] = useState<string[]>([]);
  const [investmentRange, setInvestmentRange] = useState('');
  const [startTimeline, setStartTimeline] = useState('');
  const upcomingDays = useMemo(() => buildUpcomingDays(6), []);
  const [selectedDayKey, setSelectedDayKey] = useState<string>(() => upcomingDays[0]?.key ?? '');
  const [selectedSlot, setSelectedSlot] = useState<string>(CALL_TIME_SLOTS[1]);

  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [description, setDescription] = useState('');

  // Status & interactions
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedPayload, setSubmittedPayload] = useState<ProjectApplicationPayload | null>(null);
  const [deliveryStatus, setDeliveryStatus] = useState<ApplicationDeliveryStatus | null>(null);
  const [copied, setCopied] = useState(false);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [deviceTilt, setDeviceTilt] = useState({ rx: 0, ry: 0 });
  const [passTilt, setPassTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30 });

  const submittingRef = useRef(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia('(min-width: 768px)');
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Keep phone status bar clock real & live
  useEffect(() => {
    if (!open) return;
    const fmt = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false })
      );
    };
    fmt();
    const id = window.setInterval(fmt, 30000);
    return () => window.clearInterval(id);
  }, [open]);

  // Lock body scroll while device app is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Detect mobile keyboard so floating liquid-glass dock never blocks inputs
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const vv = window.visualViewport;
    if (!vv) return;
    const handleViewport = () => {
      setKeyboardOpen(window.innerHeight - vv.height > 140);
    };
    handleViewport();
    vv.addEventListener('resize', handleViewport);
    return () => vv.removeEventListener('resize', handleViewport);
  }, [open]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step]);

  const originX = origin?.x ?? (typeof window !== 'undefined' ? window.innerWidth - 110 : 1000);
  const originY = origin?.y ?? 34;

  const toggleMulti = (value: string, list: string[], setter: (next: string[]) => void) => {
    setError('');
    if (list.includes(value)) {
      setter(list.filter((item) => item !== value));
    } else {
      setter([...list, value]);
    }
  };

  const selectedDay = useMemo(
    () => upcomingDays.find((d) => d.key === selectedDayKey) ?? upcomingDays[0],
    [upcomingDays, selectedDayKey]
  );

  const canAdvance = useMemo(() => {
    if (step === 0) return businesses.length > 0;
    if (step === 1) return services.length > 0;
    if (step === 2) return investmentRange.length > 0;
    if (step === 3) return startTimeline.length > 0 && Boolean(selectedDay) && Boolean(selectedSlot);
    if (step === 4) {
      const digits = whatsapp.replace(/\D/g, '');
      return (
        fullName.trim().length > 0 &&
        companyName.trim().length > 0 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
        digits.length >= 7
      );
    }
    return false;
  }, [
    step,
    businesses,
    services,
    investmentRange,
    startTimeline,
    selectedDay,
    selectedSlot,
    fullName,
    companyName,
    email,
    whatsapp,
  ]);

  const validateCurrentStep = useCallback((): boolean => {
    if (step === 0 && businesses.length === 0) {
      setError('Pick at least one business category.');
      return false;
    }
    if (step === 1 && services.length === 0) {
      setError('Select at least one service you need.');
      return false;
    }
    if (step === 2 && !investmentRange) {
      setError('Choose an investment range.');
      return false;
    }
    if (step === 3 && !startTimeline) {
      setError('Select when you want to kick off.');
      return false;
    }
    if (step === 4) {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return false;
      }
      if (!companyName.trim()) {
        setError('Please enter your brand or company name.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return false;
      }
      if (whatsapp.replace(/\D/g, '').length < 7) {
        setError('Please enter a valid WhatsApp number.');
        return false;
      }
    }
    setError('');
    return true;
  }, [step, businesses, services, investmentRange, startTimeline, fullName, companyName, email, whatsapp]);

  const handleBack = useCallback(() => {
    if (isSubmitting) return;
    setError('');
    setDirection(-1);
    setStep((prev) => (prev > 0 ? ((prev - 1) as StepIndex) : 0));
  }, [isSubmitting]);

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current || isSubmitting) return;
    if (!validateCurrentStep()) return;

    submittingRef.current = true;
    setIsSubmitting(true);
    setError('');

    const payload: ProjectApplicationPayload = {
      id: `RB-${Date.now().toString(36).toUpperCase().slice(-6)}`,
      submittedAt: new Date().toISOString(),
      source: 'rare-build-interactive-application',
      businesses,
      services,
      investmentRange,
      startTimeline,
      preferredCall: selectedDay
        ? { dateLabel: selectedDay.label, timeSlot: selectedSlot }
        : undefined,
      contact: {
        fullName: fullName.trim(),
        companyName: companyName.trim(),
        email: email.trim(),
        whatsapp: whatsapp.trim(),
      },
      description: description.trim(),
    };

    const result = await submitProjectApplication(payload);
    submittingRef.current = false;
    setIsSubmitting(false);

    if (!result.ok) {
      setError(result.error || 'Could not book right now. Please try again.');
      return;
    }

    setSubmittedPayload(payload);
    setDeliveryStatus(result.deliveryStatus ?? 'local_preview');
    setDirection(1);
    setStep(5);
  }, [
    isSubmitting,
    validateCurrentStep,
    businesses,
    services,
    investmentRange,
    startTimeline,
    selectedDay,
    selectedSlot,
    fullName,
    companyName,
    email,
    whatsapp,
    description,
  ]);

  const handleContinue = useCallback(() => {
    if (isSubmitting) return;
    if (step === 4) {
      void handleSubmit();
      return;
    }
    if (!validateCurrentStep()) return;
    setDirection(1);
    setStep((prev) => (prev < 4 ? ((prev + 1) as StepIndex) : prev));
  }, [step, isSubmitting, validateCurrentStep, handleSubmit]);

  const handleReturnToSite = useCallback(() => {
    onClose();
    if (step === 5) {
      window.setTimeout(() => {
        setStep(0);
        setBusinesses([]);
        setServices([]);
        setInvestmentRange('');
        setStartTimeline('');
        setFullName('');
        setCompanyName('');
        setEmail('');
        setWhatsapp('');
        setDescription('');
        setSubmittedPayload(null);
        setDeliveryStatus(null);
        setCopied(false);
        setError('');
      }, 360);
    }
  }, [onClose, step]);

  const handleCopySummary = useCallback(async () => {
    if (!submittedPayload) return;
    try {
      await navigator.clipboard.writeText(formatApplicationSummary(submittedPayload));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors cleanly
    }
  }, [submittedPayload]);

  // Subtle cursor-driven titanium phone tilt on desktop (flat during form typing)
  const handleBackdropPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDesktop || reducedMotion || e.pointerType !== 'mouse' || step === 4) {
      if (deviceTilt.rx !== 0 || deviceTilt.ry !== 0) setDeviceTilt({ rx: 0, ry: 0 });
      return;
    }
    const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    const ny = (e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    setDeviceTilt({ rx: -ny * 3.2, ry: nx * 4.2 });
  };

  const handlePassPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const y = (e.clientY - rect.top) / Math.max(rect.height, 1);
    setPassTilt({
      rx: (0.5 - y) * 10,
      ry: (x - 0.5) * 12,
      gx: x * 100,
      gy: y * 100,
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleReturnToSite();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'BUTTON') return;
      if (e.key === 'Enter' && step < 5) {
        e.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, step, handleContinue, handleReturnToSite]);

  if (!mounted) return null;

  const progressFraction = step >= 5 ? 1 : (step + 1) / TOTAL_INPUT_STEPS;
  const currentMeta = step === 5 ? null : STEP_META[step];

  const islandStatus = isSubmitting
    ? 'BOOKING CALL...'
    : step === 5
      ? 'APPOINTMENT BOOKED'
      : step === 0 && businesses.length > 0
        ? `${businesses.length} SELECTED`
        : step === 1 && services.length > 0
          ? `${services.length} IN SCOPE`
          : step === 3 && selectedDay
            ? `${selectedDay.dayNum} ${selectedDay.month.toUpperCase()} · ${selectedSlot}`
            : currentMeta?.island ?? 'RARE® OS';

  const emailHref = submittedPayload
    ? `mailto:${STUDIO_INFO.email}?subject=${encodeURIComponent(
        `Project Brief — ${submittedPayload.contact.companyName} (${submittedPayload.id})`
      )}&body=${encodeURIComponent(formatApplicationSummary(submittedPayload))}`
    : '#';

  const ambientPos = [
    { x: '30%', y: '18%' },
    { x: '72%', y: '24%' },
    { x: '28%', y: '72%' },
    { x: '70%', y: '68%' },
    { x: '50%', y: '22%' },
    { x: '50%', y: '38%' },
  ][step];

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="rb-project-app"
          role="dialog"
          aria-modal="true"
          aria-label="Rare Build project application"
          onPointerMove={handleBackdropPointerMove}
          onPointerLeave={() => setDeviceTilt({ rx: 0, ry: 0 })}
          initial={
            reducedMotion
              ? { opacity: 0 }
              : {
                  opacity: 0.9,
                  clipPath: `circle(20px at ${originX}px ${originY}px)`,
                }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  clipPath: `circle(160% at ${originX}px ${originY}px)`,
                }
          }
          exit={
            reducedMotion
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  clipPath: `circle(20px at ${originX}px ${originY}px)`,
                }
          }
          transition={{ duration: reducedMotion ? 0.2 : 0.54, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9998,
            width: '100vw',
            height: '100dvh',
            background: '#030305',
            color: '#f5f5f2',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            perspective: isDesktop ? 1400 : undefined,
          }}
        >
          {/* Ambient monochrome liquid-glass studio backdrop & starfield */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: `radial-gradient(circle 620px at ${ambientPos.x} ${ambientPos.y}, rgba(232,238,252,0.12) 0%, rgba(160,168,186,0.04) 42%, transparent 74%), radial-gradient(circle 520px at 78% 82%, rgba(210,192,168,0.075) 0%, transparent 70%), #030305`,
              transition: 'background 900ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          />

          {/* Subtle matching celestial stars behind the liquid-glass device */}
          {isDesktop && (
            <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
              {BACKDROP_STARS.map((st, idx) => (
                <span
                  key={idx}
                  style={{
                    position: 'absolute',
                    left: st.left,
                    top: st.top,
                    width: st.size,
                    height: st.size,
                    borderRadius: 999,
                    background: '#f6f8ff',
                    opacity: st.opacity,
                    boxShadow: st.size > 2.2 ? '0 0 8px rgba(240,245,255,0.65)' : 'none',
                  }}
                />
              ))}
            </div>
          )}

          {/* Desktop subtle flanking studio editorial rails */}
          {isDesktop && (
            <>
              <div
                style={{
                  position: 'fixed',
                  left: 'clamp(28px, 4vw, 64px)',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 16,
                  pointerEvents: 'none',
                  maxWidth: 220,
                  zIndex: 5,
                }}
              >
                <span className="rb-mono" style={{ fontSize: 10, letterSpacing: '0.2em', color: 'rgba(244,244,242,0.48)' }}>
                  RARE® OS / CONCIERGE
                </span>
                <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'rgba(244,244,242,0.68)', letterSpacing: '-0.01em' }}>
                  Configure your brief and reserve a private studio call in under 60 seconds.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginTop: 6 }}>
                  {STEP_META.map((s, idx) => (
                    <div
                      key={s.number}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        opacity: step === 5 || idx < step ? 0.92 : idx === step ? 1 : 0.34,
                        transition: 'opacity 260ms ease',
                      }}
                    >
                      <span
                        style={{
                          width: idx === step && step < 5 ? 16 : 6,
                          height: 6,
                          borderRadius: 999,
                          background: step === 5 || idx <= step ? '#f5f5f2' : 'rgba(255,255,255,0.32)',
                          transition: 'all 300ms cubic-bezier(0.16, 1, 0.3, 1)',
                        }}
                      />
                      <span className="rb-mono" style={{ fontSize: 9.5, letterSpacing: '0.14em' }}>
                        {s.number} · {s.island}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleReturnToSite}
                aria-label="Close project application"
                style={{
                  position: 'fixed',
                  top: 28,
                  right: 32,
                  zIndex: 40,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 16px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.18)',
                  background: 'rgba(18,19,24,0.52)',
                  backdropFilter: 'blur(22px)',
                  WebkitBackdropFilter: 'blur(22px)',
                  color: '#f5f5f2',
                  fontSize: 11,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                }}
                className="rb-mono"
              >
                <span>Exit</span>
                <X size={13} />
              </button>
            </>
          )}

          {/* TITANIUM & LIQUID-GLASS PHONE DEVICE (desktop) / EDGE-TO-EDGE APP (mobile) */}
          <motion.div
            initial={
              reducedMotion
                ? { opacity: 0 }
                : isDesktop
                  ? { opacity: 0, y: 42, scale: 0.92 }
                  : { opacity: 0, y: 18 }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
              rotateX: isDesktop ? deviceTilt.rx : 0,
              rotateY: isDesktop ? deviceTilt.ry : 0,
            }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : isDesktop
                  ? { opacity: 0, y: 34, scale: 0.94 }
                  : { opacity: 0, y: 18 }
            }
            transition={{
              opacity: { duration: 0.36, ease: [0.16, 1, 0.3, 1] },
              y: { duration: 0.56, ease: [0.16, 1, 0.3, 1] },
              scale: { duration: 0.56, ease: [0.16, 1, 0.3, 1] },
              rotateX: { type: 'spring', stiffness: 180, damping: 24 },
              rotateY: { type: 'spring', stiffness: 180, damping: 24 },
            }}
            style={
              isDesktop
                ? {
                    position: 'relative',
                    zIndex: 12,
                    width: 'min(420px, 90vw)',
                    height: 'min(820px, 90svh)',
                    padding: 10,
                    borderRadius: 52,
                    background:
                      'linear-gradient(155deg, rgba(226,230,238,0.44) 0%, rgba(76,80,88,0.34) 28%, rgba(22,24,28,0.72) 55%, rgba(164,170,182,0.36) 84%, rgba(244,244,242,0.5) 100%)',
                    boxShadow:
                      '0 48px 120px rgba(0,0,0,0.88), 0 0 80px rgba(220,228,248,0.08), inset 0 1px 1px rgba(255,255,255,0.46), inset 0 -1px 1px rgba(255,255,255,0.14)',
                    transformStyle: 'preserve-3d',
                  }
                : {
                    position: 'relative',
                    zIndex: 12,
                    width: '100vw',
                    height: '100dvh',
                  }
            }
          >
            {/* Precision side titanium hardware buttons on desktop */}
            {isDesktop && (
              <>
                <span aria-hidden="true" style={{ position: 'absolute', left: -3, top: 148, width: 3, height: 32, borderRadius: '3px 0 0 3px', background: 'linear-gradient(180deg, #a8aeb8, #3d4047)' }} />
                <span aria-hidden="true" style={{ position: 'absolute', left: -3, top: 198, width: 3, height: 54, borderRadius: '3px 0 0 3px', background: 'linear-gradient(180deg, #a8aeb8, #3d4047)' }} />
                <span aria-hidden="true" style={{ position: 'absolute', left: -3, top: 264, width: 3, height: 54, borderRadius: '3px 0 0 3px', background: 'linear-gradient(180deg, #a8aeb8, #3d4047)' }} />
                <span aria-hidden="true" style={{ position: 'absolute', right: -3, top: 214, width: 3, height: 74, borderRadius: '0 3px 3px 0', background: 'linear-gradient(180deg, #b8bec8, #42464e)' }} />
              </>
            )}

            {/* Inner Liquid-Glass Screen Surface */}
            <div
              style={{
                position: 'relative',
                width: '100%',
                height: '100%',
                borderRadius: isDesktop ? 42 : 0,
                overflow: 'hidden',
                background:
                  'linear-gradient(168deg, rgba(22,24,30,0.84) 0%, rgba(7,8,11,0.92) 48%, rgba(12,13,17,0.88) 100%)',
                backdropFilter: 'blur(34px) saturate(165%)',
                WebkitBackdropFilter: 'blur(34px) saturate(165%)',
                boxShadow: isDesktop
                  ? 'inset 0 0 0 1px rgba(255,255,255,0.14), inset 0 24px 60px rgba(255,255,255,0.03)'
                  : 'none',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Soft internal liquid-glass specular sheen */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  background: `radial-gradient(ellipse 90% 42% at ${ambientPos.x} 6%, rgba(255,255,255,0.09) 0%, transparent 66%), radial-gradient(ellipse 70% 34% at 84% 96%, rgba(214,196,172,0.06) 0%, transparent 72%)`,
                  transition: 'background 700ms ease',
                }}
              />

              {/* Device Status Bar + Morphing Dynamic Island */}
              <header
                style={{
                  position: 'relative',
                  zIndex: 20,
                  flexShrink: 0,
                  padding: isDesktop
                    ? '12px 22px 10px'
                    : 'calc(env(safe-area-inset-top, 0px) + 12px) 18px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                }}
              >
                <span className="rb-mono" style={{ fontSize: 11, fontWeight: 600, color: 'rgba(245,245,242,0.82)', minWidth: 42 }}>
                  {liveTime}
                </span>

                {/* Live Morphing Dynamic Island */}
                <motion.div
                  layout
                  transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                  style={{
                    height: 30,
                    padding: '0 14px',
                    borderRadius: 999,
                    background: '#010102',
                    border:
                      step === 5
                        ? '1px solid rgba(255,255,255,0.34)'
                        : '1px solid rgba(255,255,255,0.12)',
                    boxShadow:
                      step === 5
                        ? '0 0 22px rgba(244,244,242,0.18), inset 0 1px 0 rgba(255,255,255,0.22)'
                        : 'inset 0 1px 0 rgba(255,255,255,0.1)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    maxWidth: '64%',
                  }}
                >
                  <motion.span
                    animate={
                      isSubmitting
                        ? { scale: [1, 1.4, 1], opacity: [0.5, 1, 0.5] }
                        : { scale: 1, opacity: 1 }
                    }
                    transition={isSubmitting ? { repeat: Infinity, duration: 1 } : { duration: 0.25 }}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 999,
                      flexShrink: 0,
                      background:
                        step === 5
                          ? '#d9f6e5'
                          : canAdvance
                            ? '#f5f5f2'
                            : 'rgba(255,255,255,0.38)',
                      boxShadow: step === 5 ? '0 0 10px rgba(217,246,229,0.8)' : 'none',
                    }}
                  />
                  <span
                    className="rb-mono"
                    style={{
                      fontSize: 9,
                      letterSpacing: '0.14em',
                      color: '#f5f5f2',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {islandStatus}
                  </span>
                </motion.div>

                <button
                  type="button"
                  onClick={handleReturnToSite}
                  aria-label="Close application"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    border: '1px solid rgba(255,255,255,0.16)',
                    background: 'rgba(255,255,255,0.06)',
                    color: '#f5f5f2',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  <X size={13} />
                </button>
              </header>

              {/* Scrollable Interactive Mobile App Body */}
              <div
                ref={scrollContainerRef}
                className="rb-stories-rail"
                style={{
                  position: 'relative',
                  zIndex: 10,
                  flex: 1,
                  minHeight: 0,
                  overflowY: 'auto',
                  overflowX: 'hidden',
                  padding:
                    step === 5
                      ? '16px 20px 30px'
                      : `14px 20px ${keyboardOpen ? '24px' : '110px'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: step === 5 ? 'center' : 'flex-start',
                }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  {step < 5 && currentMeta && (
                    <motion.div
                      key={`app-step-${step}`}
                      initial={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction * 28, filter: 'blur(4px)' }
                      }
                      animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                      exit={
                        reducedMotion
                          ? { opacity: 0 }
                          : { opacity: 0, x: direction * -24, filter: 'blur(4px)' }
                      }
                      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    >
                      {/* Step Header */}
                      <div style={{ marginBottom: 20 }}>
                        <div
                          className="rb-mono"
                          style={{
                            fontSize: 9.5,
                            letterSpacing: '0.18em',
                            color: 'rgba(245,245,242,0.5)',
                            marginBottom: 8,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span>RARE® / {currentMeta.number}</span>
                          <span aria-hidden="true" style={{ width: 14, height: 1, background: 'rgba(255,255,255,0.22)' }} />
                          <span>{currentMeta.island}</span>
                        </div>

                        <h2
                          style={{
                            margin: 0,
                            fontSize: 'clamp(1.7rem, 6vw, 2.05rem)',
                            fontWeight: 600,
                            letterSpacing: '-0.045em',
                            lineHeight: 0.98,
                            color: '#f5f5f2',
                          }}
                        >
                          {currentMeta.heading}{' '}
                          <span className="rb-serif" style={{ color: '#e6eaf2' }}>
                            {currentMeta.accent}
                          </span>
                        </h2>

                        <p
                          style={{
                            margin: '8px 0 0',
                            fontSize: 12.5,
                            color: 'rgba(245,245,242,0.54)',
                            lineHeight: 1.45,
                          }}
                        >
                          {currentMeta.helper}
                        </p>
                      </div>

                      {/* Step 01 — Business */}
                      {step === 0 && (
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
                          {BUSINESS_OPTIONS.map((opt) => (
                            <LiquidGlassChip
                              key={opt}
                              label={opt}
                              selected={businesses.includes(opt)}
                              onClick={() => toggleMulti(opt, businesses, setBusinesses)}
                            />
                          ))}
                        </div>
                      )}

                      {/* Step 02 — Services */}
                      {step === 1 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {SERVICE_OPTIONS.map((opt) => (
                            <LiquidGlassRow
                              key={opt}
                              label={opt}
                              selected={services.includes(opt)}
                              multi
                              onClick={() => toggleMulti(opt, services, setServices)}
                            />
                          ))}
                        </div>
                      )}

                      {/* Step 03 — Investment */}
                      {step === 2 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {INVESTMENT_OPTIONS.map((opt) => (
                            <LiquidGlassRow
                              key={opt}
                              label={opt}
                              selected={investmentRange === opt}
                              onClick={() => {
                                setError('');
                                setInvestmentRange(opt);
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Step 04 — Kickoff Rhythm + Interactive Appointment Slot Picker */}
                      {step === 3 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {TIMELINE_OPTIONS.map((opt) => {
                              const active = startTimeline === opt;
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => {
                                    setError('');
                                    setStartTimeline(opt);
                                  }}
                                  aria-pressed={active}
                                  className="active:scale-[0.96]"
                                  style={{
                                    padding: '10px 14px',
                                    borderRadius: 999,
                                    border: active
                                      ? '1px solid rgba(255,255,255,0.92)'
                                      : '1px solid rgba(255,255,255,0.14)',
                                    background: active
                                      ? 'linear-gradient(145deg, rgba(255,255,255,0.22), rgba(255,255,255,0.09))'
                                      : 'rgba(255,255,255,0.04)',
                                    color: active ? '#fff' : 'rgba(245,245,242,0.78)',
                                    fontSize: 12.5,
                                    fontWeight: active ? 600 : 500,
                                    cursor: 'pointer',
                                    boxShadow: active ? 'inset 0 1px 0 rgba(255,255,255,0.34)' : 'none',
                                    transition: 'all 180ms ease',
                                  }}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>

                          {/* Preferred Discovery Call Date & Time */}
                          <div
                            style={{
                              padding: '14px',
                              borderRadius: 22,
                              border: '1px solid rgba(255,255,255,0.12)',
                              background: 'linear-gradient(155deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))',
                              backdropFilter: 'blur(20px)',
                              WebkitBackdropFilter: 'blur(20px)',
                            }}
                          >
                            <div
                              className="rb-mono"
                              style={{
                                fontSize: 9.5,
                                letterSpacing: '0.16em',
                                color: 'rgba(245,245,242,0.62)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                marginBottom: 11,
                              }}
                            >
                              <Calendar size={11} />
                              <span>PREFERRED CALL DATE</span>
                            </div>

                            <div
                              className="rb-stories-rail"
                              style={{ display: 'flex', gap: 7, overflowX: 'auto', paddingBottom: 2 }}
                            >
                              {upcomingDays.map((day) => {
                                const active = selectedDayKey === day.key;
                                return (
                                  <button
                                    key={day.key}
                                    type="button"
                                    onClick={() => setSelectedDayKey(day.key)}
                                    aria-pressed={active}
                                    className="active:scale-[0.95]"
                                    style={{
                                      flexShrink: 0,
                                      width: 56,
                                      padding: '10px 4px',
                                      borderRadius: 16,
                                      border: active
                                        ? '1px solid rgba(255,255,255,0.92)'
                                        : '1px solid rgba(255,255,255,0.12)',
                                      background: active
                                        ? '#f5f5f2'
                                        : 'rgba(255,255,255,0.04)',
                                      color: active ? '#050507' : '#f5f5f2',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      alignItems: 'center',
                                      gap: 2,
                                      cursor: 'pointer',
                                      transition: 'all 180ms ease',
                                    }}
                                  >
                                    <span className="rb-mono" style={{ fontSize: 8.5, opacity: active ? 0.65 : 0.55, textTransform: 'uppercase' }}>
                                      {day.weekday}
                                    </span>
                                    <span style={{ fontSize: 16, fontWeight: 700, letterSpacing: '-0.03em' }}>
                                      {day.dayNum}
                                    </span>
                                    <span className="rb-mono" style={{ fontSize: 8, opacity: active ? 0.65 : 0.45 }}>
                                      {day.month}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>

                            <div
                              className="rb-mono"
                              style={{
                                fontSize: 9.5,
                                letterSpacing: '0.16em',
                                color: 'rgba(245,245,242,0.62)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                margin: '14px 0 9px',
                              }}
                            >
                              <Clock size={11} />
                              <span>TIME WINDOW (IST)</span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
                              {CALL_TIME_SLOTS.map((slot) => {
                                const active = selectedSlot === slot;
                                return (
                                  <button
                                    key={slot}
                                    type="button"
                                    onClick={() => setSelectedSlot(slot)}
                                    aria-pressed={active}
                                    className="active:scale-[0.96]"
                                    style={{
                                      padding: '10px 8px',
                                      borderRadius: 12,
                                      border: active
                                        ? '1px solid rgba(255,255,255,0.9)'
                                        : '1px solid rgba(255,255,255,0.12)',
                                      background: active
                                        ? 'rgba(255,255,255,0.18)'
                                        : 'rgba(255,255,255,0.035)',
                                      color: active ? '#fff' : 'rgba(245,245,242,0.74)',
                                      fontSize: 12,
                                      fontWeight: active ? 600 : 500,
                                      cursor: 'pointer',
                                      transition: 'all 180ms ease',
                                    }}
                                  >
                                    {slot}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Step 05 — Contact Details */}
                      {step === 4 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
                          <div
                            style={{
                              padding: '10px 13px',
                              borderRadius: 14,
                              border: '1px solid rgba(255,255,255,0.12)',
                              background: 'rgba(255,255,255,0.04)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <span className="rb-mono" style={{ fontSize: 9.5, letterSpacing: '0.1em', color: 'rgba(245,245,242,0.72)' }}>
                              {selectedDay ? `${selectedDay.label} · ${selectedSlot}` : startTimeline}
                            </span>
                            <span className="rb-mono" style={{ fontSize: 9.5, color: '#e6eaf2' }}>
                              {investmentRange}
                            </span>
                          </div>

                          <LiquidGlassField
                            label="Full name *"
                            type="text"
                            autoComplete="name"
                            placeholder="Your full name"
                            value={fullName}
                            onChange={(v) => {
                              setFullName(v);
                              if (error) setError('');
                            }}
                          />
                          <LiquidGlassField
                            label="Brand / company *"
                            type="text"
                            autoComplete="organization"
                            placeholder="Brand or company"
                            value={companyName}
                            onChange={(v) => {
                              setCompanyName(v);
                              if (error) setError('');
                            }}
                          />
                          <LiquidGlassField
                            label="Email address *"
                            type="email"
                            inputMode="email"
                            autoComplete="email"
                            placeholder="you@company.com"
                            value={email}
                            onChange={(v) => {
                              setEmail(v);
                              if (error) setError('');
                            }}
                          />
                          <LiquidGlassField
                            label="WhatsApp number *"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="+91 98765 43210"
                            value={whatsapp}
                            onChange={(v) => {
                              setWhatsapp(v);
                              if (error) setError('');
                            }}
                          />

                          <label
                            style={{
                              display: 'block',
                              borderRadius: 16,
                              border: '1px solid rgba(255,255,255,0.12)',
                              background: 'rgba(255,255,255,0.035)',
                              padding: '11px 14px',
                            }}
                          >
                            <span
                              className="rb-mono"
                              style={{
                                display: 'block',
                                fontSize: 9,
                                letterSpacing: '0.14em',
                                textTransform: 'uppercase',
                                color: 'rgba(245,245,242,0.48)',
                                marginBottom: 5,
                              }}
                            >
                              Vision note (optional)
                            </span>
                            <textarea
                              rows={2}
                              placeholder="Goals, links, or ideas."
                              value={description}
                              onChange={(e) => setDescription(e.target.value)}
                              style={{
                                width: '100%',
                                border: 'none',
                                background: 'transparent',
                                color: '#f5f5f2',
                                fontSize: 16,
                                lineHeight: 1.45,
                                resize: 'none',
                                outline: 'none',
                                padding: 0,
                              }}
                            />
                          </label>

                          {keyboardOpen && (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={handleContinue}
                              style={{
                                marginTop: 4,
                                width: '100%',
                                padding: '14px 20px',
                                borderRadius: 999,
                                border: '1px solid #f5f5f2',
                                background: '#f5f5f2',
                                color: '#050507',
                                fontSize: 13.5,
                                fontWeight: 600,
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: 8,
                              }}
                            >
                              {isSubmitting ? <Loader2 size={15} className="animate-spin" /> : 'Confirm & book call'}
                            </button>
                          )}
                        </div>
                      )}

                      {error && (
                        <motion.div
                          role="alert"
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          style={{
                            marginTop: 14,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            padding: '10px 12px',
                            borderRadius: 12,
                            border: '1px solid rgba(243,157,183,0.4)',
                            background: 'rgba(243,157,183,0.09)',
                            color: '#f7c6d5',
                            fontSize: 12,
                          }}
                        >
                          <AlertCircle size={14} style={{ flexShrink: 0 }} />
                          <span>{error}</span>
                        </motion.div>
                      )}
                    </motion.div>
                  )}

                  {/* Step 06 — Interactive Chrome & Liquid-Glass Appointment Booked Pass */}
                  {step === 5 && submittedPayload && (
                    <motion.div
                      key="app-booked"
                      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 18 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        textAlign: 'center',
                        gap: 18,
                      }}
                    >
                      {/* Orbital Chrome Seal + Platinum Stardust Burst */}
                      <div
                        style={{
                          position: 'relative',
                          width: 96,
                          height: 96,
                          display: 'grid',
                          placeItems: 'center',
                        }}
                      >
                        {!reducedMotion &&
                          SPARK_RAYS.map((ray, i) => (
                            <motion.span
                              key={i}
                              aria-hidden="true"
                              initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                              animate={{ x: ray.x, y: ray.y, scale: [0, 1.3, 0], opacity: [0, 1, 0] }}
                              transition={{ delay: ray.delay, duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
                              style={{
                                position: 'absolute',
                                width: ray.size,
                                height: ray.size,
                                borderRadius: 999,
                                background: i % 3 === 0 ? '#f4e3c6' : '#ffffff',
                                boxShadow: '0 0 8px rgba(255,255,255,0.85)',
                              }}
                            />
                          ))}

                        <motion.span
                          aria-hidden="true"
                          initial={{ scale: 0.35, opacity: 0 }}
                          animate={{ scale: 1, opacity: 0.55 }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                          style={{
                            position: 'absolute',
                            inset: 0,
                            borderRadius: 999,
                            border: '1px solid rgba(255,255,255,0.28)',
                          }}
                        />

                        <motion.span
                          aria-hidden="true"
                          initial={{ scale: 0.5, rotate: -140, opacity: 0 }}
                          animate={{ scale: 1, rotate: 0, opacity: 1 }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                          style={{
                            position: 'absolute',
                            inset: 11,
                            borderRadius: 999,
                            padding: 1.5,
                            background:
                              'conic-gradient(from 40deg, #1b1d22, #aeb6c4, #ffffff, #3b3f48, #e6d4b8, #1b1d22)',
                            boxShadow: '0 0 36px rgba(236,242,255,0.24)',
                          }}
                        >
                          <span
                            style={{
                              display: 'block',
                              width: '100%',
                              height: '100%',
                              borderRadius: 999,
                              background: 'radial-gradient(circle at 30% 22%, #20222a, #060609 78%)',
                            }}
                          />
                        </motion.span>

                        <motion.div
                          initial={{ scale: 0.4, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={{ delay: 0.22, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                          style={{ position: 'relative', color: '#f5f5f2' }}
                        >
                          <Check size={28} strokeWidth={1.85} />
                        </motion.div>
                      </div>

                      <div>
                        <div className="rb-mono" style={{ fontSize: 9.5, letterSpacing: '0.2em', color: '#d9f6e5', marginBottom: 8 }}>
                          APPOINTMENT BOOKED
                        </div>
                        <h2
                          style={{
                            margin: 0,
                            fontSize: '1.95rem',
                            fontWeight: 600,
                            letterSpacing: '-0.045em',
                            lineHeight: 0.98,
                          }}
                        >
                          See you <span className="rb-serif">soon.</span>
                        </h2>
                      </div>

                      {/* Interactive 3D Liquid-Glass Studio Boarding Pass */}
                      <motion.div
                        onPointerMove={handlePassPointerMove}
                        onPointerLeave={() => setPassTilt({ rx: 0, ry: 0, gx: 50, gy: 30 })}
                        animate={{ rotateX: passTilt.rx, rotateY: passTilt.ry }}
                        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                        style={{
                          position: 'relative',
                          width: '100%',
                          borderRadius: 24,
                          border: '1px solid rgba(255,255,255,0.2)',
                          background: `radial-gradient(circle 220px at ${passTilt.gx}% ${passTilt.gy}%, rgba(255,255,255,0.16), transparent 65%), linear-gradient(155deg, rgba(255,255,255,0.09) 0%, rgba(255,255,255,0.025) 100%)`,
                          backdropFilter: 'blur(26px)',
                          WebkitBackdropFilter: 'blur(26px)',
                          padding: '18px 18px 16px',
                          textAlign: 'left',
                          boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.34), 0 24px 60px rgba(0,0,0,0.55)',
                          transformStyle: 'preserve-3d',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '-0.05em' }}>
                            RARE<sup className="rb-mono" style={{ fontSize: 7, fontWeight: 500 }}>®</sup>
                          </span>
                          <span className="rb-mono" style={{ fontSize: 9.5, letterSpacing: '0.16em', color: 'rgba(245,245,242,0.72)' }}>
                            {submittedPayload.id}
                          </span>
                        </div>

                        <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.025em', color: '#fff' }}>
                          {submittedPayload.contact.companyName}
                        </div>
                        <div style={{ fontSize: 12, color: 'rgba(245,245,242,0.62)', marginTop: 2 }}>
                          {submittedPayload.contact.fullName} · {submittedPayload.businesses.slice(0, 2).join(', ')}
                        </div>

                        <div
                          style={{
                            margin: '14px 0',
                            borderTop: '1px dashed rgba(255,255,255,0.2)',
                          }}
                        />

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                          <div>
                            <div className="rb-mono" style={{ fontSize: 8.5, letterSpacing: '0.14em', color: 'rgba(245,245,242,0.48)' }}>
                              PREFERRED CALL
                            </div>
                            <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>
                              {submittedPayload.preferredCall
                                ? submittedPayload.preferredCall.dateLabel
                                : submittedPayload.startTimeline}
                            </div>
                            {submittedPayload.preferredCall && (
                              <div className="rb-mono" style={{ fontSize: 10, color: '#e6eaf2', marginTop: 2 }}>
                                {submittedPayload.preferredCall.timeSlot} IST
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="rb-mono" style={{ fontSize: 8.5, letterSpacing: '0.14em', color: 'rgba(245,245,242,0.48)' }}>
                              INVESTMENT
                            </div>
                            <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 3 }}>
                              {submittedPayload.investmentRange}
                            </div>
                            <div className="rb-mono" style={{ fontSize: 10, color: 'rgba(245,245,242,0.58)', marginTop: 2 }}>
                              {submittedPayload.services.length} in scope
                            </div>
                          </div>
                        </div>

                        <div
                          className="rb-mono"
                          style={{
                            marginTop: 12,
                            paddingTop: 10,
                            borderTop: '1px solid rgba(255,255,255,0.08)',
                            fontSize: 8.5,
                            letterSpacing: '0.12em',
                            color: deliveryStatus === 'delivered' ? '#d9f6e5' : '#f3c3d1',
                            textTransform: 'uppercase',
                          }}
                        >
                          {deliveryStatus === 'delivered'
                            ? 'Delivered to studio · Copy prepared'
                            : 'Saved on device · Send email below to deliver'}
                        </div>
                      </motion.div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, width: '100%' }}>
                        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                          <button
                            type="button"
                            onClick={handleCopySummary}
                            style={{
                              flex: 1,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                              padding: '12px 14px',
                              borderRadius: 999,
                              border: '1px solid rgba(255,255,255,0.2)',
                              background: 'rgba(255,255,255,0.06)',
                              color: '#f5f5f2',
                              fontSize: 12.5,
                              fontWeight: 500,
                              cursor: 'pointer',
                            }}
                          >
                            {copied ? <Check size={13} /> : <Copy size={13} />}
                            <span>{copied ? 'Copied' : 'Copy pass'}</span>
                          </button>
                          <a
                            href={emailHref}
                            style={{
                              flex: 1,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 6,
                              padding: '12px 14px',
                              borderRadius: 999,
                              border: '1px solid rgba(255,255,255,0.2)',
                              background: 'rgba(255,255,255,0.06)',
                              color: '#f5f5f2',
                              fontSize: 12.5,
                              fontWeight: 500,
                              textDecoration: 'none',
                            }}
                          >
                            <span>Send email</span>
                            <ArrowUpRight size={13} />
                          </a>
                        </div>

                        <button
                          type="button"
                          onClick={handleReturnToSite}
                          style={{
                            width: '100%',
                            padding: '13px 20px',
                            borderRadius: 999,
                            border: '1px solid #f5f5f2',
                            background: '#f5f5f2',
                            color: '#050507',
                            fontSize: 13,
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Return to Rare Build
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Liquid-Glass Floating App Footer Dock inside the Device */}
              {step < 5 && !keyboardOpen && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    zIndex: 25,
                    padding: isDesktop
                      ? '0 14px 12px'
                      : '0 14px calc(env(safe-area-inset-bottom, 0px) + 10px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 10,
                    pointerEvents: 'none',
                  }}
                >
                  <nav
                    aria-label="Application navigation"
                    style={{
                      pointerEvents: 'auto',
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '7px 7px 7px 10px',
                      borderRadius: 999,
                      border: '1px solid rgba(255,255,255,0.2)',
                      background:
                        'linear-gradient(155deg, rgba(255,255,255,0.12) 0%, rgba(16,18,24,0.72) 100%)',
                      backdropFilter: 'blur(30px) saturate(170%)',
                      WebkitBackdropFilter: 'blur(30px) saturate(170%)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255,255,255,0.3), 0 16px 40px rgba(0,0,0,0.62)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={handleBack}
                      disabled={step === 0 || isSubmitting}
                      aria-label="Previous step"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 999,
                        border: 'none',
                        background: step === 0 ? 'transparent' : 'rgba(255,255,255,0.08)',
                        color: step === 0 ? 'rgba(245,245,242,0.22)' : '#f5f5f2',
                        display: 'grid',
                        placeItems: 'center',
                        cursor: step === 0 ? 'default' : 'pointer',
                        flexShrink: 0,
                        transition: 'background 200ms ease, color 200ms ease',
                      }}
                    >
                      <ArrowLeft size={15} />
                    </button>

                    {/* Minimal capsule progress track */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className="rb-mono" style={{ fontSize: 9.5, letterSpacing: '0.1em', color: 'rgba(245,245,242,0.66)' }}>
                        0{step + 1}/0{TOTAL_INPUT_STEPS}
                      </span>
                      <div
                        aria-hidden="true"
                        style={{
                          width: 48,
                          height: 3,
                          borderRadius: 999,
                          background: 'rgba(255,255,255,0.16)',
                          overflow: 'hidden',
                        }}
                      >
                        <motion.div
                          animate={{ scaleX: progressFraction }}
                          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                          style={{
                            width: '100%',
                            height: '100%',
                            transformOrigin: 'left center',
                            background: 'linear-gradient(90deg, #cfd4dc, #ffffff)',
                          }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleContinue}
                      disabled={isSubmitting}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '10px 18px',
                        borderRadius: 999,
                        border: canAdvance
                          ? '1px solid #f5f5f2'
                          : '1px solid rgba(255,255,255,0.18)',
                        background: canAdvance ? '#f5f5f2' : 'rgba(255,255,255,0.08)',
                        color: canAdvance ? '#050507' : 'rgba(245,245,242,0.64)',
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: isSubmitting ? 'wait' : 'pointer',
                        whiteSpace: 'nowrap',
                        transition: 'all 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={13} className="animate-spin" />
                          <span>Booking</span>
                        </>
                      ) : step === 4 ? (
                        <>
                          <span>Book call</span>
                          <ArrowRight size={13} />
                        </>
                      ) : (
                        <>
                          <span>Next</span>
                          <ArrowRight size={13} />
                        </>
                      )}
                    </button>
                  </nav>

                  {/* iOS-inspired titanium glass home indicator bar */}
                  <span
                    aria-hidden="true"
                    style={{
                      width: 118,
                      height: 4,
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.28)',
                    }}
                  />
                </div>
              )}

              {/* Home indicator on booked pass screen */}
              {step === 5 && (
                <div
                  aria-hidden="true"
                  style={{
                    paddingBottom: isDesktop ? 10 : 'calc(env(safe-area-inset-bottom, 0px) + 8px)',
                    display: 'flex',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <span
                    style={{
                      width: 118,
                      height: 4,
                      borderRadius: 999,
                      background: 'rgba(255,255,255,0.24)',
                    }}
                  />
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

function LiquidGlassChip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="active:scale-[0.96]"
      style={{
        minHeight: 72,
        padding: '13px 13px',
        borderRadius: 18,
        textAlign: 'left',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 10,
        border: selected
          ? '1px solid rgba(255,255,255,0.9)'
          : '1px solid rgba(255,255,255,0.12)',
        background: selected
          ? 'linear-gradient(145deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 100%)'
          : 'linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
        boxShadow: selected
          ? 'inset 0 1px 0 rgba(255,255,255,0.36), 0 10px 26px rgba(0,0,0,0.36)'
          : 'inset 0 1px 0 rgba(255,255,255,0.08)',
        color: selected ? '#fff' : 'rgba(245,245,242,0.82)',
        fontSize: 12.5,
        fontWeight: selected ? 600 : 500,
        lineHeight: 1.25,
        letterSpacing: '-0.015em',
        cursor: 'pointer',
        touchAction: 'manipulation',
        transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          alignSelf: 'flex-end',
          width: 18,
          height: 18,
          borderRadius: 6,
          display: 'grid',
          placeItems: 'center',
          border: selected ? '1px solid #f5f5f2' : '1px solid rgba(255,255,255,0.22)',
          background: selected ? '#f5f5f2' : 'transparent',
          color: '#050507',
        }}
      >
        {selected && <Check size={11} strokeWidth={2.8} />}
      </span>
      <span>{label}</span>
    </button>
  );
}

function LiquidGlassRow({
  label,
  selected,
  multi = false,
  onClick,
}: {
  label: string;
  selected: boolean;
  multi?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className="active:scale-[0.98]"
      style={{
        width: '100%',
        padding: '13px 14px',
        borderRadius: 16,
        textAlign: 'left',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        border: selected
          ? '1px solid rgba(255,255,255,0.9)'
          : '1px solid rgba(255,255,255,0.12)',
        background: selected
          ? 'linear-gradient(145deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.08) 100%)'
          : 'linear-gradient(145deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.02) 100%)',
        boxShadow: selected ? 'inset 0 1px 0 rgba(255,255,255,0.34)' : 'inset 0 1px 0 rgba(255,255,255,0.06)',
        color: selected ? '#fff' : 'rgba(245,245,242,0.84)',
        fontSize: 13.5,
        fontWeight: selected ? 600 : 500,
        letterSpacing: '-0.015em',
        cursor: 'pointer',
        touchAction: 'manipulation',
        transition: 'all 180ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        style={{
          width: 20,
          height: 20,
          borderRadius: multi ? 6 : 999,
          flexShrink: 0,
          display: 'grid',
          placeItems: 'center',
          border: selected ? '1px solid #f5f5f2' : '1px solid rgba(255,255,255,0.22)',
          background: selected ? '#f5f5f2' : 'transparent',
          color: '#050507',
        }}
      >
        {selected && <Check size={12} strokeWidth={2.6} />}
      </span>
    </button>
  );
}

function LiquidGlassField({
  label,
  type,
  placeholder,
  value,
  onChange,
  autoComplete,
  inputMode,
}: {
  label: string;
  type: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
}) {
  const [focused, setFocused] = useState(false);
  return (
    <label
      style={{
        display: 'block',
        borderRadius: 16,
        border: focused
          ? '1px solid rgba(255,255,255,0.68)'
          : '1px solid rgba(255,255,255,0.12)',
        background: focused ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.035)',
        boxShadow: focused ? 'inset 0 1px 0 rgba(255,255,255,0.24)' : 'none',
        padding: '10px 14px',
        transition: 'border-color 180ms ease, background 180ms ease',
      }}
    >
      <span
        className="rb-mono"
        style={{
          display: 'block',
          fontSize: 9,
          letterSpacing: '0.14em',
          textTransform: 'uppercase',
          color: focused ? 'rgba(255,255,255,0.82)' : 'rgba(245,245,242,0.5)',
          marginBottom: 4,
        }}
      >
        {label}
      </span>
      <input
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onChange={(e) => onChange(e.target.value)}
        style={{
          width: '100%',
          border: 'none',
          background: 'transparent',
          color: '#f5f5f2',
          fontSize: 16,
          fontWeight: 500,
          letterSpacing: '-0.01em',
          outline: 'none',
          padding: 0,
        }}
      />
    </label>
  );
}
