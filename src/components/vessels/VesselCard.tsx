import React from 'react';
import { AlarmRecord } from '../../data/alarms';
import { SUGAR_VESSEL_CONFIG } from '../../data/thresholds';
import { VesselData } from '../../data/vessels';
import { AlarmIndicator } from './AlarmIndicator';
import { MixingTimeIndicator } from './MixingTimeIndicator';
import { RPMIndicator } from './RPMIndicator';
import { TemperatureIndicator } from './TemperatureIndicator';
import { VesselStatusIndicator } from './VesselStatusIndicator';
import { VesselSVG } from './VesselSVG';

interface VesselCardProps {
  vessel: VesselData;
  activeAlarms: AlarmRecord[];
  variant?: 'standard' | 'expanded';
}

export const VesselCard: React.FC<VesselCardProps> = ({
  vessel,
  activeAlarms,
  variant = 'standard',
}) => {
  const expanded = variant === 'expanded';
  const primaryAlarm = activeAlarms.find(
    (a) =>
      a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack'
  );

  const hasRpmAlarm = activeAlarms.some(
    (a) =>
      (a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack') &&
      (a.alarmType === 'RPM LOW' || a.alarmType === 'RPM HIGH')
  );
  const hasTempAlarm = activeAlarms.some(
    (a) =>
      (a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack') &&
      (a.alarmType === 'TEMPERATURE LOW' || a.alarmType === 'TEMPERATURE HIGH')
  );
  const hasMixAlarm = activeAlarms.some(
    (a) =>
      (a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack') &&
      a.alarmType === 'MIXING TIME DEVIATION'
  );

  const borderClass = !vessel.commOk
    ? 'border-[#737F8C] bg-[#F8FAFB]'
    : vessel.status === 'alarm'
      ? 'border-[#C54B4B] animate-alarm-border bg-white'
      : 'border-[#DCE4E9] bg-white';

  const headerBg = !vessel.commOk
    ? 'bg-[#EEF1F4] border-b border-[#DCE4E9]'
    : vessel.status === 'alarm'
      ? 'bg-[#FCEEEE] border-b border-[#C54B4B]/25'
      : 'bg-[#F8FAFC] border-b border-[#DCE4E9]';

  const hasTemperature =
    vessel.category === 'manufacturing' ||
    vessel.category === 'service' ||
    vessel.category === 'sugar';

  return (
    <article
      className={`flex flex-col rounded-sm border transition-colors duration-200 overflow-hidden h-full min-h-0 ${borderClass}`}
    >
      {/* Vessel Card Header */}
      <div
        className={`flex items-center justify-between gap-2 px-3.5 py-2 shrink-0 ${headerBg}`}
      >
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="font-mono-tabular text-xs font-bold text-[#315F7D] shrink-0">
            {vessel.tag}
          </span>
          <h3
            className={`font-bold text-[#183B56] truncate ${
              expanded ? 'text-lg' : 'text-sm'
            }`}
          >
            {vessel.name}
          </h3>
        </div>
        <VesselStatusIndicator
          status={vessel.status}
          runState={vessel.runState}
          commOk={vessel.commOk}
          compact={!expanded}
        />
      </div>

      {/* Main Content Body: Vessel Graphic + Process Parameters */}
      <div
        className={`flex-1 min-h-0 grid ${
          expanded
            ? 'grid-cols-[1.05fr_1fr] gap-5 p-5 items-center'
            : 'grid-cols-[0.82fr_1.18fr] gap-3 p-3 items-center'
        }`}
      >
        {/* Custom Engineered Stainless-Steel SVG */}
        <div className="flex items-center justify-center h-full min-h-0">
          <VesselSVG
            category={vessel.category}
            runState={vessel.runState}
            thermalState={vessel.thermalState}
            status={vessel.status}
            commOk={vessel.commOk}
            compact={!expanded}
            className={
              expanded
                ? 'w-full max-w-[14rem] max-h-full h-auto'
                : 'w-full max-w-[7.5rem] max-h-full h-auto'
            }
          />
        </div>

        {/* Process Telemetry Stack (Strictly NO Tank Level) */}
        <div className="flex flex-col justify-center gap-2.5 min-w-0">
          <RPMIndicator
            rpm={vessel.rpm}
            commOk={vessel.commOk}
            isAlarm={hasRpmAlarm}
            expanded={expanded}
          />

          {hasTemperature && (
            <TemperatureIndicator
              temperatureC={vessel.temperatureC}
              thermalState={vessel.thermalState}
              commOk={vessel.commOk}
              isAlarm={hasTempAlarm}
              expanded={expanded}
            />
          )}

          <MixingTimeIndicator
            mixingTimeSec={vessel.mixingTimeSec}
            commOk={vessel.commOk}
            isAlarm={hasMixAlarm}
            expanded={expanded}
          />

          {vessel.category === 'sugar' && (
            <div className="flex items-baseline justify-between border-t border-[#DCE4E9] pt-1.5">
              <span className="text-[0.72rem] font-semibold uppercase tracking-wider text-[#687987]">
                {SUGAR_VESSEL_CONFIG.secondaryParameterLabel}
              </span>
              <div className="flex items-baseline gap-1">
                <span
                  className={`font-mono-tabular font-bold text-[#263746] ${
                    expanded ? 'text-xl' : 'text-base'
                  }`}
                >
                  {vessel.commOk && vessel.secondaryValue !== null && vessel.secondaryValue !== undefined
                    ? vessel.secondaryValue
                    : '---'}
                </span>
                <span className="text-[0.7rem] font-semibold text-[#687987]">
                  {SUGAR_VESSEL_CONFIG.secondaryParameterUnit}
                </span>
              </div>
            </div>
          )}

          {/* Explicit Alarm / Comm Loss Callout */}
          {(primaryAlarm || !vessel.commOk) && (
            <div className="pt-0.5">
              <AlarmIndicator
                alarmType={primaryAlarm?.alarmType}
                commOk={vessel.commOk}
              />
            </div>
          )}
        </div>
      </div>
    </article>
  );
};
