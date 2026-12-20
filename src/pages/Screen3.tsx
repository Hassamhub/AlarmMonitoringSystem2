import React from 'react';
import { AlarmPanel } from '../components/alarms/AlarmPanel';
import { ScreenLayout } from '../components/layout/ScreenLayout';
import { TelemetryTile } from '../components/vessels/TelemetryTile';
import { useMonitoringStore } from '../store/monitoringStore';
import { PlantBay3D } from '../three/PlantBay3D';

export const Screen3: React.FC = () => {
  const vessels = useMonitoringStore((s) => s.vessels);
  const alarms = useMonitoringStore((s) => s.alarms);

  const sugarVessel = vessels.filter(
    (v) => v.assignedScreen === 3 && v.category === 'sugar'
  );
  const storage8 = vessels.filter(
    (v) => v.assignedScreen === 3 && v.category === 'storage'
  );
  const leftBayVessels = [...sugarVessel, ...storage8];

  const suite3Vessels = vessels.filter(
    (v) =>
      v.assignedScreen === 3 &&
      (v.category === 'service' || v.category === 'manufacturing')
  );

  return (
    <ScreenLayout screen={3}>
      <div className="h-full min-h-0 grid grid-cols-[1.24fr_0.84fr_1.24fr] gap-4">
        {/* Left Bay: Sugar Area & Storage Vessel 8 */}
        <section className="flex flex-col bg-white border border-[#DCE4E9] h-full min-h-0 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2 bg-[#183B56] text-white shrink-0">
            <h2 className="text-sm font-bold uppercase tracking-wider whitespace-nowrap">
              Sugar Area & Storage 8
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
              <span className="text-white/40" aria-hidden="true">
                |
              </span>
              <span className="text-white/75">SG-01 · ST-08</span>
            </div>
          </div>

          <div className="flex-[1.48] min-h-0 border-b border-[#E6ECF2]">
            <PlantBay3D
              key="screen3-sugar-storage"
              vessels={leftBayVessels}
              mode="sugar-storage-2"
            />
          </div>

          <div className="flex-[0.82] min-h-0 grid grid-cols-2 grid-rows-1 bg-white divide-x divide-[#E6ECF2]">
            {leftBayVessels.map((vessel) => (
              <TelemetryTile
                key={vessel.id}
                vessel={vessel}
                activeAlarms={alarms.filter((a) => a.vesselId === vessel.id)}
                expanded
              />
            ))}
          </div>
        </section>

        {/* Center Column: Dedicated Live Alarm View */}
        <AlarmPanel
          alarms={alarms}
          screen={3}
          title="Active Alarms"
        />

        {/* Right Bay: Manufacturing Suite 3 */}
        <section className="flex flex-col bg-white border border-[#DCE4E9] h-full min-h-0 overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-2 bg-[#183B56] text-white shrink-0">
            <h2 className="text-sm font-bold uppercase tracking-wider whitespace-nowrap">
              Manufacturing Suite 3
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
            <PlantBay3D key="screen3-suite3" vessels={suite3Vessels} mode="suite-2" />
          </div>

          <div className="flex-[0.82] min-h-0 grid grid-cols-2 grid-rows-1 bg-white divide-x divide-[#E6ECF2]">
            {suite3Vessels.map((vessel) => (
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
