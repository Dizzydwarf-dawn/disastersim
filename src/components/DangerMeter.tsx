import React, { useState } from 'react';
import { Activity } from 'lucide-react';
import type { EnvironmentalConditions } from '../types/simulation';

interface DangerMeterProps {
  level: number;
  conditions?: EnvironmentalConditions;
  calmMode: boolean;
}

export const DangerMeter: React.FC<DangerMeterProps> = ({ level, conditions, calmMode }) => {
  const [showDetails, setShowDetails] = useState(false);
  const clamped = Math.min(100, Math.max(0, Math.round(level)));
  const statusLabel =
    clamped >= 70 ? 'CRITICAL' : clamped >= 40 ? 'ELEVATED' : clamped >= 20 ? 'GUARDED' : 'NOMINAL';

  const barColor =
    clamped >= 70 ? 'bg-[#b15f2c]' : clamped >= 35 ? 'bg-[#cf8047]' : 'bg-[#0a0a0a]';

  const textColor = clamped >= 35 ? 'text-[#b15f2c]' : 'text-[#111111]';

  return (
    <div
      className="relative"
      onMouseEnter={() => setShowDetails(true)}
      onMouseLeave={() => setShowDetails(false)}
    >
      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        className="w-full rounded-[0.875rem] border border-[#e6e5e2] bg-[#f1f0ee] px-3 py-2 text-left hover:border-[#111111]/30 cursor-pointer"
        role="meter"
        aria-label="Fictional Scenario Condition Index — click or hover for environmental telemetry"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped} percent — ${statusLabel}`}
      >
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-telemetry uppercase tracking-[0.12em] text-[#111111]/60">
            <Activity className="h-3 w-3 text-[#b15f2c]" aria-hidden="true" />
            CONDITION INDEX
          </span>
          <span className={`font-telemetry text-xs font-semibold tracking-wider ${textColor}`}>
            {clamped}% · {statusLabel}
          </span>
        </div>

        <div className="mt-1.5 grid grid-cols-10 gap-1" aria-hidden="true">
          {Array.from({ length: 10 }).map((_, index) => {
            const threshold = (index + 1) * 10;
            const active = clamped >= threshold - 5;
            return (
              <div
                key={index}
                className={`h-1.5 rounded-full ${active ? barColor : 'bg-[#e3e2df]'} ${
                  calmMode ? '' : 'transition-colors duration-300'
                }`}
              />
            );
          })}
        </div>
      </button>

      {showDetails && conditions && (
        <div className="absolute right-0 top-full z-30 mt-2 w-60 rounded-[1.25rem] border border-white/10 bg-[#0a0a0a] p-4 text-white shadow-xl">
          <div className="mb-2 border-b border-white/10 pb-1.5 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#cf8047]">
            SCRIPTED SECTOR TELEMETRY
          </div>
          <dl className="space-y-1.5 text-[11px] font-telemetry">
            <div className="flex justify-between">
              <dt className="text-white/55">SMOKE DENSITY</dt>
              <dd>{Math.round(conditions.smokeDensity * 100)}%</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/55">VISIBILITY</dt>
              <dd>{Math.round(conditions.visibility * 100)}%</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/55">ALARM STATUS</dt>
              <dd className="text-[#cf8047]">{conditions.alarmState.toUpperCase()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-white/55">ELEVATORS</dt>
              <dd>{conditions.elevatorLocked ? 'RECALLED / LOCKED' : 'IN SERVICE'}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
};
