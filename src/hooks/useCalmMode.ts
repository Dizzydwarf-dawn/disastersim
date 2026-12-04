import { useEffect } from 'react';
import { useSimulationStore } from '../store/simulationStore';

export function useCalmMode() {
  const calmMode = useSimulationStore((s) => s.accessibility.calmMode);
  const prefersReducedMotion = useSimulationStore((s) => s.accessibility.prefersReducedMotion);
  const toggleCalmMode = useSimulationStore((s) => s.toggleCalmMode);
  const setPrefersReducedMotion = useSimulationStore((s) => s.setPrefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [setPrefersReducedMotion]);

  useEffect(() => {
    const root = document.documentElement;
    if (calmMode) {
      root.classList.add('calm-mode');
    } else {
      root.classList.remove('calm-mode');
    }
  }, [calmMode]);

  return {
    calmMode,
    prefersReducedMotion,
    isMotionDisabled: calmMode || prefersReducedMotion,
    toggleCalmMode,
  };
}
