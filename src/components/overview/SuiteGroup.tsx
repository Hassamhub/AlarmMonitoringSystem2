import React from 'react';
import { AlarmRecord } from '../../data/alarms';
import { VesselData } from '../../data/vessels';
import { OverviewVesselTile } from './OverviewVesselTile';

interface SuiteGroupProps {
  title: string;
  subtitle: string;
  vessels: VesselData[];
  alarms: AlarmRecord[];
  columns?: 1 | 2 | 4;
}

export const SuiteGroup: React.FC<SuiteGroupProps> = ({
  title,
  subtitle,
  vessels,
  alarms,
  columns = 1,
}) => {
  const gridColsClass =
    columns === 4
      ? 'grid-cols-4 grid-rows-2'
      : columns === 2
        ? 'grid-cols-2'
        : 'grid-cols-1 grid-rows-2';

  const hasAlarm = vessels.some((v) => v.status === 'alarm');

  return (
    <section className="flex flex-col bg-[#F8FAFC] border border-[#DCE4E9] rounded-sm overflow-hidden h-full min-h-0">
      <div
        className={`flex items-center justify-between px-3 py-1.5 border-b shrink-0 ${
          hasAlarm
            ? 'bg-[#FCEEEE]/60 border-[#C54B4B]/30'
            : 'bg-white border-[#DCE4E9]'
        }`}
      >
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#183B56]">
          {title}
        </h3>
        <span className="text-[0.68rem] font-semibold text-[#687987]">
          {subtitle}
        </span>
      </div>

      <div className={`flex-1 min-h-0 grid gap-2.5 p-2.5 ${gridColsClass}`}>
        {vessels.map((vessel) => (
          <OverviewVesselTile
            key={vessel.id}
            vessel={vessel}
            activeAlarms={alarms.filter((a) => a.vesselId === vessel.id)}
          />
        ))}
      </div>
    </section>
  );
};
