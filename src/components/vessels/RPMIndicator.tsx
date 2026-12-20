import React from 'react';

interface RPMIndicatorProps {
  rpm: number | null;
  commOk: boolean;
  isAlarm?: boolean;
  isWarning?: boolean;
  expanded?: boolean;
  compact?: boolean;
}

export const RPMIndicator: React.FC<RPMIndicatorProps> = ({
  rpm,
  commOk,
  isAlarm = false,
  isWarning = false,
  expanded = false,
  compact = false,
}) => {
  const valueColor = !commOk
    ? 'text-[#737F8C]'
    : isAlarm
      ? 'text-[#C54B4B]'
      : isWarning
        ? 'text-[#B57B18]'
        : 'text-[#263746]';

  return (
    <div className="flex items-baseline justify-between gap-1 border-b border-[#DCE4E9] pb-1.5">
      <span
        className={`font-semibold uppercase tracking-wider text-[#687987] truncate ${
          compact ? 'text-[0.65rem]' : 'text-[0.72rem]'
        }`}
      >
        {compact ? 'Agitation' : 'Agitation Speed'}
      </span>
      <div className="flex items-baseline gap-1 shrink-0">
        <span
          className={`font-mono-tabular font-bold ${valueColor} ${
            expanded ? 'text-2xl' : compact ? 'text-base' : 'text-lg'
          }`}
        >
          {commOk && rpm !== null ? rpm : '---'}
        </span>
        <span className="text-[0.68rem] font-semibold uppercase text-[#687987]">
          RPM
        </span>
      </div>
    </div>
  );
};
