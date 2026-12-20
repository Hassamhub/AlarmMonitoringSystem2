import React from 'react';
import { AlertOctagon, CheckCircle2, RotateCcw } from 'lucide-react';
import { AlarmRecord } from '../../data/alarms';
import { CONFIGURABLE_THRESHOLDS } from '../../data/thresholds';
import {
  formatDurationHMS,
  formatTime24,
} from '../../services/monitoring/monitoringAdapter';
import { AlarmStatus } from './AlarmStatus';

interface AlarmRowProps {
  alarm: AlarmRecord;
  compactHistory?: boolean;
}

function getValidatedLimitText(alarm: AlarmRecord): string {
  const cfg = CONFIGURABLE_THRESHOLDS[alarm.vesselCategory];
  switch (alarm.alarmType) {
    case 'RPM LOW':
    case 'RPM HIGH':
      return `${cfg.rpmMin}–${cfg.rpmMax} RPM`;
    case 'TEMPERATURE LOW':
    case 'TEMPERATURE HIGH':
      return cfg.tempMin !== undefined && cfg.tempMax !== undefined
        ? `${cfg.tempMin}–${cfg.tempMax} °C`
        : 'In Range';
    case 'MIXING TIME DEVIATION':
      return `≤ ${formatDurationHMS(cfg.mixingTimeMaxSec)}`;
    case 'COMMUNICATION FAILURE':
      return 'PLC Link OK';
    default:
      return 'Interlock OK';
  }
}

export const AlarmRow: React.FC<AlarmRowProps> = ({
  alarm,
  compactHistory = false,
}) => {
  const isActive =
    alarm.lifecycleState === 'active_unack' ||
    alarm.lifecycleState === 'active_ack';

  if (compactHistory || alarm.lifecycleState === 'cleared') {
    return (
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-white text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#22997A] shrink-0" />
          <span className="font-mono-tabular font-bold text-[#183B56] shrink-0">
            {alarm.vesselTag}
          </span>
          <span className="font-medium text-[#475866] truncate">
            {alarm.alarmType}
          </span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="font-mono-tabular text-[0.68rem] text-[#687987]">
            {formatTime24(alarm.triggeredAtIso)}
          </span>
          <AlarmStatus lifecycleState={alarm.lifecycleState} />
        </div>
      </div>
    );
  }

  const Icon = isActive ? AlertOctagon : RotateCcw;
  const limitText = getValidatedLimitText(alarm);

  return (
    <div
      className={`px-3.5 py-2.5 flex flex-col gap-1.5 ${
        isActive ? 'bg-[#FFF8F8]' : 'bg-[#F7FAFC]'
      }`}
    >
      {/* Row 1: Vessel Identity + Status + Time */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex items-center gap-1 px-1.5 py-0.5 font-mono-tabular text-[0.76rem] font-extrabold tracking-tight leading-none text-white shrink-0 ${
              isActive ? 'bg-[#C54B4B]' : 'bg-[#315F7D]'
            }`}
          >
            <Icon className="w-3.5 h-3.5 text-white shrink-0" />
            {alarm.vesselTag}
          </span>
          <span className="text-[0.82rem] font-bold text-[#122D43] truncate">
            {alarm.vesselName}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <AlarmStatus lifecycleState={alarm.lifecycleState} />
          <span className="text-[#CBD5E1]" aria-hidden="true">
            ·
          </span>
          <span className="font-mono-tabular text-[0.74rem] font-semibold text-[#475A6A]">
            {formatTime24(alarm.triggeredAtIso)}
          </span>
        </div>
      </div>

      {/* Row 2: Fault Cause + Inline Actual vs Validated Limit */}
      <div className="flex items-baseline justify-between gap-2 pt-0.5">
        <span
          className={`text-[0.78rem] font-extrabold tracking-wide uppercase truncate ${
            isActive ? 'text-[#A62222]' : 'text-[#284E68]'
          }`}
        >
          {alarm.alarmType}
        </span>

        <div className="flex items-baseline gap-1.5 shrink-0 whitespace-nowrap">
          <span
            className={`font-mono-tabular text-[0.82rem] font-extrabold ${
              isActive ? 'text-[#B92E2E]' : 'text-[#122D43]'
            }`}
          >
            {alarm.actualValue}
          </span>
          <span className="text-[0.7rem] font-medium text-[#526577]">/</span>
          <span className="font-mono-tabular text-[0.74rem] font-semibold text-[#475A6A]">
            {limitText}
          </span>
        </div>
      </div>
    </div>
  );
};
