import { useEffect } from 'react';
import { simulationTimerManager } from '../engine/timerManager';
import { useSimulationStore } from '../store/simulationStore';

/**
 * Coordinates the single authoritative simulation interval.
 * Automatically stops on unmount or view change so timers never duplicate.
 */
export function useSimulationTimer(): void {
  const view = useSimulationStore((s) => s.view);
  const completionStatus = useSimulationStore((s) => s.completionStatus);
  const tickTimers = useSimulationStore((s) => s.tickTimers);

  useEffect(() => {
    if (view === 'simulation' && completionStatus === 'running') {
      simulationTimerManager.start((deltaSeconds, nowMs) => {
        tickTimers(deltaSeconds, nowMs);
      }, 100);
    } else {
      simulationTimerManager.stop();
    }

    return () => {
      simulationTimerManager.stop();
    };
  }, [view, completionStatus, tickTimers]);
}
