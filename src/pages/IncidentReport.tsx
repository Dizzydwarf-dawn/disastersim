import React, { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileText,
  BookOpen,
  History,
} from 'lucide-react';
import type { BehaviouralTheme } from '../types/simulation';
import { useSimulationStore } from '../store/simulationStore';
import { useCalmMode } from '../hooks/useCalmMode';
import { CalmModeToggle } from '../components/CalmModeToggle';
import { IncidentTimeline } from '../components/IncidentTimeline';
import { IncidentPathSVG } from '../assets/illustrations/IncidentPathSVG';
import { LogoMark, PillButton, Eyebrow } from '../components/LumoraPrimitives';

export const IncidentReport: React.FC = () => {
  const assessment = useSimulationStore((s) => s.assessment);
  const decisionHistory = useSimulationStore((s) => s.decisionHistory);
  const sessionHistory = useSimulationStore((s) => s.sessionHistory);
  const sessionId = useSimulationStore((s) => s.sessionId);

  const replaySimulation = useSimulationStore((s) => s.replaySimulation);
  const exitToLanding = useSimulationStore((s) => s.exitToLanding);
  const { calmMode, isMotionDisabled, toggleCalmMode } = useCalmMode();

  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(
    decisionHistory[0]?.decisionId ?? null,
  );
  const [themeFilter, setThemeFilter] = useState<BehaviouralTheme | 'all'>('all');
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (isMotionDisabled) return;

    const lenis = new Lenis({
      lerp: 0.08,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [isMotionDisabled]);

  const handleSelectDecisionFromMap = (decisionId: string) => {
    setSelectedDecisionId(decisionId);
    const el = document.getElementById(`decision-${decisionId}`);
    if (!el) return;
    if (lenisRef.current && !isMotionDisabled) {
      lenisRef.current.scrollTo(el, { offset: -96, duration: 1.0 });
    } else {
      el.scrollIntoView({ behavior: isMotionDisabled ? 'auto' : 'smooth', block: 'center' });
    }
  };

  if (!assessment) {
    return null;
  }

  const previousRuns = sessionHistory.filter((s) => s.sessionId !== sessionId);
  const filteredDecisions =
    themeFilter === 'all'
      ? decisionHistory
      : decisionHistory.filter((d) => d.behaviouralTheme === themeFilter);

  return (
    <div className="relative min-h-screen bg-white text-[#111111]">
      {/* Sticky Report Header */}
      <header className="sticky top-0 z-20 border-b border-[#e6e5e2] bg-white/95 px-6 py-3.5 backdrop-blur-sm lg:px-10">
        <div className="shell flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <LogoMark className="h-5 w-5 text-[#b15f2c]" />
            <span className="text-lg font-semibold tracking-tight text-[#111111]">AFTERMATH</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0a0a0a] px-3 py-0.5 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#cf8047]">
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              TRAINING SIMULATION · INCIDENT REPORT
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <CalmModeToggle calmMode={calmMode} onToggle={toggleCalmMode} compact />

            <button
              type="button"
              onClick={exitToLanding}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e6e5e2] bg-white px-4 py-2 text-xs font-medium text-[#111111]/75 hover:bg-[#f1f0ee] hover:text-[#111111] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Briefing</span>
            </button>

            <PillButton
              variant="dark"
              withArrow
              arrow="right"
              onClick={replaySimulation}
              calmMode={isMotionDisabled}
            >
              Replay Simulation
            </PillButton>
          </div>
        </div>
      </header>

      {/* Main Incident Investigation Document */}
      <main className="shell px-6 py-10 lg:px-10">
        <motion.div
          initial={isMotionDisabled ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={isMotionDisabled ? { duration: 0 } : { duration: 0.4 }}
          className="space-y-10"
        >
          {/* Editorial Report Headline */}
          <section className="border-b border-[#e6e5e2] pb-8">
            <Eyebrow>Post-Incident Behavioural Reconstruction · Meridian Tower FL-07</Eyebrow>
            <h1 className="mt-4 max-w-[20ch] text-4xl font-semibold leading-[1.05] tracking-[-0.02em] text-[#111111] sm:text-6xl">
              The emergency ended. Your decisions remain.
            </h1>
          </section>

          {/* Overall Training Outcome Dark Card */}
          <section
            aria-label="Overall Training Outcome"
            className="rounded-[2rem] bg-[#0a0a0a] p-6 text-white sm:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div className="max-w-3xl">
                <div className="flex items-center gap-2 text-xs font-telemetry uppercase tracking-[0.14em] text-white/65">
                  {assessment.attemptSuccessful ? (
                    <CheckCircle2 className="h-4 w-4 text-[#cf8047]" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-[#cf8047]" aria-hidden="true" />
                  )}
                  OVERALL TRAINING OUTCOME
                </div>
                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {assessment.outcomeTitle}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-white/75">
                  {assessment.outcomeSummary}
                </p>
                {assessment.passiveResponseClassification && (
                  <p className="mt-3 inline-block rounded-full border border-[#cf8047]/45 bg-[#cf8047]/10 px-3.5 py-1 font-telemetry text-xs text-[#cf8047]">
                    CLASSIFICATION: {assessment.passiveResponseClassification}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3">
                  <div className="text-[10px] font-telemetry uppercase tracking-wider text-white/50">
                    INITIAL LATENCY
                  </div>
                  <div className="mt-1 font-telemetry text-xl font-semibold text-white">
                    {assessment.initialResponseLatencySeconds !== null
                      ? `${assessment.initialResponseLatencySeconds.toFixed(1)}s`
                      : '15.0s'}
                  </div>
                </div>
                <div className="rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3">
                  <div className="text-[10px] font-telemetry uppercase tracking-wider text-white/50">
                    TOTAL DURATION
                  </div>
                  <div className="mt-1 font-telemetry text-xl font-semibold text-white">
                    {assessment.totalElapsedSeconds.toFixed(1)}s
                  </div>
                </div>
                <div className="rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3">
                  <div className="text-[10px] font-telemetry uppercase tracking-wider text-white/50">
                    MISSED CUES
                  </div>
                  <div className="mt-1 font-telemetry text-xl font-semibold text-[#cf8047]">
                    {assessment.missedOpportunities.length}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Two-Column Analysis & Interactive Theme Breakdown */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-[1.25rem] border border-[#e6e5e2] bg-[#f1f0ee] p-6">
                <div className="text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#b15f2c]">
                  AUTHORITY-BIAS ASSESSMENT
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#111111]/85">
                  {assessment.authorityBiasExplanation}
                </p>
              </div>

              <div className="rounded-[1.25rem] border border-[#e6e5e2] bg-[#f1f0ee] p-6">
                <div className="text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#b15f2c]">
                  DELAYED DECISION &amp; LATENCY ANALYSIS
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[#111111]/85">
                  {assessment.delayedDecisionAnalysis}
                </p>
              </div>

              <div className="rounded-[1.25rem] border border-[#e6e5e2] bg-white p-6">
                <div className="text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#b15f2c]">
                  MISSED OPPORTUNITIES
                </div>
                {assessment.missedOpportunities.length === 0 ? (
                  <p className="mt-2 text-sm text-[#111111]/75">
                    No major verification or egress opportunities were missed in this run.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#111111]/80">
                    {assessment.missedOpportunities.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-telemetry text-[#b15f2c]">—</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Interactive Behavioural Theme Observations */}
            <div className="rounded-[1.25rem] border border-[#e6e5e2] bg-white p-6 lg:col-span-6">
              <div className="mb-4 flex items-center justify-between border-b border-[#e6e5e2] pb-3">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#b15f2c]">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  BEHAVIOURAL THEME OBSERVATIONS
                </span>
                <button
                  type="button"
                  onClick={() => setThemeFilter('all')}
                  className="font-telemetry text-[10px] text-[#111111]/60 hover:text-[#b15f2c] cursor-pointer"
                >
                  {themeFilter === 'all' ? `ALL (${decisionHistory.length})` : 'CLEAR FILTER ×'}
                </button>
              </div>

              <div className="space-y-2.5">
                {assessment.themeAnalyses.map((item) => {
                  const pct =
                    decisionHistory.length > 0
                      ? Math.round((item.occurrences / decisionHistory.length) * 100)
                      : 0;
                  const isFiltered = themeFilter === item.theme;
                  return (
                    <button
                      key={item.theme}
                      type="button"
                      onClick={() =>
                        setThemeFilter((prev) => (prev === item.theme ? 'all' : item.theme))
                      }
                      className={`w-full rounded-[0.875rem] border p-3 text-left transition-colors cursor-pointer ${
                        isFiltered
                          ? 'border-[#b15f2c] bg-[#f1f0ee]'
                          : 'border-transparent hover:bg-[#f1f0ee]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#111111]">{item.label}</span>
                        <span className="font-telemetry text-[#111111]/60">
                          {item.occurrences} {item.occurrences === 1 ? 'INSTANCE' : 'INSTANCES'}
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#e3e2df]"
                        aria-hidden="true"
                      >
                        <div
                          className={`h-full rounded-full ${
                            item.theme === 'personal_responsibility'
                              ? 'bg-[#0a0a0a]'
                              : 'bg-[#b15f2c]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-[#111111]/65">
                        {item.summary}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Interactive Chronological Decision Reconstruction */}
          <section aria-label="Chronological Decision Timeline">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#e6e5e2] pb-3">
              <h2 className="text-3xl font-semibold tracking-[-0.02em] text-[#111111]">
                Chronological Decision Timeline
              </h2>
              <span className="font-telemetry text-[11px] uppercase tracking-wider text-[#8d8d8d]">
                WHAT YOU KNEW · WHAT YOU SELECTED · WHY IT MATTERED
              </span>
            </div>

            <div className="mb-6 rounded-[2rem] bg-[#0a0a0a] p-4 text-white">
              <div className="mb-2 flex items-center justify-between px-2 text-[10px] font-telemetry uppercase tracking-[0.14em] text-white/55">
                <span>FLOOR 07 ARCHITECTURAL RECONSTRUCTION &amp; LATENCY PROFILE</span>
                <span className="text-[#cf8047]">CLICK STEPS TO INSPECT</span>
              </div>
              <IncidentPathSVG
                decisions={decisionHistory}
                inactivityFailure={assessment.inactivityFailure}
                selectedDecisionId={selectedDecisionId}
                onSelectDecision={handleSelectDecisionFromMap}
              />
            </div>

            <IncidentTimeline
              decisions={filteredDecisions}
              selectedDecisionId={selectedDecisionId}
              onSelectDecision={setSelectedDecisionId}
              calmMode={isMotionDisabled}
            />
          </section>

          {/* Recognized Public Safety Principles */}
          <section className="rounded-[2rem] border border-[#e6e5e2] bg-[#f1f0ee] p-6 sm:p-8">
            <div className="flex items-center gap-2 text-[10px] font-telemetry uppercase tracking-[0.16em] text-[#b15f2c]">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              RECOGNIZED PUBLIC SAFETY PRINCIPLES (DISTINGUISHED FROM FICTIONAL DIALOGUE)
            </div>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
              {assessment.recommendedPrinciples.map((principle, idx) => (
                <li
                  key={idx}
                  className="rounded-[1.25rem] border border-[#e6e5e2] bg-white p-4 text-xs leading-relaxed text-[#111111]/85"
                >
                  <span className="mr-2 font-telemetry font-semibold text-[#b15f2c]">
                    0{idx + 1}.
                  </span>
                  {principle}
                </li>
              ))}
            </ul>
          </section>

          {/* Session History Comparison */}
          {previousRuns.length > 0 && (
            <section className="rounded-[1.25rem] border border-[#e6e5e2] bg-white p-6">
              <div className="mb-3 flex items-center gap-2 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#b15f2c]">
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                SESSION COMPARISON · PREVIOUS LOCAL ATTEMPTS
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#e6e5e2] font-telemetry text-[10px] uppercase tracking-wider text-[#8d8d8d]">
                      <th className="py-2 pr-4">Attempt Outcome</th>
                      <th className="py-2 pr-4">Initial Latency</th>
                      <th className="py-2 pr-4">Duration</th>
                      <th className="py-2 pr-4">Authority Bias</th>
                      <th className="py-2">Proactive Steps</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e6e5e2]">
                    {previousRuns.slice(0, 5).map((run) => (
                      <tr key={run.sessionId} className="text-[#111111]/85">
                        <td className="py-2.5 pr-4 font-medium">{run.outcomeTitle}</td>
                        <td className="py-2.5 pr-4 font-telemetry">
                          {run.initialResponseLatencySeconds !== null
                            ? `${run.initialResponseLatencySeconds.toFixed(1)}s`
                            : '15.0s'}
                        </td>
                        <td className="py-2.5 pr-4 font-telemetry">
                          {run.totalElapsedSeconds.toFixed(1)}s
                        </td>
                        <td className="py-2.5 pr-4 font-telemetry text-[#b15f2c]">
                          {run.authorityBiasDetected ? 'OBSERVED' : 'RESISTED'}
                        </td>
                        <td className="py-2.5 font-telemetry">
                          {run.proactiveActionsCount}/{run.decisionsCount}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </motion.div>
      </main>

      {/* Closing Footer */}
      <footer className="mt-10 rounded-t-[2rem] bg-[#0a0a0a] text-white">
        <div className="shell flex flex-col items-start justify-between gap-6 px-6 py-12 md:flex-row md:items-center lg:px-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              The purpose of training is to make your next decision better.
            </p>
            <p className="text-xs leading-relaxed text-white/55">
              {assessment.scientificDisclaimer}
            </p>
          </div>

          <PillButton
            variant="light"
            withArrow
            arrow="right"
            onClick={replaySimulation}
            calmMode={isMotionDisabled}
          >
            Replay Simulation
          </PillButton>
        </div>
      </footer>
    </div>
  );
};
