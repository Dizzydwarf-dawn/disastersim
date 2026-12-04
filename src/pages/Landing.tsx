import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Globe,
  Menu,
  Star,
  X,
  CircleDot,
  History,
  Accessibility,
} from 'lucide-react';
import { LogoMark, PillButton, Eyebrow, TagChip } from '../components/LumoraPrimitives';
import { CalmModeToggle } from '../components/CalmModeToggle';
import { LandingBuildingSVG, TOWER_FLOORS, type FloorSpec } from '../assets/illustrations/LandingBuildingSVG';
import { useSimulationStore } from '../store/simulationStore';
import { useCalmMode } from '../hooks/useCalmMode';

const LazyBuilding3DModel = lazy(() => import('../components/Building3DModel'));

const HERO_CAROUSEL_ITEMS = [
  { caption: '01 · Measured', title: 'Initial 0–15s latency.' },
  { caption: '02 · Measured', title: 'Authority compliance.' },
  { caption: '03 · Measured', title: 'Egress & door protocol.' },
];

const SECTOR_SYSTEMS = [
  'Safety Notice',
  'Air Telemetry',
  'Intercom',
  'Stairwell B',
  'Riser 07-B',
  'Fire Recall',
  'Calm Mode',
];

const WING_CARDS = [
  {
    mesh: 'Tower_Left_Main',
    category: 'Wing A',
    year: '10 Floors',
    name: 'West Executive Tower',
    description:
      'Houses upper analytical operations and secondary vertical egress risers connected to the central corridor.',
    tags: ['Workstations', 'Pillar B4', 'Safety Notice'],
  },
  {
    mesh: 'Central_Spine',
    category: 'Sector FL-07',
    year: 'Active Deck',
    name: 'Central Operations Spine',
    description:
      'Primary simulation floor connecting North Desks, Utility Closet 07-B, and main elevator lobby sightlines.',
    tags: ['Utility Riser', 'Luminaire B2', 'Air Telemetry'],
  },
  {
    mesh: 'Tower_Right_Front',
    category: 'Wing C',
    year: 'Lift Bank',
    name: 'Central Lobby & Lifts',
    description:
      'High-traffic junction where social conformity around recalled elevators competes with stairwell protocols.',
    tags: ['Authority Brief', 'Fire Recall', 'Intercom'],
  },
  {
    mesh: 'Tower_Right_Wing',
    category: 'Core B',
    year: 'Protected',
    name: 'Pressurized Stairwell B',
    description:
      'Fire-rated positive-pressure exit shaft requiring intact self-closing door compartmentalization.',
    tags: ['Fire Door', 'Pressurized', 'Primary Egress'],
  },
];

// Strictly aligned with what the test actually collects and evaluates in SimulationState & assessmentEngine.ts
const EVALUATION_ROWS = [
  {
    num: '01',
    title: 'Initial Response Latency (0–15s)',
    description:
      'Collects exact seconds before your first check during the 15s Silence and flags passive inactivity.',
  },
  {
    num: '02',
    title: 'Safety Instruments Inspected',
    description:
      'Logs which Floor 07 controls (Safety Notice, Air Telemetry, Intercom, Stairwell B) you verified.',
  },
  {
    num: '03',
    title: 'Authority-Bias Compliance',
    description:
      'Records whether unverified reassurance from Arthur Vance was accepted or cross-checked independently.',
  },
  {
    num: '04',
    title: 'Egress Choices & Step Latency',
    description:
      'Tracks response time per node, timeout fallbacks, elevator vs stairwell pathing, and fire-door latching.',
  },
];

function formatLiveClock(date: Date): { time: string; dateStr: string } {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, '0');
  const meridiem = hours >= 12 ? 'pm' : 'am';
  const h12 = hours % 12 || 12;
  const month = date.toLocaleString('en-US', { month: 'long' });
  const day = date.getDate();
  const year = date.getFullYear();
  return {
    time: `${h12}:${minutes}${meridiem}`,
    dateStr: `${day} ${month}, ${year}`,
  };
}

export const Landing: React.FC = () => {
  const startSimulation = useSimulationStore((s) => s.startSimulation);
  const sessionHistory = useSimulationStore((s) => s.sessionHistory);
  const { calmMode, isMotionDisabled, toggleCalmMode } = useCalmMode();

  const [loaderProgress, setLoaderProgress] = useState<number>(isMotionDisabled ? 100 : 0);
  const [loaderExiting, setLoaderExiting] = useState(false);
  const [loaderMounted, setLoaderMounted] = useState(!isMotionDisabled);
  const [ready, setReady] = useState(isMotionDisabled);

  const [menuOpen, setMenuOpen] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [activeWingMesh, setActiveWingMesh] = useState<string>('Central_Spine');
  const [selectedFloor, setSelectedFloor] = useState<FloorSpec>(TOWER_FLOORS[1]);
  const [clock, setClock] = useState(() => formatLiveClock(new Date()));

  // Lenis scroll-driven telemetry refs (zero React re-renders per scroll frame)
  const scrollProgressRef = useRef(0);
  const scrollVelocityRef = useRef(0);
  const smoothedSkewRef = useRef(0);
  const scrollPctSpanRef = useRef<HTMLSpanElement | null>(null);
  const marqueeTrackRef = useRef<HTMLDivElement | null>(null);
  const pillBandRef = useRef<HTMLUListElement | null>(null);

  const lenisRef = useRef<Lenis | null>(null);

  const stopScroll = () => {
    lenisRef.current?.stop();
    document.documentElement.style.position = 'relative';
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.height = '100%';
  };

  const startScroll = () => {
    document.documentElement.style.removeProperty('position');
    document.documentElement.style.removeProperty('overflow');
    document.documentElement.style.removeProperty('height');
    lenisRef.current?.start();
  };

  useEffect(() => {
    function applyAdaptiveGrid() {
      const FONT_BASE = 16;
      const baseWidth = 1920;
      const coef = 0.6666;
      const w = window.innerWidth;
      const widthReduction = ((baseWidth - w) / baseWidth) * 100;
      const size = FONT_BASE - (FONT_BASE * (widthReduction * coef)) / 100;
      if (size > FONT_BASE) {
        document.documentElement.style.fontSize = `${size}px`;
      } else {
        document.documentElement.style.removeProperty('font-size');
      }
    }
    applyAdaptiveGrid();
    window.addEventListener('resize', applyAdaptiveGrid);
    return () => {
      window.removeEventListener('resize', applyAdaptiveGrid);
      document.documentElement.style.removeProperty('font-size');
    };
  }, []);

  // Lenis smooth scroll + velocity/progress DOM loop (inspired by lenis.dev)
  useEffect(() => {
    window.scrollTo(0, 0);
    scrollProgressRef.current = 0;
    scrollVelocityRef.current = 0;
    smoothedSkewRef.current = 0;
    if (scrollPctSpanRef.current) scrollPctSpanRef.current.textContent = '000%';
    if (marqueeTrackRef.current) marqueeTrackRef.current.style.transform = 'translate3d(0px, 0, 0)';
    if (pillBandRef.current) pillBandRef.current.style.transform = 'skewY(0deg)';

    if (isMotionDisabled) {
      return;
    }

    const lenis = new Lenis({
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', (e) => {
      const progress = e.progress || 0;
      const velocity = e.velocity || 0;
      scrollProgressRef.current = progress;
      scrollVelocityRef.current = velocity;
      if (scrollPctSpanRef.current) {
        const pct = Math.round(progress * 100)
          .toString()
          .padStart(3, '0');
        scrollPctSpanRef.current.textContent = `${pct}%`;
      }
      if (marqueeTrackRef.current) {
        marqueeTrackRef.current.style.transform = `translate3d(${-(progress * 280)}px, 0, 0)`;
      }
    });

    let rafId = 0;
    let lastMs = performance.now();
    const raf = (time: number) => {
      const dt = Math.min(0.05, (time - lastMs) / 1000);
      lastMs = time;
      lenis.raf(time);

      // Frame-rate-independent damping for the 4-pill velocity skew band
      const targetSkew = Math.max(-1.6, Math.min(1.6, scrollVelocityRef.current * 0.045));
      const ease = 1 - Math.exp(-10 * dt);
      smoothedSkewRef.current += (targetSkew - smoothedSkewRef.current) * ease;
      if (pillBandRef.current) {
        const skew = Math.abs(smoothedSkewRef.current) < 0.005 ? 0 : smoothedSkewRef.current;
        pillBandRef.current.style.transform = `skewY(${skew.toFixed(3)}deg)`;
      }

      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      startScroll();
    };
  }, [isMotionDisabled]);

  // Intro PageLoader 000 -> 100
  useEffect(() => {
    if (isMotionDisabled) {
      setLoaderMounted(false);
      setReady(true);
      startScroll();
      return;
    }

    stopScroll();
    const FILL_MS = 1300;
    const startMs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startMs) / FILL_MS);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setLoaderProgress(Math.round(eased * 100));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setLoaderExiting(true);
        window.setTimeout(() => {
          setReady(true);
          setLoaderMounted(false);
          startScroll();
        }, 680);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isMotionDisabled]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setClock(formatLiveClock(new Date()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    stopScroll();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        startScroll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      startScroll();
    };
  }, [menuOpen]);

  const scrollToSection = (id: string) => {
    const target = document.getElementById(id);
    if (!target) return;
    if (menuOpen) {
      setMenuOpen(false);
      startScroll();
    }
    window.setTimeout(() => {
      if (lenisRef.current && !isMotionDisabled) {
        lenisRef.current.scrollTo(target, { duration: 1.3 });
      } else {
        const top = target.getBoundingClientRect().top + window.pageYOffset;
        window.scrollTo({ top, behavior: isMotionDisabled ? 'auto' : 'smooth' });
      }
    }, 50);
  };

  const activeCarousel = HERO_CAROUSEL_ITEMS[cardIndex];
  const latestSession = sessionHistory[0] ?? null;

  // Dynamic test-collected stats directly reflecting SimulationState / SessionSummary
  const collectedStats = [
    {
      value: latestSession
        ? latestSession.initialResponseLatencySeconds !== null
          ? `${latestSession.initialResponseLatencySeconds.toFixed(1)}s`
          : '15.0s'
        : '0–15s',
      label: latestSession
        ? 'Latest run initial response latency'
        : 'Measured initial latency window',
    },
    {
      value: latestSession
        ? `${latestSession.proactiveActionsCount}/${latestSession.decisionsCount}`
        : `${sessionHistory.length}`,
      label: latestSession
        ? 'Latest proactive vs logged decisions'
        : 'Completed local test runs stored',
    },
    {
      value: latestSession ? `${latestSession.inspectedObjectsCount}/4` : '4',
      label: latestSession
        ? 'Floor instruments inspected in last run'
        : 'Trackable Floor 07 safety checks',
    },
    {
      value: latestSession
        ? latestSession.authorityBiasDetected
          ? 'COMPLIED'
          : 'RESISTED'
        : 'TRACKED',
      label: latestSession
        ? 'Latest Arthur Vance authority bias test'
        : 'Authority-bias compliance state',
    },
  ];

  const reveal = (delayMs = 0, y = 24) =>
    isMotionDisabled
      ? {}
      : {
          initial: { opacity: 0, y },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, amount: 0.1 },
          transition: {
            duration: 0.72,
            delay: delayMs / 1000,
            ease: [0.22, 1, 0.36, 1] as const,
          },
        };

  return (
    <div className="relative min-h-screen bg-[#ffffff] text-[#111111]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[130] focus:rounded-[0.875rem] focus:bg-[#0a0a0a] focus:px-4 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>

      {/* PAGE LOADER (000 -> 100) */}
      {loaderMounted && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center gap-8 rounded-b-[2rem] bg-[#0a0a0a] text-white"
          style={{
            transform: loaderExiting ? 'translateY(-100%)' : 'translateY(0%)',
            transition: 'transform 0.68s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          <div
            className="flex flex-col items-center gap-5 text-center"
            style={{
              opacity: loaderExiting ? 0 : 1,
              transform: loaderExiting ? 'translateY(-12px)' : 'translateY(0)',
              transition: 'opacity 0.35s ease, transform 0.35s ease',
            }}
          >
            <div className="flex items-center gap-2.5 text-2xl font-semibold tracking-tight sm:text-3xl">
              <LogoMark className="h-[1.875rem] w-[1.875rem] text-[#cf8047]" />
              <span>AFTERMATH</span>
            </div>
            <p className="max-w-[26ch] text-sm text-white/55">
              Every second. Every decision. Every consequence.
            </p>
          </div>

          <div className="flex w-[min(22rem,72vw)] flex-col gap-3">
            <div className="h-px w-full overflow-hidden bg-white/15">
              <div
                className="h-full bg-[#cf8047] transition-[width] duration-100 ease-out"
                style={{ width: `${loaderProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-white/45">
              <span>Initializing Simulation</span>
              <span className="font-telemetry text-white/80">
                {loaderProgress.toString().padStart(3, '0')}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* FIXED OVERLAY HEADER */}
      <motion.header
        initial={isMotionDisabled ? false : { opacity: 0, y: -14 }}
        animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: -14 }}
        transition={
          isMotionDisabled
            ? { duration: 0 }
            : { duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }
        }
        className="fixed inset-x-0 top-0 z-50"
      >
        <div className="shell flex items-center justify-between gap-6 px-5 py-4 sm:px-8 sm:py-5">
          <motion.button
            type="button"
            onClick={() => scrollToSection('home')}
            whileHover={isMotionDisabled ? undefined : { scale: 1.04 }}
            transition={{ type: 'spring', stiffness: 320, damping: 18 }}
            className="flex items-center gap-2 rounded-[0.875rem] bg-white/70 px-3 py-1.5 text-lg font-semibold tracking-[-0.01em] text-[#111111] backdrop-blur-md ring-1 ring-[#e6e5e2]/80 cursor-pointer"
          >
            <LogoMark className="h-5 w-5 text-[#b15f2c]" />
            <span>AFTERMATH</span>
          </motion.button>

          <nav
            aria-label="Primary navigation"
            className="hidden rounded-full border border-[#e6e5e2]/80 bg-white/70 px-6 py-2 backdrop-blur-md lg:block"
          >
            <ul className="flex items-center gap-7 text-sm font-medium">
              {[
                { label: 'Overview', id: 'home', current: true },
                { label: '3D Twin', id: 'architecture' },
                { label: 'Evaluation', id: 'protocol', caret: true },
                { label: 'Premise', id: 'about' },
                { label: 'Elevation', id: 'elevation' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-current={item.current ? 'page' : undefined}
                    onClick={() => scrollToSection(item.id)}
                    className="inline-flex items-center gap-1 text-[#111111]/80 transition-transform duration-200 hover:-translate-y-[2px] hover:text-[#111111] cursor-pointer"
                  >
                    <span>{item.label}</span>
                    {item.caret && <span className="text-xs opacity-60">▾</span>}
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={startSimulation}
                  className="text-[#b15f2c] transition-transform duration-200 hover:-translate-y-[2px] cursor-pointer"
                >
                  Begin Simulation
                </button>
              </li>
            </ul>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2.5 rounded-[0.875rem] border border-[#e6e5e2]/80 bg-white/70 px-3 py-2 text-xs text-[#111111]/70 backdrop-blur-md md:flex">
              <span
                ref={scrollPctSpanRef}
                className="font-telemetry text-[10px] uppercase text-[#b15f2c]"
              >
                000%
              </span>
              <span className="text-[#111111]/30">•</span>
              <span className="min-w-[3.5rem] font-telemetry font-medium text-[#111111]">
                {clock.time}
              </span>
            </div>

            <CalmModeToggle calmMode={calmMode} onToggle={toggleCalmMode} compact />

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-[0.875rem] border border-[#e6e5e2]/80 bg-white/70 backdrop-blur-md hover:bg-white cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium uppercase tracking-wider">
                <Menu className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Menu</span>
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <main id="main">
        {/* 2) HERO (#home) — CLEAN 3D ARCHITECTURAL MODEL SCRUBBED BY LENIS */}
        <section
          id="home"
          className="relative isolate overflow-hidden rounded-b-[2rem] bg-gradient-to-b from-[#ecebe9] to-[#c9c9c9]"
        >
          <div className="absolute inset-0 z-0 opacity-95">
            <Suspense fallback={null}>
              <LazyBuilding3DModel
                modelPath="/models/building.glb"
                highlightedMeshName={activeWingMesh}
                highlightFloor7
                theme="light"
                calmMode={isMotionDisabled}
                scrollProgressRef={scrollProgressRef}
                scrollVelocityRef={scrollVelocityRef}
              />
            </Suspense>
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-white/55 via-white/15 to-white/60"
          />

          <motion.div
            aria-hidden="true"
            initial={isMotionDisabled ? false : { opacity: 0, y: 20 }}
            animate={ready ? { opacity: 0.4, y: 0 } : { opacity: 0, y: 20 }}
            transition={
              isMotionDisabled
                ? { duration: 0 }
                : { duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }
            }
            className="pointer-events-none absolute inset-x-0 bottom-20 z-[1] select-none text-center text-[5.5rem] font-bold leading-none text-white/45 sm:text-[9rem] lg:bottom-28 lg:text-[13rem]"
          >
            AFTERMATH
          </motion.div>

          <div className="shell relative z-20 flex flex-col gap-8 px-5 pb-16 pt-28 sm:px-8 lg:grid lg:min-h-[96vh] lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-24 lg:pt-36">
            <div className="flex flex-col justify-center gap-7 lg:col-span-7">
              <motion.div
                initial={isMotionDisabled ? false : { opacity: 0, y: 10 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={isMotionDisabled ? { duration: 0 } : { duration: 0.6, delay: 0.2 }}
              >
                <Eyebrow>TRAINING SIMULATION · FICTIONAL SCENARIO</Eyebrow>
              </motion.div>

              <h1 className="max-w-[16ch] text-4xl font-semibold leading-[0.98] tracking-[-0.02em] text-[#111111] sm:text-5xl md:text-6xl">
                {["Emergencies don't", 'wait for', 'permission.'].map((line, i) => (
                  <span key={line} className="block overflow-hidden">
                    <motion.span
                      className="block"
                      initial={isMotionDisabled ? false : { y: '100%', opacity: 0 }}
                      animate={ready ? { y: '0%', opacity: 1 } : { y: '100%', opacity: 0 }}
                      transition={
                        isMotionDisabled
                          ? { duration: 0 }
                          : {
                              duration: 0.9,
                              delay: (250 + i * 120) / 1000,
                              ease: [0.215, 0.61, 0.355, 1],
                            }
                      }
                    >
                      {line}
                    </motion.span>
                  </span>
                ))}
              </h1>

              <motion.div
                initial={isMotionDisabled ? false : { opacity: 0, y: 10 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={isMotionDisabled ? { duration: 0 } : { duration: 0.6, delay: 0.65 }}
                className="flex items-center gap-3"
              >
                <span className="flex items-center gap-1 text-base text-[#b15f2c]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-current" aria-hidden="true" />
                  ))}
                </span>
                <span className="text-sm font-medium text-[#111111]/75">
                  Refined 3D Office Twin · Delayed Incident Report
                </span>
              </motion.div>

              <motion.div
                initial={isMotionDisabled ? false : { opacity: 0, y: 10 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
                transition={isMotionDisabled ? { duration: 0 } : { duration: 0.6, delay: 0.75 }}
                className="flex flex-wrap gap-3"
              >
                <PillButton
                  variant="dark"
                  withArrow
                  arrow="right"
                  onClick={startSimulation}
                  calmMode={isMotionDisabled}
                >
                  Begin Simulation
                </PillButton>

                <PillButton
                  variant="outline"
                  withArrow={false}
                  onClick={() => scrollToSection('architecture')}
                  calmMode={isMotionDisabled}
                  className="bg-white/60 backdrop-blur-sm"
                >
                  Explore 3D Wings
                </PillButton>
              </motion.div>
            </div>

            <div className="flex flex-col items-start justify-end gap-8 lg:col-span-5 lg:items-end">
              <motion.div
                initial={isMotionDisabled ? false : { opacity: 0, y: 16, scale: 0.96 }}
                animate={ready ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 16, scale: 0.96 }}
                transition={
                  isMotionDisabled
                    ? { duration: 0 }
                    : { duration: 0.75, delay: 0.4, ease: [0.22, 1, 0.36, 1] }
                }
                className="w-full max-w-[24rem] rounded-[1.25rem] bg-white/75 p-2 shadow-sm ring-1 ring-[#e6e5e2]/80 backdrop-blur-md lg:w-[19rem]"
              >
                <div className="flex gap-2 rounded-[0.875rem]">
                  <button
                    type="button"
                    onClick={() => setCardIndex((i) => (i + 1) % HERO_CAROUSEL_ITEMS.length)}
                    aria-label="Cycle measured telemetry preview"
                    className="grid aspect-square w-24 shrink-0 place-items-center rounded-[0.875rem] bg-[#0a0a0a] text-3xl text-white cursor-pointer"
                  >
                    <LogoMark className="h-8 w-8 text-[#cf8047]" />
                  </button>

                  <div className="flex flex-1 flex-col justify-between rounded-[0.875rem] bg-[#f1f0ee]/80 p-3">
                    <div className="relative min-h-[3.25rem] overflow-hidden">
                      <AnimatePresence mode="wait">
                        <motion.div
                          key={activeCarousel.title}
                          initial={isMotionDisabled ? false : { opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={isMotionDisabled ? undefined : { opacity: 0, y: -12 }}
                          transition={isMotionDisabled ? { duration: 0 } : { duration: 0.25 }}
                        >
                          <div className="text-[0.65rem] font-medium uppercase tracking-wider text-[#111111]/45">
                            {activeCarousel.caption}
                          </div>
                          <div className="max-w-[10rem] text-sm font-medium leading-snug text-[#111111]">
                            {activeCarousel.title}
                          </div>
                        </motion.div>
                      </AnimatePresence>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-1">
                        {HERO_CAROUSEL_ITEMS.map((item, idx) => (
                          <span
                            key={item.title}
                            className={`h-1 rounded-full transition-all duration-300 ${
                              idx === cardIndex
                                ? 'w-4 bg-[#111111]/70'
                                : 'w-1.5 bg-[#111111]/20'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="Previous metric"
                          onClick={() =>
                            setCardIndex(
                              (i) => (i - 1 + HERO_CAROUSEL_ITEMS.length) % HERO_CAROUSEL_ITEMS.length,
                            )
                          }
                          className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#111111]/70 ring-1 ring-[#e6e5e2] hover:text-[#111111] cursor-pointer"
                        >
                          <ArrowRight className="h-3.5 w-3.5 rotate-180" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next metric"
                          onClick={() => setCardIndex((i) => (i + 1) % HERO_CAROUSEL_ITEMS.length)}
                          className="grid h-7 w-7 place-items-center rounded-full bg-white text-[#111111]/70 ring-1 ring-[#e6e5e2] hover:text-[#111111] cursor-pointer"
                        >
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={isMotionDisabled ? false : { opacity: 0, y: 14 }}
                animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
                transition={isMotionDisabled ? { duration: 0 } : { duration: 0.7, delay: 0.55 }}
                className="w-full max-w-[24rem] lg:w-[19rem]"
              >
                <div className="mb-3 text-left text-xs font-medium text-[#111111]/55 lg:text-right">
                  Floor 07 monitored systems
                </div>
                <ul className="grid grid-cols-4 gap-x-3 gap-y-2.5">
                  {SECTOR_SYSTEMS.map((name) => (
                    <li
                      key={name}
                      className="flex items-center gap-1 text-[11px] text-[#111111]/75 transition-transform duration-200 hover:-translate-y-[2px] hover:text-[#111111]"
                    >
                      <CircleDot className="h-3 w-3 shrink-0 text-[#b15f2c]" aria-hidden="true" />
                      <span className="truncate">{name}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            </div>
          </div>

          <motion.div
            initial={isMotionDisabled ? false : { opacity: 0 }}
            animate={ready ? { opacity: 1 } : { opacity: 0 }}
            transition={isMotionDisabled ? { duration: 0 } : { duration: 0.6, delay: 0.9 }}
            className="shell relative z-20 flex items-center justify-between gap-3 border-t border-[#111111]/12 px-5 py-5 text-xs font-medium uppercase tracking-wider text-[#111111]/65 sm:px-8"
          >
            <span>Meridian Tower · Sector FL-07</span>
            <span className="hidden sm:inline">Fictional safety training · Not a live emergency</span>
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="inline-flex items-center gap-2 hover:text-[#111111] cursor-pointer"
            >
              <span>Scroll to explore</span>
              <span>↓</span>
            </button>
          </motion.div>
        </section>

        {/* LENIS SCROLL-VELOCITY TICKER RIBBON */}
        <div
          aria-hidden="true"
          className="overflow-hidden border-b border-[#e6e5e2] bg-[#f1f0ee] py-3"
        >
          <div
            ref={marqueeTrackRef}
            className="flex whitespace-nowrap font-telemetry text-xs uppercase tracking-[0.22em] text-[#111111]/55 will-change-transform"
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className="mr-10 inline-flex items-center gap-6">
                <span>15-SECOND SILENCE</span>
                <span className="text-[#b15f2c]">●</span>
                <span>LATENCY LOGGED</span>
                <span className="text-[#b15f2c]">●</span>
                <span>AUTHORITY BIAS CHECK</span>
                <span className="text-[#b15f2c]">●</span>
                <span>PRESSURIZED STAIRWELL B</span>
                <span className="text-[#b15f2c]">●</span>
              </span>
            ))}
          </div>
        </div>

        {/* 3) ABOUT / PREMISE (#about) */}
        <section id="about" className="bg-white">
          <div className="shell grid grid-cols-1 items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:py-28">
            <div className="relative flex min-h-[14rem] flex-col justify-between lg:min-h-[20rem]">
              <Globe
                aria-hidden="true"
                className="pointer-events-none absolute -left-4 top-1/2 h-48 w-48 -translate-y-1/2 text-[#111111]/10 sm:h-64 sm:w-64 lg:-left-6 lg:h-80 lg:w-80"
                strokeWidth={1.2}
              />
              <Eyebrow className="relative">The Premise</Eyebrow>
              <motion.div
                {...reveal(120, 12)}
                className="relative flex items-center gap-3 text-sm text-[#111111]/75"
              >
                <Globe className="h-6 w-6 shrink-0 text-[#111111]" strokeWidth={1.4} aria-hidden="true" />
                <span className="max-w-[16rem]">
                  Every second. Every decision. Every consequence—evaluated locally from your actual
                  test inputs.
                </span>
              </motion.div>
            </div>

            <div className="flex flex-col gap-10">
              <motion.h2
                {...reveal(80, 24)}
                className="text-2xl font-medium leading-[1.35] tracking-[-0.01em] text-[#111111] sm:text-3xl"
              >
                Your decisions reveal how you respond to{' '}
                <span className="text-[#8d8d8d]">
                  uncertainty, authority, and responsibility—starting with fifteen seconds of
                  unprompted silence.
                </span>
              </motion.h2>

              <motion.div
                {...reveal(200, 12)}
                className="flex flex-wrap items-end justify-between gap-6 border-t border-[#e6e5e2] pt-6"
              >
                <div>
                  <div className="mb-2 text-xs text-[#111111]/45">Accessibility &amp; Safety</div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#b15f2c] text-white">
                      <Accessibility className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="inline-flex items-center rounded-full bg-[#f1f0ee] px-4 py-2 text-xs font-medium text-[#111111]/75">
                      Calm Mode Ready
                    </span>
                    {latestSession && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f1f0ee] px-4 py-2 text-xs font-medium text-[#111111]/75">
                        <History className="h-3.5 w-3.5 text-[#b15f2c]" aria-hidden="true" />
                        {sessionHistory.length} Local {sessionHistory.length === 1 ? 'Run' : 'Runs'}
                      </span>
                    )}
                  </div>
                </div>

                <PillButton
                  variant="outline"
                  withArrow
                  arrow="right"
                  onClick={() => scrollToSection('protocol')}
                  calmMode={isMotionDisabled}
                >
                  View Evaluated Data
                </PillButton>
              </motion.div>
            </div>
          </div>
        </section>

        {/* 4) CREATE BAND (4-PILL ROW WITH LENIS VELOCITY SKEW) */}
        <section className="bg-white">
          <ul
            ref={pillBandRef}
            className="shell flex flex-col gap-3 px-5 py-10 will-change-transform sm:flex-row sm:gap-4 sm:px-8"
          >
            {[
              { label: 'Every', variant: 'light' },
              { label: 'Second', variant: 'accent' },
              { label: 'arrow', variant: 'dark' },
              { label: 'Matters', variant: 'ghost' },
            ].map((pill, idx) => (
              <motion.li key={pill.label} {...reveal(idx * 120, 28)} className="flex-1">
                <motion.div
                  whileHover={isMotionDisabled ? undefined : { scale: 1.03 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 18 }}
                  className={`grid h-24 place-items-center rounded-full text-3xl font-medium sm:h-40 sm:text-4xl ${
                    pill.variant === 'light'
                      ? 'bg-[#f1f0ee] text-[#111111]'
                      : pill.variant === 'accent'
                        ? 'bg-gradient-to-br from-[#cf8047] to-[#97501f] text-white'
                        : pill.variant === 'dark'
                          ? 'bg-[#0a0a0a] text-white'
                          : 'bg-[#f1f0ee]/60 text-[#111111]/35'
                  }`}
                >
                  {pill.variant === 'dark' ? (
                    <ArrowRight className="h-9 w-9 sm:h-12 sm:w-12" aria-hidden="true" />
                  ) : (
                    pill.label
                  )}
                </motion.div>
              </motion.li>
            ))}
          </ul>
        </section>

        {/* 5) 3D STRUCTURAL TWIN & INDIVIDUAL INTERACTIVE 3D WING CARDS (#architecture) */}
        <section id="architecture" className="bg-white">
          <div className="shell px-5 pb-20 pt-10 sm:px-8 lg:pb-28">
            <div className="flex flex-col items-center gap-4 text-center">
              <Eyebrow className="rounded-full border border-[#e6e5e2] px-4 py-1.5">
                Refined 3D Office Twin
              </Eyebrow>
              <motion.h2
                {...reveal(120, 20)}
                className="text-4xl font-semibold tracking-[-0.02em] sm:text-5xl"
              >
                Meridian Commerce Tower
              </motion.h2>
            </div>

            {/* Full 3D Refined Office Showcase */}
            <motion.div
              {...reveal(140, 28)}
              className="mt-10 overflow-hidden rounded-[2rem] bg-[#0a0a0a] p-4 text-white ring-1 ring-white/5 sm:p-6"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-white/55">
                <span className="font-telemetry uppercase tracking-wider">
                  REFINED 3D OFFICE MODEL · INTERIOR DESKS, STAIRWELLS &amp; LIVE LIFTS
                </span>
                <span className="font-telemetry text-[#cf8047]">
                  ACTIVE WING: {activeWingMesh}
                </span>
              </div>
              <div className="h-[22rem] w-full overflow-hidden rounded-[1.25rem] border border-white/10 sm:h-[27rem]">
                <Suspense fallback={null}>
                  <LazyBuilding3DModel
                    modelPath="/models/building.glb"
                    highlightedMeshName={activeWingMesh}
                    highlightFloor7
                    theme="dark"
                    calmMode={isMotionDisabled}
                    scrollProgressRef={scrollProgressRef}
                    scrollVelocityRef={scrollVelocityRef}
                    lazyMountWhenVisible
                  />
                </Suspense>
              </div>
            </motion.div>

            {/* 4 Individual Interactive 3D Wing Cards (Replacing Spark Logos) */}
            <ul className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
              {WING_CARDS.map((wing, idx) => {
                const isSelected = activeWingMesh === wing.mesh;
                return (
                  <motion.li key={wing.mesh} {...reveal(idx * 90, 40)}>
                    <motion.article
                      whileHover={isMotionDisabled ? undefined : { y: -6 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                      onClick={() => setActiveWingMesh(wing.mesh)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setActiveWingMesh(wing.mesh);
                        }
                      }}
                      className={`group relative flex h-[27rem] cursor-pointer flex-col justify-between overflow-hidden rounded-[2rem] bg-[#0a0a0a] p-6 text-white ring-1 sm:h-[29rem] sm:p-8 ${
                        isSelected ? 'ring-[#cf8047]' : 'ring-white/10'
                      }`}
                    >
                      {/* Top Meta */}
                      <div className="relative z-10 flex items-center justify-between text-xs uppercase tracking-wider text-white/50">
                        <span>
                          {wing.category} — {wing.year}
                        </span>
                        <span className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition-transform duration-300 group-hover:rotate-45 group-hover:scale-105">
                          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                        </span>
                      </div>

                      {/* Individual Interactive 3D Wing Viewport */}
                      <div className="relative my-3 flex-1 overflow-hidden rounded-[1.25rem] border border-white/10 bg-[#0d0d0d]">
                        <Suspense fallback={null}>
                          <LazyBuilding3DModel
                            modelPath="/models/building.glb"
                            highlightedMeshName={wing.mesh}
                            highlightFloor7={false}
                            cameraZoom="wing"
                            theme="dark"
                            calmMode={isMotionDisabled}
                            lazyMountWhenVisible
                          />
                        </Suspense>
                        <div className="pointer-events-none absolute bottom-2.5 left-3 rounded-full bg-[#0a0a0a]/80 px-2.5 py-0.5 font-telemetry text-[10px] text-[#cf8047]">
                          MOVE POINTER TO INSPECT {wing.mesh}
                        </div>
                      </div>

                      {/* Bottom Wing Info */}
                      <div className="relative z-10">
                        <h3 className="text-xl font-medium tracking-[-0.01em] sm:text-2xl">
                          {wing.name}
                        </h3>
                        <p className="mt-1.5 text-xs text-white/60">{wing.description}</p>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {wing.tags.map((tag) => (
                            <TagChip key={tag} tone="light">
                              {tag}
                            </TagChip>
                          ))}
                        </div>
                      </div>
                    </motion.article>
                  </motion.li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* 6) TEST-COLLECTED EVALUATION SECTION (#protocol) */}
        <section id="protocol" className="bg-white">
          <div className="shell px-5 py-20 sm:px-8 lg:py-28">
            <Eyebrow>Collected Test Telemetry</Eyebrow>
            <motion.h2
              {...reveal(120, 20)}
              className="mb-12 mt-5 max-w-[18ch] text-4xl font-semibold tracking-[-0.02em] sm:mb-14 sm:text-5xl"
            >
              What the test actually measures
            </motion.h2>

            <ul>
              {EVALUATION_ROWS.map((row, idx) => (
                <motion.li
                  key={row.num}
                  {...reveal(idx * 80, 24)}
                  className={idx === 0 ? '' : 'border-t border-[#e6e5e2]'}
                >
                  <button
                    type="button"
                    onClick={startSimulation}
                    className="group flex w-full items-center gap-4 rounded-[1.25rem] px-6 py-6 text-left transition-all duration-300 hover:bg-[#f1f0ee] hover:pl-8 hover:pr-5 sm:gap-6 sm:py-8 cursor-pointer"
                  >
                    <span className="w-7 text-sm font-medium text-[#111111]/40 sm:w-10">
                      {row.num}
                    </span>
                    <h3 className="flex-1 text-2xl font-medium tracking-[-0.01em] sm:text-3xl md:text-4xl">
                      {row.title}
                    </h3>
                    <p className="hidden max-w-[22rem] text-sm text-[#111111]/60 lg:block">
                      {row.description}
                    </p>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0a0a0a] text-white transition-transform duration-300 group-hover:translate-x-[5px] sm:h-12 sm:w-12">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </button>
                </motion.li>
              ))}
            </ul>
          </div>
        </section>

        {/* 7) ELEVATION BLUEPRINT PREVIEW (#elevation) */}
        <section id="elevation" className="bg-white">
          <div className="shell px-5 pb-20 sm:px-8">
            <div className="grid grid-cols-1 items-center gap-8 rounded-[2rem] border border-[#e6e5e2] bg-[#f1f0ee] p-6 sm:p-10 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <Eyebrow>Sector FL-07 Elevation</Eyebrow>
                <h2 className="text-3xl font-semibold tracking-[-0.02em]">
                  Inspect floor systems before you enter.
                </h2>
                <p className="text-sm text-[#111111]/70">
                  Click any floor band on the elevation cutaway. Inside the simulation you can work
                  directly on the Floor 07 interior cutaway or toggle the refined 3D GLB twin at any
                  moment.
                </p>
                <div className="rounded-[1.25rem] border border-[#e6e5e2] bg-white p-4">
                  <div className="font-telemetry text-xs font-semibold text-[#b15f2c]">
                    {selectedFloor.code} · {selectedFloor.elevation}
                  </div>
                  <div className="mt-1 text-base font-medium text-[#111111]">
                    {selectedFloor.name}
                  </div>
                  <div className="mt-1 text-xs text-[#111111]/65">{selectedFloor.detail}</div>
                </div>
              </div>
              <div className="h-[22rem] overflow-hidden rounded-[1.25rem] bg-[#0a0a0a] p-3 lg:col-span-7">
                <LandingBuildingSVG
                  calmMode={isMotionDisabled}
                  selectedFloorId={selectedFloor.id}
                  onSelectFloor={setSelectedFloor}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 8) TEST-COLLECTED STATS PANEL (LIVE DATA FROM LOCAL SESSION HISTORY) */}
        <section className="bg-white">
          <div className="shell px-5 pb-20 sm:px-8 lg:pb-28">
            <motion.div
              {...reveal(80, 36)}
              className="rounded-[2rem] bg-[#0a0a0a] px-6 py-12 text-white sm:px-8 sm:py-16 md:px-16"
            >
              <Eyebrow tone="light">
                {latestSession ? 'Collected From Your Latest Test' : 'Test Data Schema'}
              </Eyebrow>
              <h2 className="mt-4 max-w-[24ch] text-3xl font-medium tracking-[-0.01em] md:text-4xl">
                {latestSession
                  ? `Latest outcome: ${latestSession.outcomeTitle}`
                  : 'Every figure below comes strictly from your simulation run.'}
              </h2>

              <ul className="mt-14 grid grid-cols-2 gap-x-8 gap-y-12 lg:grid-cols-4">
                {collectedStats.map((stat, idx) => (
                  <motion.li key={stat.label} {...reveal(idx * 90, 20)}>
                    <div className="font-telemetry text-3xl font-semibold tracking-[-0.02em] sm:text-5xl">
                      {stat.value}
                    </div>
                    <div className="mt-3 text-sm text-white/55">{stat.label}</div>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </div>
        </section>
      </main>

      {/* 9) FOOTER */}
      <footer className="relative overflow-hidden rounded-t-[2rem] bg-[#0a0a0a] text-white">
        <div className="shell relative z-10 px-5 pb-10 pt-20 sm:px-8 lg:pt-24">
          <div className="flex flex-col justify-between gap-8 border-b border-white/10 pb-16 lg:flex-row lg:items-end">
            <h2 className="max-w-[16ch] text-4xl font-semibold tracking-[-0.02em] sm:text-5xl md:text-6xl">
              Ready to begin? Every second counts.
            </h2>

            <PillButton
              variant="light"
              withArrow
              arrow="up-right"
              onClick={startSimulation}
              calmMode={isMotionDisabled}
            >
              Begin Simulation
            </PillButton>
          </div>

          <div className="grid grid-cols-1 gap-12 py-16 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <div className="flex items-center gap-2 text-lg font-semibold">
                <LogoMark className="h-5 w-5 text-[#cf8047]" />
                <span>AFTERMATH</span>
              </div>
              <p className="mt-3 max-w-[20rem] text-sm text-white/55">
                Fictional disaster-readiness training simulator. 100% client-side execution with no
                network dependencies or backend transmission.
              </p>
            </div>

            <div>
              <div className="mb-3 text-xs uppercase tracking-wider text-white/40">Sections</div>
              <ul className="space-y-2 text-sm text-white/70">
                <li>
                  <button onClick={() => scrollToSection('home')} className="hover:text-white cursor-pointer">
                    Overview
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('architecture')} className="hover:text-white cursor-pointer">
                    3D Twin
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('protocol')} className="hover:text-white cursor-pointer">
                    Evaluated Data
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="mb-3 text-xs uppercase tracking-wider text-white/40">
                Collected Fields
              </div>
              <ul className="space-y-2 font-telemetry text-xs text-white/60">
                <li>initialResponseTimeSeconds</li>
                <li>inspectedObjectIds</li>
                <li>authorityCompliance</li>
                <li>decisionHistory</li>
              </ul>
            </div>

            <div>
              <div className="mb-3 text-xs uppercase tracking-wider text-white/40">Safety Notice</div>
              <p className="text-sm text-white/60">
                Training only — not a live emergency tool. Single runs do not scientifically
                diagnose personality traits.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-white/45 sm:flex-row">
            <span>AFTERMATH · Disaster Readiness Training Simulator</span>
            <span>The purpose of training is to make your next decision better.</span>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-6 z-0 select-none text-center text-[6rem] font-bold leading-none text-white/[0.05] sm:text-[10rem] lg:text-[13rem]"
        >
          AFTERMATH
        </div>
      </footer>

      {/* 10) FULL-SCREEN DARK NAV MENU OVERLAY */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={isMotionDisabled ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={isMotionDisabled ? undefined : { opacity: 0 }}
            transition={isMotionDisabled ? { duration: 0 } : { duration: 0.28 }}
            className="fixed inset-0 z-[115] flex flex-col bg-[#0a0a0a] text-white"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Menu"
          >
            <div className="shell flex w-full items-center justify-between px-5 py-5 sm:px-8 sm:py-6">
              <div className="flex items-center gap-2 text-lg font-semibold">
                <LogoMark className="h-5 w-5 text-[#cf8047]" />
                <span>AFTERMATH</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  startScroll();
                }}
                className="inline-flex items-center gap-2 rounded-[0.875rem] border border-white/15 px-4 py-2 text-xs font-medium uppercase tracking-wider text-white/75 hover:border-white/40 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            <nav className="shell flex w-full flex-1 flex-col justify-center px-5 sm:px-8">
              <ul className="space-y-1">
                {[
                  { label: 'Overview', action: () => scrollToSection('home') },
                  { label: '3D Structural Twin', action: () => scrollToSection('architecture') },
                  { label: 'Evaluated Test Data', action: () => scrollToSection('protocol') },
                  { label: 'Sector FL-07 Elevation', action: () => scrollToSection('elevation') },
                  {
                    label: 'Begin Simulation',
                    action: () => {
                      setMenuOpen(false);
                      startScroll();
                      startSimulation();
                    },
                  },
                ].map((item, idx) => (
                  <motion.li
                    key={item.label}
                    initial={isMotionDisabled ? false : { opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={
                      isMotionDisabled
                        ? { duration: 0 }
                        : { duration: 0.35, delay: 0.06 + idx * 0.045, ease: [0.22, 1, 0.36, 1] }
                    }
                  >
                    <button
                      type="button"
                      onClick={item.action}
                      className="group flex w-full items-baseline gap-4 py-2 text-left text-4xl font-semibold tracking-[-0.02em] sm:text-6xl cursor-pointer"
                    >
                      <span className="font-telemetry text-base font-normal text-white/30 transition-colors group-hover:text-[#cf8047]">
                        0{idx + 1}
                      </span>
                      <span className="text-white/75 transition-all duration-200 group-hover:translate-x-2 group-hover:text-white">
                        {item.label}
                      </span>
                    </button>
                  </motion.li>
                ))}
              </ul>
            </nav>

            <div className="shell flex w-full flex-col justify-between gap-3 border-t border-white/10 px-5 py-6 text-xs uppercase tracking-wider text-white/45 sm:flex-row sm:px-8">
              <span>Local time — {clock.time}</span>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  startScroll();
                  startSimulation();
                }}
                className="text-white/75 hover:text-white hover:underline cursor-pointer"
              >
                Launch training simulation →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
