import React from 'react';
import { AlertTriangle, CheckCircle2, PauseCircle, WifiOff } from 'lucide-react';
import { ProcessRunState, VesselOperationalStatus } from '../../data/vessels';

interface VesselStatusIndicatorProps {
  status: VesselOperationalStatus;
  runState: ProcessRunState;
  commOk: boolean;
  compact?: boolean;
}

export const VesselStatusIndicator: React.FC<VesselStatusIndicatorProps> = ({
  status,
  runState,
  commOk,
  compact = false,
}) => {
  if (!commOk || status === 'offline') {
    return (
      <div className="inline-flex items-center gap-1.5 text-[#52606D] font-bold tracking-wide whitespace-nowrap">
        <WifiOff className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span className={compact ? 'text-[0.74rem]' : 'text-[0.78rem]'}>OFFLINE</span>
      </div>
    );
  }

  if (status === 'alarm') {
    return (
      <div className="inline-flex items-center gap-1.5 text-[#B92E2E] font-bold tracking-wide whitespace-nowrap">
        <AlertTriangle className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span className={compact ? 'text-[0.74rem]' : 'text-[0.78rem]'}>ALARM</span>
      </div>
    );
  }

  if (runState === 'running') {
    return (
      <div className="inline-flex items-center gap-1.5 text-[#1E6A58] font-bold tracking-wide whitespace-nowrap">
        <CheckCircle2 className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        <span className={compact ? 'text-[0.74rem]' : 'text-[0.78rem]'}>RUNNING</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 text-[#475A6A] font-bold tracking-wide whitespace-nowrap">
      <PauseCircle className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
      <span className={compact ? 'text-[0.74rem]' : 'text-[0.78rem]'}>STOPPED</span>
    </div>
  );
};
