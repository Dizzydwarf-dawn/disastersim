import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, CheckSquare } from 'lucide-react';
import type {
  DecisionOption,
  InteractiveObject,
  SceneLocation,
  SimulationPhase,
} from '../types/simulation';

interface DecisionPanelProps {
  phase: SimulationPhase;
  situationBrief: string;
  options: DecisionOption[];
  interactiveObjects: InteractiveObject[];
  selectedObjectId: string | null;
  inspectedObjectIds: string[];
  calmMode?: boolean;
  onHoverZone?: (zone: SceneLocation | null) => void;
  onSelectObject: (objectId: string) => void;
  onSelectDecision: (optionId: string) => void;
}

export const DecisionPanel: React.FC<DecisionPanelProps> = ({
  phase,
  situationBrief,
  options,
  interactiveObjects,
  selectedObjectId,
  inspectedObjectIds,
  calmMode = false,
  onHoverZone,
  onSelectObject,
  onSelectDecision,
}) => {
  const selectedObject = interactiveObjects.find((obj) => obj.id === selectedObjectId) ?? null;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const num = Number.parseInt(event.key, 10);
      if (Number.isNaN(num) || num < 1) return;

      if (phase === 'SILENCE') {
        const obj = interactiveObjects[num - 1];
        if (obj) {
          event.preventDefault();
          onSelectObject(obj.id);
        }
      } else {
        const opt = options[num - 1];
        if (opt) {
          event.preventDefault();
          onSelectDecision(opt.id);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, interactiveObjects, options, onSelectObject, onSelectDecision]);

  if (phase === 'SILENCE') {
    return (
      <div className="flex h-full flex-col justify-between gap-3">
        <div>
          <div className="mb-2 flex items-center justify-between text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#111111]/60">
            <span className="inline-flex items-center gap-2">
              <Compass className="h-3.5 w-3.5 text-[#b15f2c]" aria-hidden="true" />
              WORKPLACE OBSERVATION WINDOW
            </span>
            <span className="text-[#b15f2c]">KEYS [1–4]</span>
          </div>
          <p className="text-sm leading-relaxed text-[#111111]">
            Floor 07 North Operations Wing is quiet. A faint metallic odor drifts near Utility
            Closet 07-B while ceiling luminaire B2 flickers slightly. Surrounding colleagues remain
            at their screens.
          </p>
          <p className="mt-2 text-xs text-[#111111]/60">
            Click any floor marker on the blueprint—or select an instrument below—to initiate
            verification.
          </p>
        </div>

        <div className="space-y-2">
          {interactiveObjects.map((obj, idx) => {
            const inspected = inspectedObjectIds.includes(obj.id);
            return (
              <motion.button
                key={obj.id}
                type="button"
                whileHover={calmMode ? undefined : { x: 3 }}
                whileTap={calmMode ? undefined : { scale: 0.99 }}
                transition={calmMode ? { duration: 0 } : { duration: 0.14 }}
                onMouseEnter={() => onHoverZone?.(obj.location)}
                onMouseLeave={() => onHoverZone?.(null)}
                onFocus={() => onHoverZone?.(obj.location)}
                onBlur={() => onHoverZone?.(null)}
                onClick={() => onSelectObject(obj.id)}
                className="group flex w-full items-center justify-between rounded-[1.25rem] border border-[#e6e5e2] bg-white px-4 py-3 text-left transition-colors hover:bg-[#f1f0ee] cursor-pointer"
              >
                <div className="flex items-start gap-3 pr-2">
                  <span className="mt-0.5 rounded-full bg-[#f1f0ee] px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#111111]/65 group-hover:bg-[#0a0a0a] group-hover:text-white">
                    0{idx + 1}
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-[#111111]">{obj.label}</div>
                    <div className="mt-0.5 text-[11px] text-[#111111]/60">{obj.description}</div>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                    inspected
                      ? 'bg-[#b15f2c] text-white'
                      : 'bg-[#0a0a0a] text-white transition-transform group-hover:translate-x-[3px]'
                  }`}
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3">
      {/* Situation Brief */}
      <div className="border-b border-[#e6e5e2] pb-3">
        <div className="mb-1 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#111111]/55">
          CURRENT SITUATION
        </div>
        <p className="text-sm leading-relaxed text-[#111111]">{situationBrief}</p>
      </div>

      {/* Selected Environmental Inspection Note */}
      {selectedObject && (
        <motion.div
          key={selectedObject.id}
          initial={calmMode ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={calmMode ? { duration: 0 } : { duration: 0.2 }}
          className="rounded-[1.25rem] border border-[#e6e5e2] bg-[#f1f0ee] px-3.5 py-2.5"
          aria-live="polite"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[10px] font-telemetry uppercase tracking-wider text-[#b15f2c]">
              <CheckSquare className="h-3 w-3" aria-hidden="true" />
              {selectedObject.telemetryTag}
            </span>
            <span className="rounded-full bg-[#0a0a0a] px-2.5 py-0.5 font-telemetry text-[10px] text-white">
              {selectedObject.metricLabel}: {selectedObject.metricValue}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-[#111111]/80">
            {selectedObject.inspectionNote}
          </p>
        </motion.div>
      )}

      {/* Neutral Hover-Fill Decision Options */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#111111]/55">
          <span>SELECT RESPONSE</span>
          <span className="text-[#b15f2c]">KEYS [1–{options.length}]</span>
        </div>

        {options.map((option, index) => (
          <motion.button
            key={option.id}
            type="button"
            whileHover={calmMode ? undefined : { x: 3 }}
            whileTap={calmMode ? undefined : { scale: 0.99 }}
            transition={calmMode ? { duration: 0 } : { duration: 0.14 }}
            onMouseEnter={() => onHoverZone?.(option.focusLocation ?? null)}
            onMouseLeave={() => onHoverZone?.(null)}
            onFocus={() => onHoverZone?.(option.focusLocation ?? null)}
            onBlur={() => onHoverZone?.(null)}
            onClick={() => {
              onHoverZone?.(null);
              onSelectDecision(option.id);
            }}
            className="group flex w-full items-center justify-between gap-3 rounded-[1.25rem] border border-[#e6e5e2] bg-white px-4 py-3 text-left transition-colors hover:bg-[#f1f0ee] cursor-pointer"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 rounded-full bg-[#f1f0ee] px-2 py-0.5 font-telemetry text-[10px] font-semibold text-[#111111]/65 group-hover:bg-[#0a0a0a] group-hover:text-white">
                0{index + 1}
              </span>
              <div>
                <div className="text-[13px] font-semibold leading-snug text-[#111111]">
                  {option.label}
                </div>
                <div className="mt-0.5 text-[11px] leading-snug text-[#111111]/60">
                  {option.description}
                </div>
              </div>
            </div>
            <span
              aria-hidden="true"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0a0a0a] text-white transition-transform group-hover:translate-x-[3px]"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
};
