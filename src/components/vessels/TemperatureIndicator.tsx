import React from 'react';
import { Flame, Snowflake, Minus } from 'lucide-react';
import { ThermalState } from '../../data/vessels';

interface TemperatureIndicatorProps {
  temperatureC: number | null;
  thermalState: ThermalState;
  commOk: boolean;
  isAlarm?: boolean;
  isWarning?: boolean;
  expanded?: boolean;
}

export const TemperatureIndicator: React.FC<TemperatureIndicatorProps> = ({
  temperatureC,
  thermalState,
  commOk,
  isAlarm = false,
  isWarning = false,
  expanded = false,
}) => {
  const valueColor = !commOk
    ? 'text-[#737F8C]'
    : isAlarm
      ? 'text-[#C54B4B]'
      : isWarning
        ? 'text-[#B57B18]'
        : 'text-[#263746]';

  const thermalText =
    !commOk || thermalState === 'off'
      ? null
      : thermalState === 'heating'
        ? { label: 'HEAT', color: 'text-[#B57B18]', Icon: Flame }
        : thermalState === 'cooling'
          ? { label: 'COOL', color: 'text-[#315F7D]', Icon: Snowflake }
          : { label: 'HOLD', color: 'text-[#287A68]', Icon: Minus };

  return (
    <div className="flex items-baseline justify-between border-b border-[#DCE4E9] pb-1.5">
      <div className="flex items-center gap-2">
        <span className="text-[0.72rem] font-semibold uppercase tracking-wider text-[#687987]">
          Temperature
        </span>
        {thermalText && (
          <span
            className={`inline-flex items-center gap-0.5 text-[0.65rem] font-bold tracking-wider ${thermalText.color}`}
          >
            <thermalText.Icon className="w-3 h-3" />
            {thermalText.label}
          </span>
        )}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span
          className={`font-mono-tabular font-bold ${valueColor} ${
            expanded ? 'text-2xl' : 'text-lg'
          }`}
        >
          {commOk && temperatureC !== null ? temperatureC.toFixed(1) : '---'}
        </span>
        <span className="text-[0.7rem] font-semibold text-[#687987]">°C</span>
      </div>
    </div>
  );
};
