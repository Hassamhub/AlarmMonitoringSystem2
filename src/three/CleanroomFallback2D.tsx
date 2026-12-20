import React from 'react';
import { AlarmRecord } from '../data/alarms';
import { VesselData } from '../data/vessels';
import { VesselLiquidCrystalHud } from '../components/overview/VesselLiquidCrystalHud';
import { resolveVesselUtilityStates } from '../services/monitoring/monitoringAdapter';
import { BayLayoutMode } from './PlantBay3D';

interface CleanroomFallback2DProps {
  vessels: VesselData[];
  alarms?: AlarmRecord[];
  mode: BayLayoutMode;
}

function getVesselShortLabel(vessel: VesselData): string {
  if (vessel.category === 'manufacturing') {
    return `Suite ${vessel.suiteNumber} Manufacturing`;
  }
  if (vessel.category === 'service') {
    return `Suite ${vessel.suiteNumber} Service`;
  }
  if (vessel.category === 'sugar') return 'Sugar Area';
  const num = vessel.tag.replace(/\D/g, '');
  return `Storage ${parseInt(num, 10)}`;
}

const VesselDiagram2D: React.FC<{
  vessel: VesselData;
  alarms: AlarmRecord[];
  compact?: boolean;
  overview?: boolean;
}> = ({ vessel, alarms, compact = false, overview = false }) => {
  const isOffline = !vessel.commOk;
  const isAlarm = vessel.commOk && vessel.status === 'alarm';
  const isRunning = vessel.commOk && vessel.runState === 'running';
  const utilityStates = resolveVesselUtilityStates(vessel);
  const hasUtilityPipes = utilityStates.hasUtilityLines;

  const statusColor = isAlarm
    ? '#C54B4B'
    : isOffline
      ? '#737F8C'
      : isRunning
        ? '#22997A'
        : '#94A3B8';

  const liquidColor = isAlarm
    ? 'rgba(197, 75, 75, 0.36)'
    : isOffline
      ? 'rgba(115, 127, 140, 0.25)'
      : 'rgba(72, 152, 198, 0.42)';

  const fillHeight = !vessel.commOk ? '22%' : isRunning ? '82%' : '26%';

  return (
    <div className="flex flex-col items-center justify-end h-full min-h-0 px-1">
      {/* Floating Tag / Liquid-Crystal HUD */}
      <div className="mb-1.5 shrink-0">
        {overview ? (
          <VesselLiquidCrystalHud vessel={vessel} alarms={alarms} />
        ) : (
          <div
            className={`flex items-stretch border rounded-[3px] overflow-hidden shadow-xs ${
              isAlarm
                ? 'bg-[#B93838] text-white border-[#FCA5A5]'
                : isOffline
                  ? 'bg-[#4E5A65] text-white border-white/25'
                  : isRunning
                    ? 'bg-[#183B56] text-white border-[#22997A]/80'
                    : 'bg-[#4A5866] text-white/90 border-white/20'
            }`}
          >
            <span
              className="w-1 shrink-0"
              style={{ backgroundColor: isAlarm ? '#FFFFFF' : statusColor }}
            />
            <div className="flex items-center gap-1.5 px-2 py-[3px] whitespace-nowrap">
              <span className="font-mono-tabular text-[0.68rem] font-extrabold leading-none">
                {vessel.tag}
              </span>
              {!compact && (
                <span className="text-[0.62rem] font-medium leading-none text-white/85">
                  {getVesselShortLabel(vessel)}
                </span>
              )}
              <span
                className={`ml-0.5 px-1.5 py-[2px] rounded-[2px] text-[0.55rem] font-extrabold tracking-wider uppercase leading-none ${
                  isAlarm
                    ? 'bg-[#FFE4E4] text-[#B91C1C]'
                    : isOffline
                      ? 'bg-black/25 text-white/90'
                      : isRunning
                        ? 'bg-[#22997A] text-white'
                        : 'bg-[#334155] text-white/85'
                }`}
              >
                {isAlarm ? 'ALARM' : isOffline ? 'OFFLINE' : isRunning ? 'RUNNING' : 'STOPPED'}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Overhead Drop Pipes + Vessel Cutaway Silhouette */}
      <div
        className={`relative flex flex-col items-center ${
          overview ? 'w-[5.2rem] xl:w-[6rem]' : compact ? 'w-[6.4rem]' : 'w-[8.2rem]'
        }`}
      >
        {/* Top Utility Drop Stems + Inline Steam / Cooling Valves */}
        <div className="flex items-end justify-center gap-4 h-7 w-full">
          {hasUtilityPipes ? (
            <>
              {/* Steam Drop: Pre-Valve Solid Red -> Valve (OPEN vertical green / CLOSED horizontal slate) -> Post-Valve Blinking or Solid Red */}
              <div className="flex flex-col items-center h-7">
                <span className="w-1 h-2 bg-[#C83535]" />
                <div
                  className={`relative flex items-center justify-center w-3 h-2.5 rounded-[2px] border ${
                    utilityStates.steamOpen
                      ? 'bg-[#0F766E] border-[#34D399]'
                      : 'bg-[#334155] border-[#64748B]'
                  }`}
                >
                  <span
                    className={`block rounded-full ${
                      utilityStates.steamOpen
                        ? 'w-[2px] h-2 bg-[#34D399]'
                        : 'w-2.5 h-[2px] bg-[#CBD5E1]'
                    }`}
                  />
                </div>
                <span
                  className={`w-1 flex-1 ${
                    utilityStates.steamOpen ? 'animate-utility-blink-red' : 'bg-[#C83535]'
                  }`}
                />
              </div>

              <span className="w-2.5 h-3.5 bg-[#1D4E7A] rounded-t-xs relative">
                <span
                  className="absolute -top-2 -left-2 w-1.5 h-2 rounded-xs"
                  style={{ backgroundColor: statusColor }}
                />
              </span>

              {/* Cooling Drop: Pre-Valve Solid Blue -> Valve (OPEN vertical green / CLOSED horizontal slate) -> Post-Valve Blinking or Solid Blue */}
              <div className="flex flex-col items-center h-7">
                <span className="w-1 h-2 bg-[#226DB4]" />
                <div
                  className={`relative flex items-center justify-center w-3 h-2.5 rounded-[2px] border ${
                    utilityStates.coolingOpen
                      ? 'bg-[#0F766E] border-[#34D399]'
                      : 'bg-[#334155] border-[#64748B]'
                  }`}
                >
                  <span
                    className={`block rounded-full ${
                      utilityStates.coolingOpen
                        ? 'w-[2px] h-2 bg-[#34D399]'
                        : 'w-2.5 h-[2px] bg-[#CBD5E1]'
                    }`}
                  />
                </div>
                <span
                  className={`w-1 flex-1 ${
                    utilityStates.coolingOpen ? 'animate-utility-blink-blue' : 'bg-[#226DB4]'
                  }`}
                />
              </div>
            </>
          ) : (
            <>
              <span className="w-2.5 h-3.5 bg-[#1D4E7A] rounded-t-xs relative">
                <span
                  className="absolute -top-2 -left-2 w-1.5 h-2 rounded-xs"
                  style={{ backgroundColor: statusColor }}
                />
              </span>
              <span className="w-1 h-4 bg-[#9AA8B6]" />
            </>
          )}
        </div>

        {/* Two-Story Stainless Steel Vessel Shell */}
        <div
          className={`relative w-full rounded-t-[18px] rounded-b-[12px] border-2 flex flex-col justify-between p-1.5 shadow-sm ${
            isAlarm
              ? 'border-[#C54B4B] bg-[linear-gradient(90deg,#CBD5E1_0%,#F1F5F9_35%,#B0C0CE_100%)]'
              : 'border-[#64748B] bg-[linear-gradient(90deg,#CBD5E1_0%,#F1F5F9_35%,#B0C0CE_100%)]'
          } ${overview ? 'h-[6.4rem]' : 'h-[11.5rem]'}`}
        >
          {/* Upper Floor Inspection Window */}
          <div className="relative flex-1 bg-[#E6EFF6] border border-[#94A3B8] rounded-xs overflow-hidden flex items-center justify-center">
            <div
              className="absolute bottom-0 inset-x-0 transition-all duration-700"
              style={{ height: fillHeight, backgroundColor: liquidColor }}
            />
            <div className="w-1 h-full bg-[#475569] z-10" />
            <div
              className={`absolute w-8 h-1.5 rounded-full bg-[#334155] z-10 ${
                isRunning ? 'animate-pulse' : ''
              }`}
            />
          </div>

          {/* First-Floor Mezzanine Slab Waist Divider */}
          <div className="h-2 -mx-2 bg-[#475569] border-y border-[#94A3B8] z-20 my-1" />

          {/* Lower Ground-Floor Inspection Window */}
          <div className="relative flex-[1.25] bg-[#E6EFF6] border border-[#94A3B8] rounded-xs overflow-hidden flex items-center justify-center">
            <div
              className="absolute bottom-0 inset-x-0 transition-all duration-700"
              style={{ height: fillHeight, backgroundColor: liquidColor }}
            />
            <div className="w-1 h-full bg-[#475569] z-10" />
            <div
              className={`absolute bottom-2.5 w-9 h-1.5 rounded-full bg-[#334155] z-10 ${
                isRunning ? 'animate-pulse' : ''
              }`}
            />
          </div>
        </div>

        {/* Stanchion Legs & Floor Status Ring */}
        <div className="w-full flex justify-between px-3 h-2">
          <span className="w-1 h-full bg-[#64748B]" />
          <span className="w-1 h-full bg-[#64748B]" />
        </div>
        <div
          className="w-[86%] h-2 rounded-full border-2"
          style={{
            borderColor: statusColor,
            backgroundColor: isAlarm ? 'rgba(197,75,75,0.18)' : 'rgba(34,153,122,0.12)',
          }}
        />
      </div>
    </div>
  );
};

export const CleanroomFallback2D: React.FC<CleanroomFallback2DProps> = ({
  vessels,
  alarms = [],
  mode,
}) => {
  if (mode === 'plant-overview-15') {
    const rearVessels = vessels.filter(
      (v) =>
        v.category === 'service' ||
        v.category === 'manufacturing' ||
        v.category === 'sugar'
    );
    const frontVessels = vessels.filter((v) => v.category === 'storage');

    return (
      <div className="relative w-full h-full bg-[linear-gradient(180deg,#CFDCE7_0%,#E2EBF2_55%,#C7D5E2_100%)] p-4 flex flex-col justify-between overflow-hidden">
        {/* Rear Row: Suites 1–3 + Sugar Area */}
        <div className="relative grid grid-cols-7 gap-2 items-end flex-1 min-h-0 pt-2">
          <div className="absolute top-3 inset-x-6 h-1 bg-[#C83535]/75 pointer-events-none" />
          <div className="absolute top-5 inset-x-6 h-1 bg-[#226DB4]/75 pointer-events-none" />
          {rearVessels.map((v) => (
            <VesselDiagram2D key={v.id} vessel={v} alarms={alarms} overview />
          ))}
        </div>

        {/* Front Row: Storage ST-01 – ST-08 */}
        <div className="relative grid grid-cols-8 gap-1.5 items-end flex-1 min-h-0 pt-2 border-t border-[#B6C5D3]">
          <div className="absolute top-4 inset-x-6 h-1 bg-[#8A9AA8]/65 pointer-events-none" />
          {frontVessels.map((v) => (
            <VesselDiagram2D key={v.id} vessel={v} alarms={alarms} overview />
          ))}
        </div>
      </div>
    );
  }

  const isFourUp = vessels.length >= 4;
  const hasUtilityBay = vessels.some(
    (v) =>
      v.category === 'manufacturing' ||
      v.category === 'service' ||
      v.category === 'sugar'
  );

  return (
    <div className="relative w-full h-full bg-[linear-gradient(180deg,#CFDCE7_0%,#E5EDF4_60%,#C5D3E0_100%)] px-6 py-4 flex items-end justify-around overflow-hidden">
      {/* Overhead Cleanroom Pipe Headers */}
      {hasUtilityBay ? (
        <>
          <div className="absolute top-5 inset-x-8 h-1 bg-[#C83535]/80 pointer-events-none" />
          <div className="absolute top-7 inset-x-8 h-1 bg-[#226DB4]/80 pointer-events-none" />
        </>
      ) : (
        <div className="absolute top-6 inset-x-8 h-1 bg-[#8B9AA7]/80 pointer-events-none" />
      )}

      {vessels.map((vessel) => (
        <VesselDiagram2D
          key={vessel.id}
          vessel={vessel}
          alarms={alarms}
          compact={isFourUp}
        />
      ))}
    </div>
  );
};
