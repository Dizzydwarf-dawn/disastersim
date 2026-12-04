import { MotionConfig } from 'framer-motion';
import { useSimulationStore } from './store/simulationStore';
import { useCalmMode } from './hooks/useCalmMode';
import { Landing } from './pages/Landing';
import { Simulation } from './pages/Simulation';
import { IncidentReport } from './pages/IncidentReport';

export function App() {
  const view = useSimulationStore((s) => s.view);
  const { isMotionDisabled } = useCalmMode();

  return (
    <MotionConfig reducedMotion={isMotionDisabled ? 'always' : 'user'}>
      {view === 'landing' && <Landing />}
      {view === 'simulation' && <Simulation />}
      {view === 'report' && <IncidentReport />}
    </MotionConfig>
  );
}

export default App;
