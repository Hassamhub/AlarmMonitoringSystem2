import React from 'react';
import { AlarmRecord } from '../../data/alarms';
import { VesselData } from '../../data/vessels';
import { formatDurationHMS } from '../../services/monitoring/monitoringAdapter';
import { VesselStatusIndicator } from '../vessels/VesselStatusIndicator';
import { VesselSVG } from '../vessels/VesselSVG';

interface OverviewVesselTileProps {
  vessel: VesselData;
  activeAlarms: AlarmRecord[];
}

export const OverviewVesselTile: React.FC<OverviewVesselTileProps> = ({
  vessel,
  activeAlarms,
}) => {
  const primaryAlarm = activeAlarms.find(
    (a) =>
      a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack'
  );

  const frameStyle = !vessel.commOk
    ? 'border-[#737F8C] bg-[#F8FAFB]'
    : vessel.status === 'alarm'
      ? 'border-[#C54B4B] bg-[#FFFBFB] animate-alarm-border'
      : 'border-[#DCE4E9] bg-white';

  const hasTemp =
    vessel.category === 'manufacturing' ||
    vessel.category === 'service' ||
    vessel.category === 'sugar';

  return (
    <div
      className={`border rounded-xs p-2.5 flex flex-col justify-between gap-1.5 min-h-0 overflow-hidden ${frameStyle}`}
    >
      {/* Top Line: Tag + Name + Status */}
      <div className="flex items-center justify-between gap-1.5 border-b border-[#DCE4E9] pb-1">
        <div className="flex items-baseline gap-1.5 min-w-0">
          <span className="font-mono-tabular text-[0.7rem] font-bold text-[#315F7D] shrink-0">
            {vessel.tag}
          </span>
          <span className="text-xs font-bold text-[#183B56] truncate">
            {vessel.shortName}
          </span>
        </div>
        <VesselStatusIndicator
          status={vessel.status}
          runState={vessel.runState}
          commOk={vessel.commOk}
          compact
        />
      </div>

      {/* Body: Crisp Miniature SVG + Key Process Values */}
      <div className="flex-1 min-h-0 grid grid-cols-[0.65fr_1.35fr] gap-2 items-center">
        <div className="flex items-center justify-center h-full min-h-0">
          <VesselSVG
            category={vessel.category}
            runState={vessel.runState}
            thermalState={vessel.thermalState}
            status={vessel.status}
            commOk={vessel.commOk}
            compact
            className="w-full max-w-[4.2rem] max-h-full h-auto"
          />
        </div>

        <div className="flex flex-col gap-1 text-xs min-w-0">
          <div className="flex items-baseline justify-between">
            <span className="text-[0.65rem] font-semibold uppercase text-[#687987]">
              RPM
            </span>
            <span
              className={`font-mono-tabular font-bold ${
                !vessel.commOk
                  ? 'text-[#737F8C]'
                  : vessel.status === 'alarm'
                    ? 'text-[#C54B4B]'
                    : 'text-[#263746]'
              }`}
            >
              {vessel.commOk && vessel.rpm !== null ? `${vessel.rpm}` : '---'}
            </span>
          </div>

          {hasTemp && (
            <div className="flex items-baseline justify-between">
              <span className="text-[0.65rem] font-semibold uppercase text-[#687987]">
                Temp
              </span>
              <span
                className={`font-mono-tabular font-bold ${
                  !vessel.commOk
                    ? 'text-[#737F8C]'
                    : vessel.status === 'alarm'
                      ? 'text-[#C54B4B]'
                      : 'text-[#263746]'
                }`}
              >
                {vessel.commOk && vessel.temperatureC !== null
                  ? `${vessel.temperatureC.toFixed(1)} °C`
                  : '---'}
              </span>
            </div>
          )}

          <div className="flex items-baseline justify-between">
            <span className="text-[0.65rem] font-semibold uppercase text-[#687987]">
              Mix
            </span>
            <span className="font-mono-tabular font-semibold text-[#263746]">
              {vessel.commOk ? formatDurationHMS(vessel.mixingTimeSec) : '--:--:--'}
            </span>
          </div>
        </div>
      </div>

      {/* Explicit Abnormal Notice Line when Active */}
      {(primaryAlarm || !vessel.commOk) && (
        <div
          className={`text-[0.65rem] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-xs truncate ${
            !vessel.commOk ? 'bg-[#EEF1F4] text-[#4E5A65]' : 'bg-[#C54B4B] text-white'
          }`}
        >
          {!vessel.commOk ? 'COMM FAILURE' : primaryAlarm?.alarmType ?? 'ALARM'}
        </div>
      )}
    </div>
  );
};
