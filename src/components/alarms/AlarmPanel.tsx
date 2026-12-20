import React from 'react';
import { Bell, CheckCircle2, ShieldAlert } from 'lucide-react';
import { AlarmRecord } from '../../data/alarms';
import { ScreenNumber } from '../../data/vessels';
import { AlarmRow } from './AlarmRow';
import { AlarmSummary } from './AlarmSummary';

interface AlarmPanelProps {
  alarms: AlarmRecord[];
  screen: ScreenNumber;
  title?: string;
}

export const AlarmPanel: React.FC<AlarmPanelProps> = ({
  alarms,
  screen,
  title = 'Active Alarms',
}) => {
  const scopedAlarms =
    screen === 4
      ? alarms
      : alarms.filter((a) => a.assignedScreen === screen);

  // Watch-only display: show ONLY live, currently active alarms.
  // Any alarm that has cleared or recovered is immediately excluded.
  const liveAlarms = [...scopedAlarms]
    .filter(
      (a) =>
        a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack'
    )
    .sort(
      (a, b) =>
        new Date(b.triggeredAtIso).getTime() -
        new Date(a.triggeredAtIso).getTime()
    );

  const activeCount = liveAlarms.length;
  const visibleLive = liveAlarms.slice(0, 12);

  return (
    <aside
      aria-label="Live Alarm Visualization Panel"
      className="flex flex-col bg-white border border-[#DCE4E9] h-full min-h-0 overflow-hidden"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#183B56] text-white shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          {activeCount > 0 ? (
            <ShieldAlert className="w-4 h-4 text-[#FCA5A5] shrink-0" />
          ) : (
            <Bell className="w-4 h-4 text-[#6EE7B7] shrink-0" />
          )}
          <h2 className="text-sm font-bold tracking-wider uppercase whitespace-nowrap">
            {title}
          </h2>
        </div>

        <span
          className={`font-mono-tabular text-[0.74rem] font-extrabold uppercase tracking-wider px-2 py-0.5 shrink-0 ${
            activeCount > 0
              ? 'bg-[#C54B4B] text-white'
              : 'bg-[#22997A] text-white'
          }`}
        >
          {activeCount > 0 ? `${activeCount} LIVE` : 'ALL CLEAR'}
        </span>
      </div>

      {/* Live Faults Strip */}
      <AlarmSummary alarms={liveAlarms} />

      {/* Current Live Faults Feed */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-white">
        <div className="flex items-center justify-between px-3.5 py-1.5 bg-[#F2F6F9] border-b border-[#DCE4E9] shrink-0">
          <span className="text-[0.72rem] font-bold uppercase tracking-wider text-[#2B3E4E]">
            Live Active Faults ({activeCount})
          </span>
          <span
            className={`font-mono-tabular text-[0.68rem] font-bold uppercase ${
              activeCount > 0 ? 'text-[#B92E2E]' : 'text-[#1E6A58]'
            }`}
          >
            {activeCount > 0 ? 'Attention Required' : 'Nominal'}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden flex flex-col divide-y divide-[#E4EBF1]">
          {visibleLive.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2 p-5 bg-[#F7FCF9] text-center">
              <CheckCircle2 className="w-8 h-8 text-[#1E8268]" />
              <div className="text-[0.82rem] font-extrabold uppercase tracking-wider text-[#155947]">
                All Process Parameters Nominal
              </div>
              <p className="text-[0.76rem] text-[#3B5F54]">
                No live alarms in this zone.
              </p>
            </div>
          ) : (
            <>
              {visibleLive.map((alarm) => (
                <AlarmRow key={alarm.id} alarm={alarm} />
              ))}
              <div className="flex-1 bg-[#FAFBFD]" />
            </>
          )}
        </div>
      </div>
    </aside>
  );
};
