import React from 'react';
import { AlertOctagon, WifiOff } from 'lucide-react';
import { AlarmType } from '../../data/alarms';

interface AlarmIndicatorProps {
  alarmType?: AlarmType;
  commOk: boolean;
  compact?: boolean;
}

export const AlarmIndicator: React.FC<AlarmIndicatorProps> = ({
  alarmType,
  commOk,
  compact = false,
}) => {
  const pad = compact ? 'px-3 py-1.5' : 'px-3.5 py-1.5';

  if (!commOk) {
    return (
      <div className={`flex items-center justify-between gap-1.5 ${pad} bg-[#E8EEF2] text-[#3B4A57]`}>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[0.72rem] font-bold tracking-wider uppercase">
            COMM FAILURE
          </span>
        </span>
      </div>
    );
  }

  if (alarmType) {
    return (
      <div className={`flex items-center justify-between gap-1.5 ${pad} bg-[#C54B4B] text-white`}>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <AlertOctagon className="w-3.5 h-3.5 shrink-0 text-white" />
          <span className="text-[0.72rem] font-bold tracking-wider uppercase">
            {alarmType}
          </span>
        </span>
        <span className="font-mono-tabular text-[0.66rem] font-bold tracking-wider uppercase text-white/95 whitespace-nowrap">
          ALARM
        </span>
      </div>
    );
  }

  return null;
};
