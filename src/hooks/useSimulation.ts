import { useEffect } from 'react';
import { MONITORING_SERVICE_CONFIG } from '../data/thresholds';
import { useMonitoringStore } from '../store/monitoringStore';

export function useSimulation() {
  const stepSimulation = useMonitoringStore((s) => s.stepSimulation);

  useEffect(() => {
    const interval = window.setInterval(() => {
      stepSimulation();
    }, MONITORING_SERVICE_CONFIG.simulationTickMs);

    return () => window.clearInterval(interval);
  }, [stepSimulation]);
}
