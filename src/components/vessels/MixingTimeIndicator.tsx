import React from 'react';
import { formatDurationHMS } from '../../services/monitoring/monitoringAdapter';

interface MixingTimeIndicatorProps {
  mixingTimeSec: number | null;
  commOk: boolean;
  isAlarm?: boolean;
  expanded?: boolean;
  compact?: boolean;
}

export const MixingTimeIndicator: React.FC<MixingTimeIndicatorProps> = ({
  mixingTimeSec,
  commOk,
  isAlarm = false,
  expanded = false,
  compact = false,
}) => {
  const valueColor = !commOk
    ? 'text-[#737F8C]'
    : isAlarm
      ? 'text-[#C54B4B]'
      : 'text-[#263746]';

  return (
    <div className="flex items-baseline justify-between gap-1 pb-0.5">
      <span
        className={`font-semibold uppercase tracking-wider text-[#687987] truncate ${
          compact ? 'text-[0.65rem]' : 'text-[0.72rem]'
        }`}
      >
        {compact ? 'Mix Time' : 'Mixing Time'}
      </span>
      <span
        className={`font-mono-tabular font-bold shrink-0 ${valueColor} ${
          expanded ? 'text-xl' : compact ? 'text-sm' : 'text-base'
        }`}
      >
        {commOk ? formatDurationHMS(mixingTimeSec) : '--:--:--'}
      </span>
    </div>
  );
};
