import React from 'react';
import { Clock } from 'lucide-react';

interface CountdownProps {
  remainingSeconds: number;
  totalSeconds: number;
  label: string;
  calmMode: boolean;
  subtle?: boolean;
}

export const Countdown: React.FC<CountdownProps> = ({
  remainingSeconds,
  totalSeconds,
  label,
  calmMode,
  subtle = false,
}) => {
  const clamped = Math.max(0, remainingSeconds);
  const progressPct =
    totalSeconds > 0 ? Math.min(100, Math.max(0, (clamped / totalSeconds) * 100)) : 0;
  const isLow = clamped <= 5 && !subtle;

  return (
    <div className="rounded-[0.875rem] border border-[#e6e5e2] bg-[#f1f0ee] px-3 py-2">
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-telemetry uppercase tracking-[0.12em] text-[#111111]/60">
          <Clock className="h-3 w-3 text-[#b15f2c]" aria-hidden="true" />
          {label}
        </span>
        <span
          className={`font-telemetry text-sm font-semibold ${
            isLow ? 'text-[#b15f2c]' : 'text-[#111111]'
          }`}
          aria-live="off"
        >
          {clamped.toFixed(1)}s
        </span>
      </div>

      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#e3e2df]" aria-hidden="true">
        {calmMode ? (
          <div
            className="h-full rounded-full bg-[#b15f2c]"
            style={{ width: `${Math.round(progressPct)}%` }}
          />
        ) : (
          <div
            className="h-full rounded-full bg-[#b15f2c] transition-[width] duration-150 ease-linear"
            style={{ width: `${progressPct}%` }}
          />
        )}
      </div>
    </div>
  );
};
