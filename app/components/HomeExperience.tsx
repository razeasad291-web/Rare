'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Menu, X } from 'lucide-react';
import {
  RARE_STORIES,
  STUDIO_INFO,
  loadProjects,
  saveProjects,
  type Project,
} from '../data/studio';
import Opening3DScene from './Opening3DScene';
import WorldStorySection from './WorldStorySection';
import ChromeDropBridge from './ChromeDropBridge';
import InfiniteStudio3D from './InfiniteStudio3D';
import TrustIndexSection from './TrustIndexSection';
import { STUDIO_DISCIPLINES } from '../data/infiniteStudio';
import UnexpectedSculptureInterlude from './UnexpectedSculptureInterlude';
import MotionPreview from './MotionPreview';
import CaseStudyPage from './CaseStudyPage';
import StudioCmsDrawer from './StudioCmsDrawer';
import CustomCursor from './CustomCursor';
import GlobalClientEarth from './GlobalClientEarth';
import CinematicFooter from './CinematicFooter';
import RareStories from './RareStories';
import ProjectApplication, { type LaunchOrigin } from './ProjectApplication';
import SlideToStartControl from './SlideToStartControl';
import PortfolioWorldPreview from './PortfolioWorldPreview';
import PortfolioWorldPage from './PortfolioWorldPage';

const NAV_ITEMS = [
  { id: 'gallery-360', label: '360° Gallery' },
  { id: 'stories', label: 'Stories' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'global-reach', label: 'Global Reach' },
  { id: 'contact', label: 'Contact' },
];

type HeaderTone = 'light' | 'dark' | 'pink';

export default function HomeExperience() {
  const rootRef = useRef<HTMLDivElement>(null);
  const openingScrollRef = useRef(0);
  const cylinderScrollRef = useRef(0);
  const lenisRef = useRef<Lenis | null>(null);

  const [projects, setProjects] = useState<Project[]>(() => loadProjects());
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [cmsOpen, setCmsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [headerTone, setHeaderTone] = useState<HeaderTone>('dark');
  const [cinemaProject, setCinemaProject] = useState<Project | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [appOpen, setAppOpen] = useState(false);
  const [appOrigin, setAppOrigin] = useState<LaunchOrigin | null>(null);
  const [worldOpen, setWorldOpen] = useState(false);
  const [openedFromWorld, setOpenedFromWorld] = useState(false);
  const homeScrollYRef = useRef<number>(0);
  const heroSwipeRef = useRef<HTMLDivElement>(null);

  const launchProjectApp = (e?: React.MouseEvent<HTMLElement> | LaunchOrigin) => {
    setMobileMenuOpen(false);
    if (e && 'x' in e && 'y' in e) {
      setAppOrigin({ x: e.x, y: e.y });
    } else if (e && 'currentTarget' in e && e.currentTarget) {
      const rect = e.currentTarget.getBoundingClientRect();
      setAppOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    } else {
      setAppOrigin({ x: window.innerWidth - 110, y: 34 });
    }
    setAppOpen(true);
  };

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleChangeProjects = (next: Project[]) => {
    setProjects(next);
    saveProjects(next);
  };

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    const syncRouteFromLocation = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      if (path === '/portfolio-world' || hash === '#/portfolio-world') {
        setWorldOpen(true);
        setSelectedSlug(null);
      } else if (hash.startsWith('#/work/')) {
        setWorldOpen(false);
        setSelectedSlug(hash.replace('#/work/', '').trim());
      } else {
        setWorldOpen(false);
        setSelectedSlug(null);
      }
    };

    const initialPath = window.location.pathname;
    const initialHash = window.location.hash;
    if (initialPath === '/portfolio-world' || initialHash === '#/portfolio-world') {
      setWorldOpen(true);
      setSelectedSlug(null);
    } else {
      // Always open on the main home screen instead of getting trapped on a stale project hash
      if (initialHash.startsWith('#/work/')) {
        window.history.replaceState(null, '', initialPath + window.location.search);
      }
      setSelectedSlug(null);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    window.addEventListener('hashchange', syncRouteFromLocation);
    window.addEventListener('popstate', syncRouteFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncRouteFromLocation);
      window.removeEventListener('popstate', syncRouteFromLocation);
    };
  }, []);

  const enterPortfolioWorld = () => {
    homeScrollYRef.current = window.scrollY;
    setOpenedFromWorld(false);
    setSelectedSlug(null);
    setMobileMenuOpen(false);
    setWorldOpen(true);
    window.history.pushState({ view: 'portfolio-world' }, '', '/portfolio-world');
  };

  const closePortfolioWorld = () => {
    setWorldOpen(false);
    setOpenedFromWorld(false);
    setSelectedSlug(null);
    homeScrollYRef.current = 0;
    openingScrollRef.current = 0;
    window.history.pushState({ view: 'home' }, '', '/');
    window.setTimeout(() => {
      ScrollTrigger.refresh();
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
      openingScrollRef.current = 0;
    }, 60);
  };

  const openCaseStudy = (slug: string, fromWorld = false) => {
    setOpenedFromWorld(fromWorld);
    setWorldOpen(false);
    setSelectedSlug(slug);
    window.history.pushState({ view: 'case-study', fromWorld, slug }, '', `/#/work/${slug}`);
    setMobileMenuOpen(false);
  };

  const closeCaseStudy = () => {
    if (openedFromWorld) {
      setSelectedSlug(null);
      setWorldOpen(true);
      window.history.pushState({ view: 'portfolio-world' }, '', '/portfolio-world');
      return;
    }
    setSelectedSlug(null);
    if (window.location.hash.startsWith('#/work/')) {
      window.history.pushState(null, '', '/');
    }
    window.setTimeout(() => ScrollTrigger.refresh(), 60);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCinemaProject(null);
        setMobileMenuOpen(false);
        setCmsOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Master GSAP ScrollTrigger timelines + Lenis smooth scrolling
  useEffect(() => {
    if (selectedSlug || worldOpen) {
      setHeaderTone('dark');
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    let lenis: Lenis | null = null;
    let rafFn: ((time: number) => void) | null = null;

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 0.52,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        wheelMultiplier: 1.05,
        touchMultiplier: 1.15,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      rafFn = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(rafFn);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      // 01 Opening 3D chrome RARE camera scroll progress
      ScrollTrigger.create({
        trigger: '#intro',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          openingScrollRef.current = self.progress;
        },
      });

      // 04 360-degree curved cylindrical portfolio sweep progress
      ScrollTrigger.create({
        trigger: '#gallery-360',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => {
          cylinderScrollRef.current = self.progress;
        },
      });

      if (!reducedMotion) {
        gsap.from('.rb-intro-in', {
          y: 16,
          opacity: 0,
          duration: 0.95,
          delay: 0.22,
          stagger: 0.09,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        gsap.utils.toArray<HTMLElement>('.rb-reveal').forEach((el) => {
          gsap.fromTo(
            el,
            { y: 30, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.75,
              ease: 'power3.out',
              scrollTrigger: { trigger: el, start: 'top 88%', once: true },
              clearProps: 'transform',
            }
          );
        });
      }

      gsap.utils.toArray<HTMLElement>('[data-tone]').forEach((sec) => {
        const tone = (sec.dataset.tone as HeaderTone) || 'light';
        ScrollTrigger.create({
          trigger: sec,
          start: 'top 44px',
          end: 'bottom 44px',
          onEnter: () => setHeaderTone(tone),
          onEnterBack: () => setHeaderTone(tone),
        });
      });
    }, rootRef);

    const syncOpeningScroll = () => {
      const introEl = document.getElementById('intro');
      if (!introEl) return;
      const h = Math.max(1, introEl.offsetHeight);
      const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const progress = Math.min(1, y / h);
      openingScrollRef.current = progress;
      if (heroSwipeRef.current && !reducedMotion) {
        const lift = Math.min(1, progress * 3.4);
        const scale = 1 + lift * 0.045;
        const shiftY = -lift * 14;
        const fade = progress < 0.35 ? 1 : Math.max(0, 1 - (progress - 0.35) / 0.38);
        heroSwipeRef.current.style.transform = `translate3d(0, ${shiftY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        heroSwipeRef.current.style.opacity = fade.toFixed(3);
      }
    };
    syncOpeningScroll();
    window.addEventListener('scroll', syncOpeningScroll, { passive: true });
    window.addEventListener('resize', syncOpeningScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', syncOpeningScroll);
      window.removeEventListener('resize', syncOpeningScroll);
      ctx.revert();
      if (rafFn) gsap.ticker.remove(rafFn);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [selectedSlug, worldOpen, reducedMotion, projects.length]);

  const scrollToSection = (id: string) => {
    setMobileMenuOpen(false);
    if (id === 'contact') {
      launchProjectApp();
      return;
    }
    if (selectedSlug) {
      closeCaseStudy();
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }, 120);
      return;
    }
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -64 });
    } else {
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  const activeProject = useMemo(
    () => (selectedSlug ? projects.find((p) => p.slug === selectedSlug) ?? null : null),
    [selectedSlug, projects]
  );

  return (
    <div ref={rootRef} style={{ position: 'relative', minHeight: '100vh' }}>
      <CustomCursor reducedMotion={reducedMotion} />

      {/* Balanced 3-Zone Top Bar — centered RARE BUILD® wordmark */}
      {!worldOpen && (
      <header className={`rb-header ${headerTone === 'dark' ? 'is-dark' : headerTone === 'pink' ? 'is-pink' : ''}`}>
        <div className="rb-header-left">
          <nav className="rb-nav" aria-label="Primary navigation">
            {NAV_ITEMS.slice(0, 3).map((item) => (
              <button key={item.id} type="button" className="rb-nav-link" onClick={() => scrollToSection(item.id)}>
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <button
          type="button"
          className="rb-wordmark"
          aria-label="Rare Build Home"
          onClick={() => {
            if (selectedSlug) closeCaseStudy();
            else if (lenisRef.current) lenisRef.current.scrollTo(0);
            else window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
          }}
        >
          <span className="rb-wordmark-top">
            <span className="rb-wordmark-rare">RARE</span>
            <sup className="rb-wordmark-reg">®</sup>
          </span>
          <span className="rb-wordmark-build">BUILD</span>
        </button>

        <div className="rb-header-right">
          <nav className="rb-nav rb-nav-right" aria-label="Secondary navigation">
            {NAV_ITEMS.slice(3).map((item) => (
              <button key={item.id} type="button" className="rb-nav-link" onClick={() => scrollToSection(item.id)}>
                {item.label}
              </button>
            ))}
          </nav>

          <button type="button" className="rb-header-cta" onClick={launchProjectApp}>
            Start a project
          </button>

          <button
            type="button"
            className="rb-mobile-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>
      )}

      {/* Mobile full-screen navigation */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 55,
              background: '#f8f8f6',
              color: '#0a0a0a',
              padding: '92px var(--rb-pad-x) 40px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <nav aria-label="Mobile navigation" style={{ display: 'flex', flexDirection: 'column' }}>
              {NAV_ITEMS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    borderBottom: '1px solid rgba(10,10,10,0.14)',
                    padding: '16px 0',
                    textAlign: 'left',
                    color: '#0a0a0a',
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    fontSize: 'clamp(26px, 7.5vw, 40px)',
                    fontWeight: 600,
                    letterSpacing: '-0.04em',
                  }}
                >
                  <span>{item.label}</span>
                  <span className="rb-mono" style={{ fontSize: 12, color: '#5d5d58' }}>0{idx + 1}</span>
                </button>
              ))}
            </nav>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <button
                type="button"
                onClick={launchProjectApp}
                className="rb-btn-solid"
                style={{ alignSelf: 'flex-start' }}
              >
                Start a project <ArrowUpRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCmsOpen(true);
                }}
                className="rb-btn-ghost"
                style={{ alignSelf: 'flex-start' }}
              >
                Manage projects
              </button>
              <a href={`mailto:${STUDIO_INFO.email}`} className="rb-mono" style={{ fontSize: 12, color: '#5d5d58' }}>
                {STUDIO_INFO.email}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {worldOpen ? (
          <PortfolioWorldPage
            key="portfolio-world"
            projects={projects}
            reducedMotion={reducedMotion}
            onClose={closePortfolioWorld}
            onSelectProject={(slug) => openCaseStudy(slug, true)}
          />
        ) : activeProject ? (
          <CaseStudyPage
            key={activeProject.slug}
            project={activeProject}
            allProjects={projects}
            onBack={closeCaseStudy}
            onSelectProject={(slug) => openCaseStudy(slug, openedFromWorld)}
            onOpenCms={() => setCmsOpen(true)}
            onStartProject={() => launchProjectApp()}
            backLabel={openedFromWorld ? 'Back to Portfolio World' : 'Back to Selected Works'}
          />
        ) : (
          <motion.main
            key="homepage"
            initial={{ opacity: 0 }}
            animate={{ opacity: appOpen ? 0.25 : 1, scale: appOpen && !reducedMotion ? 0.985 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: appOpen ? 0.42 : 0.3, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformOrigin: 'center top' }}
          >
            {/* SECTION 1 — HERO: Pure chrome RARE (scaled down ~18%, lower) + single-line tagline */}
            <section
              id="intro"
              data-tone="dark"
              style={{
                position: 'relative',
                minHeight: '100svh',
                background: '#050505',
                color: '#f4f4f2',
                overflow: 'hidden',
                touchAction: 'pan-y',
              }}
            >
              {/* Full-bleed live WebGL pure chrome RARE installation */}
              <div style={{ position: 'absolute', inset: 0, zIndex: 1 }} data-cursor="RARE">
                <Opening3DScene scrollProgress={openingScrollRef} reducedMotion={reducedMotion} />
              </div>

              {/* iPhone-style swiper + single-line restrained tagline below RARE */}
              <div
                className="rb-intro-in"
                style={{
                  position: 'absolute',
                  bottom: 'clamp(34px, 5.8vh, 66px)',
                  left: 0,
                  right: 0,
                  zIndex: 3,
                  padding: '0 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 14,
                  pointerEvents: 'none',
                }}
              >
                <div
                  ref={heroSwipeRef}
                  style={{
                    pointerEvents: 'auto',
                    display: 'flex',
                    justifyContent: 'center',
                    width: '100%',
                    willChange: 'transform, opacity',
                  }}
                >
                  <SlideToStartControl
                    variant="hero"
                    onUnlock={launchProjectApp}
                    reducedMotion={reducedMotion}
                    label="slide to start a project"
                  />
                </div>

                <h1
                  style={{
                    margin: 0,
                    fontSize: 'clamp(0.78rem, 3.2vw, 1.32rem)',
                    fontWeight: 400,
                    letterSpacing: '-0.015em',
                    color: 'rgba(244,244,242,0.84)',
                    whiteSpace: 'nowrap',
                    textAlign: 'center',
                    maxWidth: '100%',
                  }}
                >
                  We make brands <span className="rb-serif" style={{ color: '#f4f4f2' }}>impossible</span> to ignore.
                </h1>

                <button
                  type="button"
                  aria-label="Scroll to explore"
                  onClick={() => scrollToSection('statement')}
                  className="rb-mono"
                  style={{
                    pointerEvents: 'auto',
                    background: 'none',
                    border: 'none',
                    padding: '6px 10px',
                    color: 'rgba(216,216,216,0.48)',
                    fontSize: 9.5,
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    transition: 'color 240ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                >
                  Scroll <ArrowDown size={11} />
                </button>
              </div>
            </section>

            {/* SECTION 2 — EDITORIAL STORYTELLING + WORLD TYPOGRAPHY + FLOATING ECOSYSTEM */}
            <WorldStorySection onSeeWork={() => scrollToSection('gallery-360')} reducedMotion={reducedMotion} />

            {/* SECTION 3 -> 4 — CONNECTED CHROME DROP INTO 360° STUDIO */}
            <ChromeDropBridge
              projects={projects}
              cylinderScrollRef={cylinderScrollRef}
              onSelectProject={openCaseStudy}
              reducedMotion={reducedMotion}
            />

            {/* SECTION 5 — RARE / STORIES (Moments in motion — directly after 360° Gallery) */}
            <RareStories stories={RARE_STORIES} reducedMotion={reducedMotion} />

            {/* SECTION 6 — PRECISION CRAFT ACROSS EVERY LAYER (Light Through Glass Exhibition) */}
            <section id="capabilities" data-tone="dark" className="rb-dark" style={{ position: 'relative', padding: 0 }}>
              <InfiniteStudio3D
                disciplines={STUDIO_DISCIPLINES}
                reducedMotion={reducedMotion}
              />
            </section>

            {/* SECTION 7 — PORTFOLIO WORLD PREVIEW (Enter our world — directly before Built on trust) */}
            <PortfolioWorldPreview
              projects={projects}
              reducedMotion={reducedMotion}
              onEnter={enterPortfolioWorld}
            />

            {/* SECTION 7.5 — BUILT ON TRUST (Minimal Founder Review Video Slider) */}
            <TrustIndexSection reducedMotion={reducedMotion} />

            {/* SECTION 8 — UNEXPECTED BY NATURE (refined liquid-chrome sculpture dissolving directly into Earth) */}
            <UnexpectedSculptureInterlude reducedMotion={reducedMotion} />

            {/* SECTION 8.8 — GLOBAL CLIENT EARTH (photorealistic HDR 3D planet showcase immediately above footer) */}
            <GlobalClientEarth reducedMotion={reducedMotion} />
          </motion.main>
        )}
      </AnimatePresence>

      {/* SECTION 9 — PURE CURVED VIDEO EXHIBITION FOOTER: flowing reels & RARE / BUILD */}
      {!worldOpen && (
      <footer
        id="contact"
        data-tone="dark"
        style={{
          background: '#030305',
          color: '#f4f4f2',
          overflow: 'hidden',
        }}
      >
        <CinematicFooter
          projects={projects}
          onSelectProject={(slug) => openCaseStudy(slug)}
          onStartProject={launchProjectApp}
          reducedMotion={reducedMotion}
        />
      </footer>
      )}

      {/* Fullscreen Selected Work Cinema Preview */}
      <AnimatePresence>
        {cinemaProject && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={`Fullscreen preview: ${cinemaProject.title}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCinemaProject(null)}
            style={{ position: 'fixed', inset: 0, zIndex: 140, background: 'rgba(6,6,6,0.96)', padding: 'clamp(16px, 4vw, 48px)', display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
              <div>
                <span className="rb-mono" style={{ fontSize: 11, color: '#a4a49e' }}>
                  {cinemaProject.index} · {cinemaProject.client} · {cinemaProject.category}
                </span>
                <div style={{ fontSize: 18, fontWeight: 600, color: '#f5f5f2' }}>{cinemaProject.title}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    const slug = cinemaProject.slug;
                    setCinemaProject(null);
                    openCaseStudy(slug);
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 999, border: '1px solid #f5f5f2', background: '#f5f5f2', color: '#080808', fontSize: 12, fontWeight: 600 }}
                >
                  Open case study <ArrowUpRight size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setCinemaProject(null)}
                  aria-label="Close fullscreen preview"
                  style={{ width: 40, height: 40, borderRadius: 999, border: '1px solid rgba(245,245,242,0.28)', background: 'transparent', color: '#f5f5f2', display: 'grid', placeItems: 'center' }}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div style={{ flex: 1, minHeight: 0, border: '1px solid rgba(245,245,242,0.16)' }} onClick={(e) => e.stopPropagation()}>
              <MotionPreview
                variant={cinemaProject.previewVariant}
                label={cinemaProject.title}
                index={cinemaProject.index}
                videoUrl={cinemaProject.heroVideoUrl}
                imageUrl={cinemaProject.heroImageUrl}
                controls
                autoPlay
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <StudioCmsDrawer open={cmsOpen} onClose={() => setCmsOpen(false)} projects={projects} onChangeProjects={handleChangeProjects} />

      <ProjectApplication
        open={appOpen}
        origin={appOrigin}
        onClose={() => setAppOpen(false)}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}
