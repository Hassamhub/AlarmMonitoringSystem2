import React from 'react';
import { AlarmRecord } from '../../data/alarms';
import { VesselData } from '../../data/vessels';

interface PlantStatisticsProps {
  vessels: VesselData[];
  alarms: AlarmRecord[];
}

export const PlantStatistics: React.FC<PlantStatisticsProps> = ({
  vessels,
  alarms,
}) => {
  const totalVessels = vessels.length;
  const runningCount = vessels.filter(
    (v) => v.commOk && v.runState === 'running'
  ).length;
  const stoppedCount = vessels.filter(
    (v) => v.commOk && v.runState === 'idle'
  ).length;
  const alarmVesselCount = vessels.filter(
    (v) => v.commOk && v.status === 'alarm'
  ).length;
  const activeAlarmCount = alarms.filter(
    (a) =>
      a.lifecycleState === 'active_unack' ||
      a.lifecycleState === 'active_ack'
  ).length;
  const commOnlineCount = vessels.filter((v) => v.commOk).length;

  return (
    <section
      aria-label="Plant-wide Summary"
      className="bg-white border border-[#DCE4E9] px-4 py-2 grid grid-cols-6 gap-3 shrink-0"
    >
      <div className="flex flex-col justify-center border-r border-[#DCE4E9] pr-3">
        <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#687987] truncate">
          Total Vessels
        </span>
        <span className="font-mono-tabular text-xl font-bold text-[#183B56]">
          {totalVessels}
        </span>
      </div>

      <div className="flex flex-col justify-center border-r border-[#DCE4E9] pr-3">
        <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#687987] truncate">
          Running
        </span>
        <span className="font-mono-tabular text-xl font-bold text-[#287A68]">
          {runningCount}
        </span>
      </div>

      <div className="flex flex-col justify-center border-r border-[#DCE4E9] pr-3">
        <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#687987] truncate">
          Stopped
        </span>
        <span className="font-mono-tabular text-xl font-bold text-[#5A6B79]">
          {stoppedCount}
        </span>
      </div>

      <div className="flex flex-col justify-center border-r border-[#DCE4E9] pr-3">
        <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#687987] truncate">
          In Alarm
        </span>
        <span
          className={`font-mono-tabular text-xl font-bold ${
            alarmVesselCount > 0 ? 'text-[#C54B4B]' : 'text-[#287A68]'
          }`}
        >
          {alarmVesselCount}
        </span>
      </div>

      <div className="flex flex-col justify-center border-r border-[#DCE4E9] pr-3">
        <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#687987] truncate">
          Active Alarms
        </span>
        <span
          className={`font-mono-tabular text-xl font-bold ${
            activeAlarmCount > 0 ? 'text-[#C54B4B]' : 'text-[#287A68]'
          }`}
        >
          {activeAlarmCount}
        </span>
      </div>

      <div className="flex flex-col justify-center">
        <span className="text-[0.65rem] font-bold uppercase tracking-wider text-[#687987] truncate">
          Comm Links
        </span>
        <span
          className={`font-mono-tabular text-xl font-bold ${
            commOnlineCount === totalVessels ? 'text-[#287A68]' : 'text-[#C54B4B]'
          }`}
        >
          {commOnlineCount} / {totalVessels}
        </span>
      </div>
    </section>
  );
};
