import { useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { useSimulationStore } from './store/simulationStore';
import { useCalmMode } from './hooks/useCalmMode';
import { Landing } from './pages/Landing';
import { Simulation } from './pages/Simulation';
import { IncidentReport } from './pages/IncidentReport';

export function App() {
  const view = useSimulationStore((s) => s.view);
  const { isMotionDisabled } = useCalmMode();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  const pageTransition = isMotionDisabled
    ? { duration: 0 }
    : { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <MotionConfig reducedMotion={isMotionDisabled ? 'always' : 'user'}>
      <AnimatePresence mode="wait">
        <motion.div
          key={view}
          initial={isMotionDisabled ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={isMotionDisabled ? undefined : { opacity: 0, y: -6 }}
          transition={pageTransition}
          className="min-h-screen"
        >
          {view === 'landing' && <Landing />}
          {view === 'simulation' && <Simulation />}
          {view === 'report' && <IncidentReport />}
        </motion.div>
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
