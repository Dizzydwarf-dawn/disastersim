/**
 * TimerManager ensures deterministic, non-duplicating interval management
 * across React strict-mode remounts and simulation replays.
 */
export class TimerManager {
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private activeToken: symbol | null = null;
  private lastTickMs = 0;

  start(onTick: (deltaSeconds: number, nowMs: number) => void, intervalMs = 100): void {
    this.stop();
    const token = Symbol('simulation-timer');
    this.activeToken = token;
    this.lastTickMs = Date.now();

    this.intervalId = setInterval(() => {
      if (this.activeToken !== token) {
        return;
      }
      const now = Date.now();
      const deltaMs = Math.max(0, Math.min(1000, now - this.lastTickMs));
      this.lastTickMs = now;
      onTick(deltaMs / 1000, now);
    }, intervalMs);
  }

  stop(): void {
    this.activeToken = null;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.lastTickMs = 0;
  }

  isRunning(): boolean {
    return this.intervalId !== null && this.activeToken !== null;
  }
}

export const simulationTimerManager = new TimerManager();
