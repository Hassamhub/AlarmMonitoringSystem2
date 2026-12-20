import React from 'react';
import { AlarmPanel } from '../components/alarms/AlarmPanel';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { TelemetryTile } from '../components/vessels/TelemetryTile';
import { useMonitoringStore } from '../store/monitoringStore';
import { PlantBay3D } from '../three/PlantBay3D';

export const Screen1: React.FC = () => {
  const vessels = useMonitoringStore((s) => s.vessels);
  const alarms = useMonitoringStore((s) => s.alarms);

  const storageAreaA = vessels.filter(
    (v) => v.assignedScreen === 1 && v.category === 'storage'
  );
  const suite2Vessels = vessels.filter(
    (v) =>
      v.assignedScreen === 1 &&
      (v.category === 'service' || v.category === 'manufacturing')
  );

  return (
    <ScreenLayout screen={1}>
      <div className="h-full min-h-0 grid grid-cols-[1.44fr_0.86fr_1.20fr] gap-4">
        {/* Left Bay: Storage Area A (Single Row of 3 Vessels: ST-01 – ST-03) */}
        <section className="flex flex-col bg-white border border-[#DCE4E9] h-full min-h-0 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 bg-[#183B56] text-white shrink-0">
            <h2 className="text-sm font-bold uppercase tracking-wider whitespace-nowrap">
              Storage Area A
            </h2>
            <span className="text-xs font-semibold text-white/75 whitespace-nowrap">
              Single-Row Storage · ST-01 – ST-03
            </span>
          </div>

          <div className="flex-[1.48] min-h-0 border-b border-[#E6ECF2]">
            <PlantBay3D key="screen1-storage" vessels={storageAreaA} mode="storage-row-3" />
          </div>

          <div className="flex-[0.82] min-h-0 grid grid-cols-3 grid-rows-1 bg-white divide-x divide-[#E6ECF2]">
            {storageAreaA.map((vessel) => (
              <TelemetryTile
                key={vessel.id}
                vessel={vessel}
                activeAlarms={alarms.filter((a) => a.vesselId === vessel.id)}
                compact
              />
            ))}
          </div>
        </section>

        {/* Center Column: Dedicated Live Alarm View */}
        <AlarmPanel
          alarms={alarms}
          screen={1}
          title="Active Alarms"
        />

        {/* Right Bay: Manufacturing Suite 2 (Separate Room) */}
        <section className="flex flex-col bg-white border border-[#DCE4E9] h-full min-h-0 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2 bg-[#183B56] text-white shrink-0">
            <h2 className="text-sm font-bold uppercase tracking-wider whitespace-nowrap">
              Manufacturing Suite 2
            </h2>
            <div className="flex items-center gap-3 text-[0.7rem] font-semibold text-white/85 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-[3px] bg-[#E04545] rounded-xs" aria-hidden="true" />
                Steam
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-[3px] bg-[#3B8AD9] rounded-xs" aria-hidden="true" />
                Cooling
              </span>
            </div>
          </div>

          <div className="flex-[1.48] min-h-0 border-b border-[#E6ECF2]">
            <PlantBay3D key="screen1-suite2" vessels={suite2Vessels} mode="suite-2" />
          </div>

          <div className="flex-[0.82] min-h-0 grid grid-cols-2 grid-rows-1 bg-white divide-x divide-[#E6ECF2]">
            {suite2Vessels.map((vessel) => (
              <TelemetryTile
                key={vessel.id}
                vessel={vessel}
                activeAlarms={alarms.filter((a) => a.vesselId === vessel.id)}
                expanded
              />
            ))}
          </div>
        </section>
      </div>
    </ScreenLayout>
  );
};
