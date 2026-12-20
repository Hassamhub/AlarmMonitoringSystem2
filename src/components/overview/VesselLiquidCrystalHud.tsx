import React from 'react';
import { AlarmRecord } from '../../data/alarms';
import { CONFIGURABLE_THRESHOLDS } from '../../data/thresholds';
import { VesselData } from '../../data/vessels';
import { formatDurationHMS } from '../../services/monitoring/monitoringAdapter';

interface VesselLiquidCrystalHudProps {
  vessel: VesselData;
  alarms: AlarmRecord[];
}

function getShortFaultLabel(alarmType?: string): string {
  if (!alarmType) return 'ALARM';
  const upper = alarmType.toUpperCase();
  if (upper.includes('TEMPERATURE HIGH')) return 'TEMP HIGH';
  if (upper.includes('TEMPERATURE LOW')) return 'TEMP LOW';
  if (upper.includes('RPM HIGH')) return 'RPM HIGH';
  if (upper.includes('RPM LOW')) return 'RPM LOW';
  if (upper.includes('MIXING TIME')) return 'MIX TIME DEV';
  if (upper.includes('COMM')) return 'COMM FAIL';
  return upper;
}

export const VesselLiquidCrystalHud: React.FC<VesselLiquidCrystalHudProps> = ({
  vessel,
  alarms,
}) => {
  const activeAlarms = alarms.filter(
    (a) =>
      a.vesselId === vessel.id &&
      (a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack')
  );
  const primaryAlarm = activeAlarms[0];
  const limits = CONFIGURABLE_THRESHOLDS[vessel.category];

  const hasTemp =
    vessel.category === 'manufacturing' ||
    vessel.category === 'service' ||
    vessel.category === 'sugar';

  const isOffline = !vessel.commOk;
  const isAlarm = vessel.commOk && vessel.status === 'alarm';
  const isRunning = vessel.commOk && vessel.runState === 'running' && !isAlarm;

  const rpmBreach =
    isAlarm &&
    ((vessel.rpm !== null &&
      vessel.runState === 'running' &&
      (vessel.rpm < limits.rpmMin || vessel.rpm > limits.rpmMax)) ||
      activeAlarms.some((a) => a.alarmType.includes('RPM')));

  const tempBreach =
    isAlarm &&
    hasTemp &&
    ((vessel.temperatureC !== null &&
      limits.tempMin !== undefined &&
      limits.tempMax !== undefined &&
      (vessel.temperatureC < limits.tempMin || vessel.temperatureC > limits.tempMax)) ||
      activeAlarms.some((a) => a.alarmType.includes('Temperature')));

  const mixBreach =
    isAlarm &&
    ((vessel.mixingTimeSec !== null &&
      vessel.mixingTimeSec > limits.mixingTimeMaxSec) ||
      activeAlarms.some((a) => a.alarmType.includes('Mixing')));

  // Liquid-crystal surface styles (pure rgba layered glass gradients with consistent 1px hairline border)
  const crystalShellClass = isAlarm
    ? 'bg-[linear-gradient(155deg,rgba(255,242,242,0.92)_0%,rgba(254,218,218,0.88)_60%,rgba(252,200,200,0.92)_100%)] border border-[#DC2626] shadow-[0_0_16px_rgba(220,38,38,0.36),0_4px_12px_rgba(127,29,29,0.2),inset_0_1px_0_rgba(255,255,255,0.9)]'
    : isOffline
      ? 'bg-[linear-gradient(155deg,rgba(241,245,249,0.78)_0%,rgba(226,232,240,0.68)_100%)] border border-[#94A3B8]/55 shadow-[0_4px_10px_rgba(15,38,58,0.11),inset_0_1px_0_rgba(255,255,255,0.88)]'
      : isRunning
        ? 'bg-[linear-gradient(155deg,rgba(255,255,255,0.82)_0%,rgba(232,245,253,0.70)_55%,rgba(216,236,250,0.78)_100%)] border border-[#94A3B8]/45 shadow-[0_5px_14px_rgba(15,44,70,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]'
        : 'bg-[linear-gradient(155deg,rgba(246,249,252,0.78)_0%,rgba(229,236,243,0.68)_100%)] border border-[#94A3B8]/45 shadow-[0_4px_10px_rgba(15,38,58,0.10),inset_0_1px_0_rgba(255,255,255,0.88)]';

  const prismStripColor = isAlarm
    ? 'bg-[#DC2626]'
    : isOffline
      ? 'bg-[#64748B]'
      : isRunning
        ? 'bg-[#179976]'
        : 'bg-[#94A3B8]';

  const statusText = isAlarm
    ? { label: 'ALM', cls: 'text-[#B91C1C]' }
    : isOffline
      ? { label: 'OFF', cls: 'text-[#64748B]' }
      : isRunning
        ? { label: 'RUN', cls: 'text-[#158062]' }
        : { label: 'STOP', cls: 'text-[#64748B]' };

  const stemColor = isAlarm
    ? 'bg-[#DC2626]'
    : isRunning
      ? 'bg-[#179976]/85'
      : 'bg-[#64748B]/70';

  const cardWidthClass = hasTemp
    ? 'w-[5.5rem] lg:w-[5.95rem] xl:w-[6.5rem] 2xl:w-[7.35rem]'
    : 'w-[5.05rem] lg:w-[5.45rem] xl:w-[5.95rem] 2xl:w-[6.75rem]';

  return (
    <div className="flex flex-col items-center select-none pointer-events-none">
      {/* Liquid-Crystal Floating Telemetry Prism */}
      <div
        className={`relative ${cardWidthClass} rounded-[6px] overflow-hidden ${crystalShellClass}`}
      >
        {/* Top Luminous Prism Edge */}
        <div className={`h-[2px] w-full ${prismStripColor}`} />

        {/* Crystal Header: Tag + State */}
        <div className="flex items-center justify-between gap-1 px-1.5 pt-[3px] pb-[2px] border-b border-[#183B56]/12">
          <span
            className={`font-mono-tabular text-[0.64rem] xl:text-[0.7rem] font-extrabold tracking-tight leading-none ${
              isAlarm ? 'text-[#7F1D1D]' : 'text-[#0B2235]'
            }`}
          >
            {vessel.tag}
          </span>
          <span
            className={`text-[0.54rem] xl:text-[0.6rem] font-extrabold tracking-wider uppercase leading-none ${statusText.cls}`}
          >
            {statusText.label}
          </span>
        </div>

        {/* Product Name (non-storage vessels only: SV, MV, SG) */}
        {hasTemp && (
          <div
            title={vessel.commOk && vessel.productName ? vessel.productName : undefined}
            className={`px-1.5 py-[2px] border-b border-[#183B56]/12 text-[0.54rem] xl:text-[0.58rem] font-semibold tracking-tight leading-tight truncate ${
              isOffline
                ? 'text-[#52606D]'
                : isAlarm
                  ? 'text-[#7F1D1D]'
                  : 'text-[#18354E]'
            }`}
          >
            {vessel.commOk && vessel.productName ? vessel.productName : '---'}
          </div>
        )}

        {/* Blended CPP Readouts */}
        <div className="px-1.5 py-[3px] flex flex-col gap-[2px] leading-none">
          {hasTemp ? (
            <>
              <div className="flex items-baseline justify-between gap-0.5">
                <div
                  className={`flex items-baseline gap-0.5 px-0.5 -mx-0.5 rounded-xs ${
                    rpmBreach ? 'bg-[#DC2626]/15' : ''
                  }`}
                >
                  <span
                    className={`font-mono-tabular text-[0.66rem] xl:text-[0.72rem] font-extrabold ${
                      isOffline
                        ? 'text-[#52606D]'
                        : rpmBreach
                          ? 'text-[#B91C1C]'
                          : isRunning
                            ? 'text-[#0B2235]'
                            : 'text-[#475A6A]'
                    }`}
                  >
                    {vessel.commOk && vessel.rpm !== null ? vessel.rpm : '---'}
                  </span>
                  <span className="text-[0.49rem] xl:text-[0.53rem] font-bold uppercase text-[#3E5263]">
                    RPM
                  </span>
                </div>

                <div
                  className={`flex items-baseline px-0.5 -mx-0.5 rounded-xs ${
                    tempBreach ? 'bg-[#DC2626]/15' : ''
                  }`}
                >
                  <span
                    className={`font-mono-tabular text-[0.66rem] xl:text-[0.72rem] font-extrabold ${
                      isOffline
                        ? 'text-[#52606D]'
                        : tempBreach
                          ? 'text-[#B91C1C]'
                          : isRunning
                            ? 'text-[#0B2235]'
                            : 'text-[#475A6A]'
                    }`}
                  >
                    {vessel.commOk && vessel.temperatureC !== null
                      ? `${vessel.temperatureC.toFixed(1)}°`
                      : '---'}
                  </span>
                </div>
              </div>

              <div
                className={`flex items-center justify-between pt-[2px] border-t border-[#183B56]/10 ${
                  mixBreach ? 'bg-[#DC2626]/15 px-0.5 -mx-0.5 rounded-xs' : ''
                }`}
              >
                <span className="text-[0.49rem] xl:text-[0.53rem] font-bold uppercase tracking-wider text-[#3E5263]">
                  MIX
                </span>
                <span
                  className={`font-mono-tabular text-[0.6rem] xl:text-[0.66rem] font-bold ${
                    isOffline
                      ? 'text-[#52606D]'
                      : mixBreach
                        ? 'text-[#B91C1C]'
                        : 'text-[#122D43]'
                  }`}
                >
                  {vessel.commOk
                    ? formatDurationHMS(vessel.mixingTimeSec)
                    : '--:--:--'}
                </span>
              </div>
            </>
          ) : (
            <>
              <div
                className={`flex items-baseline justify-between gap-1 ${
                  rpmBreach ? 'bg-[#DC2626]/15 px-0.5 -mx-0.5 rounded-xs' : ''
                }`}
              >
                <span className="text-[0.49rem] xl:text-[0.53rem] font-bold uppercase tracking-wider text-[#3E5263]">
                  RPM
                </span>
                <span
                  className={`font-mono-tabular text-[0.66rem] xl:text-[0.72rem] font-extrabold ${
                    isOffline
                      ? 'text-[#52606D]'
                      : rpmBreach
                        ? 'text-[#B91C1C]'
                        : isRunning
                          ? 'text-[#0B2235]'
                          : 'text-[#475A6A]'
                  }`}
                >
                  {vessel.commOk && vessel.rpm !== null ? vessel.rpm : '---'}
                </span>
              </div>

              <div
                className={`flex items-center justify-between pt-[2px] border-t border-[#183B56]/10 ${
                  mixBreach ? 'bg-[#DC2626]/15 px-0.5 -mx-0.5 rounded-xs' : ''
                }`}
              >
                <span className="text-[0.49rem] xl:text-[0.53rem] font-bold uppercase tracking-wider text-[#3E5263]">
                  MIX
                </span>
                <span
                  className={`font-mono-tabular text-[0.6rem] xl:text-[0.66rem] font-bold ${
                    isOffline
                      ? 'text-[#52606D]'
                      : mixBreach
                        ? 'text-[#B91C1C]'
                        : 'text-[#122D43]'
                  }`}
                >
                  {vessel.commOk
                    ? formatDurationHMS(vessel.mixingTimeSec)
                    : '--:--:--'}
                </span>
              </div>
            </>
          )}
        </div>

        {/* Alarm / Comm Fault Footer Bar (appears dynamically only on fault so alarm vessels pop) */}
        {(isAlarm || isOffline) && (
          <div
            className={`px-1 py-[2px] text-center text-[0.54rem] xl:text-[0.58rem] font-extrabold uppercase tracking-wider leading-tight whitespace-nowrap ${
              isOffline ? 'bg-[#475569]/92 text-white' : 'bg-[#DC2626] text-white'
            }`}
          >
            {isOffline ? 'COMM FAIL' : getShortFaultLabel(primaryAlarm?.alarmType)}
          </div>
        )}
      </div>

      {/* Crystalline Anchor Stem pointing directly down to vessel */}
      <div className="flex flex-col items-center">
        <span className={`w-[1.5px] h-1.5 ${stemColor}`} />
        <span className={`w-1.5 h-1.5 rotate-45 -mt-0.5 ${stemColor}`} />
      </div>
    </div>
  );
};
