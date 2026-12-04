import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, AlertTriangle, CheckCircle2, MinusCircle, ChevronDown } from 'lucide-react';
import type { DecisionRecord } from '../types/simulation';
import { THEME_LABELS } from '../engine/decisionEngine';

interface IncidentTimelineProps {
  decisions: DecisionRecord[];
  selectedDecisionId?: string | null;
  onSelectDecision?: (decisionId: string) => void;
  calmMode?: boolean;
}

export const IncidentTimeline: React.FC<IncidentTimelineProps> = ({
  decisions,
  selectedDecisionId = null,
  onSelectDecision,
  calmMode = false,
}) => {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  if (decisions.length === 0) {
    return (
      <div className="rounded-[1.25rem] border border-[#e6e5e2] bg-[#f1f0ee] p-6 text-sm text-[#111111]/70">
        No decision records were logged in this session.
      </div>
    );
  }

  const toggleExpand = (id: string) => {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    onSelectDecision?.(id);
  };

  return (
    <div className="relative space-y-4">
      {decisions.map((decision, idx) => {
        const isLast = idx === decisions.length - 1;
        const isSelected = selectedDecisionId === decision.decisionId;
        const isExpanded = !collapsedIds[decision.decisionId];

        const badgeStyle = decision.isProactiveSafetyAction
          ? 'bg-[#0a0a0a] text-white'
          : 'border border-[#b15f2c]/40 bg-[#b15f2c]/10 text-[#b15f2c]';

        return (
          <div
            key={decision.decisionId}
            id={`decision-${decision.decisionId}`}
            className="relative flex gap-4"
          >
            {/* Vertical Timeline Spine */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => toggleExpand(decision.decisionId)}
                aria-label={`Select step ${idx + 1}: ${decision.selectedOptionLabel}`}
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-telemetry text-xs cursor-pointer ${
                  isSelected
                    ? 'border-[#b15f2c] bg-[#b15f2c] text-white'
                    : decision.isProactiveSafetyAction
                      ? 'border-[#0a0a0a] bg-[#0a0a0a] text-white'
                      : 'border-[#b15f2c] bg-[#f1f0ee] text-[#b15f2c]'
                }`}
              >
                {decision.isProtocolDeviation ? (
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : decision.isProactiveSafetyAction ? (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
              {!isLast && <div className="w-px flex-1 bg-[#e6e5e2]" aria-hidden="true" />}
            </div>

            {/* Interactive Chronological Record Card */}
            <div
              className={`mb-2 flex-1 rounded-[1.25rem] border bg-white p-5 ${
                isSelected
                  ? 'border-[#b15f2c] shadow-sm'
                  : 'border-[#e6e5e2] hover:border-[#111111]/25'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleExpand(decision.decisionId)}
                aria-expanded={isExpanded}
                className="flex w-full flex-wrap items-center justify-between gap-2 border-b border-[#e6e5e2] pb-3 text-left cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-telemetry text-xs font-semibold text-[#b15f2c]">
                    T+{decision.elapsedScenarioSeconds.toFixed(1)}s
                  </span>
                  <span className="text-[11px] font-telemetry uppercase tracking-wider text-[#111111]/55">
                    · {decision.phase.replace(/_/g, ' ')}
                  </span>
                  <span
                    className={`rounded-full px-3 py-0.5 text-[10px] font-telemetry uppercase tracking-wider ${badgeStyle}`}
                  >
                    {THEME_LABELS[decision.behaviouralTheme]}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-telemetry text-xs text-[#111111]/60">
                    <Clock className="h-3 w-3 text-[#b15f2c]" aria-hidden="true" />
                    Latency: {decision.responseLatencySeconds.toFixed(1)}s
                    {decision.timedOut ? ' (Timed Out)' : ''}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#111111]/55 transition-transform duration-200 ${
                      isExpanded ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              <div className="mt-3.5 grid gap-4 md:grid-cols-2">
                <div>
                  <div className="text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#8d8d8d]">
                    WHAT YOU KNEW
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#111111]/80">
                    {decision.whatUserKnew}
                  </p>
                </div>
                <div>
                  <div className="text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#8d8d8d]">
                    YOUR DECISION
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#111111]">
                    {decision.selectedOptionLabel}
                  </p>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {isExpanded && (
                  <motion.div
                    initial={calmMode ? false : { opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={calmMode ? undefined : { opacity: 0, height: 0 }}
                    transition={
                      calmMode
                        ? { duration: 0 }
                        : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="overflow-hidden"
                  >
                    <div className="mt-4 rounded-[0.875rem] bg-[#f1f0ee] p-3.5">
                      <div className="text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#b15f2c]">
                        WHY IT MATTERED &amp; CONDITIONAL CONSEQUENCE
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#111111]/85">
                        {decision.finalEducationalExplanation}
                      </p>
                      <p className="mt-1.5 text-xs italic text-[#111111]/65">
                        Conditional Analysis: {decision.consequenceSummary}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        );
      })}
    </div>
  );
};
