import React from 'react';
import { AlarmPanel } from '../components/alarms/AlarmPanel';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { useMonitoringStore } from '../store/monitoringStore';
import { PlantBay3D } from '../three/PlantBay3D';

export const Screen4: React.FC = () => {
  const vessels = useMonitoringStore((s) => s.vessels);
  const alarms = useMonitoringStore((s) => s.alarms);

  const activeAlarmCount = alarms.filter(
    (a) => a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack'
  ).length;
  const hasActiveAlarms = activeAlarmCount > 0;

  return (
    <ScreenLayout screen={4}>
      <div className="h-full min-h-0 flex">
        <div className="flex-1 min-w-0 flex flex-col min-h-0 h-full">
          {/* Spacious Full-Stage Collective 3D Plant Overview with Floating Liquid-Crystal CPP Prisms */}
          <section className="flex-1 min-h-0 flex flex-col bg-white border border-[#DCE4E9] overflow-hidden">
            <div className="flex items-center justify-between gap-4 px-4 py-2 bg-[#183B56] text-white shrink-0">
              <h2 className="text-sm font-bold uppercase tracking-wider whitespace-nowrap">
                Collective 3D Plant Overview
              </h2>
              <div className="flex items-center gap-5 text-xs font-semibold text-white/80 whitespace-nowrap">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-[3px] bg-[#E04545] rounded-xs" aria-hidden="true" />
                    Steam
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-[3px] bg-[#3B8AD9] rounded-xs" aria-hidden="true" />
                    Cooling
                  </span>
                </div>
                <span className="text-white/40" aria-hidden="true">
                  |
                </span>
                <span>Suites 1–3 · Sugar Area · Storage Area A & B (15 Vessels)</span>
              </div>
            </div>

            <div className="flex-1 min-h-0">
              <PlantBay3D
                key="screen4-plant15"
                vessels={vessels}
                alarms={alarms}
                mode="plant-overview-15"
                fullWidth={!hasActiveAlarms}
              />
            </div>
          </section>
        </div>

        {/* Right Column: Reduced-Width Plant-Wide Alarm View (collapses to 0 width when 0 active alarms) */}
        <div
          aria-hidden={!hasActiveAlarms}
          className={`shrink-0 h-full min-h-0 overflow-hidden transition-[width,margin,opacity] duration-500 ease-in-out ${
            hasActiveAlarms
              ? 'w-[19.5rem] xl:w-[21rem] 2xl:w-[23.5rem] ml-4 opacity-100'
              : 'w-0 ml-0 opacity-0 pointer-events-none'
          }`}
        >
          <div className="w-[19.5rem] xl:w-[21rem] 2xl:w-[23.5rem] h-full min-h-0">
            <AlarmPanel
              alarms={alarms}
              screen={4}
              title="Plant-Wide Alarms"
            />
          </div>
        </div>
      </div>
    </ScreenLayout>
  );
};
