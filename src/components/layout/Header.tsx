import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  WifiOff,
} from 'lucide-react';
import { useAlarmAudio } from '../../hooks/useAlarmAudio';
import { useClock } from '../../hooks/useClock';
import { ScreenNumber } from '../../data/vessels';
import { useMonitoringStore } from '../../store/monitoringStore';

interface HeaderProps {
  screen: ScreenNumber;
}

export const Header: React.FC<HeaderProps> = ({ screen }) => {
  const { dateStr, timeStr } = useClock();
  const vessels = useMonitoringStore((s) => s.vessels);
  const alarms = useMonitoringStore((s) => s.alarms);
  const systemLink = useMonitoringStore((s) => s.systemLink);

  // Keep background audio zone monitor active without header clutter
  useAlarmAudio(screen);

  const activeAlarmCount = alarms.filter(
    (a) => a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack'
  ).length;
  const hasOffline = !systemLink.plcConnected || vessels.some((v) => !v.commOk);

  const plantMode =
    activeAlarmCount > 0
      ? {
          statusText: 'ALARM',
          countText: String(activeAlarmCount),
          countSuffix: 'ACTIVE',
          frameClass:
            'border-[#E05252]/80 bg-[#0F273B] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_rgba(6,18,30,0.42)]',
          leftBgClass: 'bg-[#122D43]',
          dotClass: 'bg-[#F87171] ring-4 ring-[#EF4444]/25',
          iconClass: 'text-[#FCA5A5]',
          statusTextClass: 'text-[#FECACA]',
          rightBgClass:
            'bg-[#C53939] border-l border-[#FCA5A5]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]',
          Icon: AlertTriangle,
        }
      : hasOffline
        ? {
            statusText: 'COMM FAULT',
            countText: '',
            countSuffix: 'OFFLINE',
            frameClass:
              'border-[#E05252]/80 bg-[#0F273B] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_rgba(6,18,30,0.42)]',
            leftBgClass: 'bg-[#122D43]',
            dotClass: 'bg-[#F87171] ring-4 ring-[#EF4444]/25',
            iconClass: 'text-[#FCA5A5]',
            statusTextClass: 'text-[#FECACA]',
            rightBgClass:
              'bg-[#B83232] border-l border-[#FCA5A5]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]',
            Icon: WifiOff,
          }
        : {
            statusText: 'ALL CLEAR',
            countText: '',
            countSuffix: 'NOMINAL',
            frameClass:
              'border-[#22997A]/75 bg-[#0F273B] shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_rgba(6,18,30,0.36)]',
            leftBgClass: 'bg-[#122D43]',
            dotClass: 'bg-[#34D399] ring-4 ring-[#10B981]/20',
            iconClass: 'text-[#6EE7B7]',
            statusTextClass: 'text-[#A7F3D0]',
            rightBgClass:
              'bg-[#1E8268] border-l border-[#6EE7B7]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]',
            Icon: CheckCircle2,
          };

  return (
    <header className="h-[3.9rem] bg-[#183B56] text-white border-b-2 border-[#315F7D] px-5 flex items-center justify-between gap-6 shrink-0 select-none pointer-events-none">
      {/* Left: Official GSK Logo + System Title */}
      <div className="flex items-center gap-4 min-w-0 shrink-0">
        <div className="bg-white px-3.5 py-1.5 rounded-xs flex items-center justify-center h-[2.85rem] shrink-0 shadow-xs">
          <img
            src="/assets/gsk-logo.png"
            alt="GSK"
            referrerPolicy="no-referrer"
            className="h-[1.95rem] w-auto object-contain block"
          />
        </div>

        <div className="flex flex-col justify-center leading-none">
          <h1 className="text-[1.18rem] font-bold tracking-tight text-white whitespace-nowrap leading-tight">
            GSK CPP Plant Monitoring
          </h1>
          <span className="mt-0.5 text-[0.7rem] font-medium tracking-[0.06em] text-white/75 whitespace-nowrap leading-none">
            Powered by SmartLink
          </span>
        </div>
      </div>

      {/* Center: Segmented Industrial SCADA Plant Status Module (Read-Only) */}
      <div className="flex items-center shrink-0">
        <div
          className={`inline-flex items-stretch rounded-[4px] border overflow-hidden whitespace-nowrap ${plantMode.frameClass}`}
        >
          <div className={`flex items-center gap-2.5 px-3.5 py-1.5 ${plantMode.leftBgClass}`}>
            <span className={`w-2 h-2 rounded-full shrink-0 ${plantMode.dotClass}`} aria-hidden="true" />
            <plantMode.Icon className={`w-4 h-4 shrink-0 ${plantMode.iconClass}`} />
            <div className="flex items-baseline gap-1.5">
              <span className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-white/85">
                PLANT STATUS
              </span>
              <span className={`text-[0.8rem] font-extrabold uppercase tracking-wider ${plantMode.statusTextClass}`}>
                {plantMode.statusText}
              </span>
            </div>
          </div>

          <div className={`flex items-baseline gap-1.5 px-3.5 py-1.5 ${plantMode.rightBgClass}`}>
            {plantMode.countText && (
              <span className="font-mono-tabular text-base font-extrabold leading-none text-white">
                {plantMode.countText}
              </span>
            )}
            <span className="text-[0.72rem] font-extrabold uppercase tracking-[0.08em] text-white">
              {plantMode.countSuffix}
            </span>
          </div>
        </div>
      </div>

      {/* Right: Live Date & Time */}
      <div className="flex items-center shrink-0">
        <div className="flex items-baseline gap-2.5 whitespace-nowrap">
          <span className="text-[0.82rem] font-medium text-white/88 font-mono-tabular">
            {dateStr}
          </span>
          <span className="text-lg font-bold text-white font-mono-tabular tracking-wider">
            {timeStr}
          </span>
        </div>
      </div>
    </header>
  );
};
