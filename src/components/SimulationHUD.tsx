import React from 'react';
import { LogOut, MapPin, ShieldAlert } from 'lucide-react';
import type { EnvironmentalConditions } from '../types/simulation';
import { LogoMark } from './LumoraPrimitives';
import { CalmModeToggle } from './CalmModeToggle';
import { Countdown } from './Countdown';
import { DangerMeter } from './DangerMeter';

interface SimulationHUDHeaderProps {
  phaseLabel: string;
  locationLabel: string;
  dangerLevel: number;
  conditions?: EnvironmentalConditions;
  countdownSeconds: number;
  countdownTotalSeconds: number;
  countdownLabel: string;
  calmMode: boolean;
  isSilencePhase: boolean;
  onToggleCalmMode: () => void;
  onExit: () => void;
}

export const SimulationHUD: React.FC<SimulationHUDHeaderProps> = ({
  phaseLabel,
  locationLabel,
  dangerLevel,
  conditions,
  countdownSeconds,
  countdownTotalSeconds,
  countdownLabel,
  calmMode,
  isSilencePhase,
  onToggleCalmMode,
  onExit,
}) => {
  return (
    <header className="border-b border-[#e6e5e2] bg-white px-4 py-2.5 lg:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
        {/* Left Identity & Persistent Training Simulation Indicator */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <LogoMark className="h-4 w-4 text-[#b15f2c]" />
            <span className="text-lg font-semibold tracking-tight text-[#111111]">AFTERMATH</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0a0a0a] px-2.5 py-0.5 text-[10px] font-telemetry uppercase tracking-[0.14em] text-[#cf8047]">
              <ShieldAlert className="h-3 w-3" aria-hidden="true" />
              TRAINING SIMULATION
            </span>
          </div>

          <div className="hidden h-4 w-px bg-[#e6e5e2] md:block" aria-hidden="true" />

          <div className="flex items-center gap-3 text-[11px] font-telemetry uppercase tracking-wider text-[#111111]/60">
            <span className="font-semibold text-[#111111]">{phaseLabel}</span>
            <span className="hidden items-center gap-1 sm:inline-flex">
              <MapPin className="h-3 w-3 text-[#b15f2c]" aria-hidden="true" />
              {locationLabel}
            </span>
          </div>
        </div>

        {/* Center/Right Telemetry & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-44 xl:w-52">
            <DangerMeter level={dangerLevel} conditions={conditions} calmMode={calmMode} />
          </div>

          <div className="w-36 xl:w-44">
            <Countdown
              remainingSeconds={countdownSeconds}
              totalSeconds={countdownTotalSeconds}
              label={countdownLabel}
              calmMode={calmMode}
              subtle={isSilencePhase}
            />
          </div>

          <CalmModeToggle calmMode={calmMode} onToggle={onToggleCalmMode} compact />

          <button
            type="button"
            onClick={onExit}
            aria-label="Exit Simulation and return to briefing"
            className="inline-flex items-center gap-1.5 rounded-[0.875rem] border border-[#e6e5e2] bg-white px-3 py-1.5 text-xs font-medium uppercase tracking-wider text-[#111111]/75 hover:bg-[#f1f0ee] hover:text-[#111111] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>
    </header>
  );
};
