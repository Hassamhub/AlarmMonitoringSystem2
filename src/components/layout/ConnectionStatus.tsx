import React from 'react';
import { Database, Cpu, Clock } from 'lucide-react';
import { SystemLinkStatus, formatTime24 } from '../../services/monitoring/monitoringAdapter';

interface ConnectionStatusProps {
  systemLink: SystemLinkStatus;
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ systemLink }) => {
  const freshnessText =
    systemLink.dataFreshness === 'live'
      ? 'LIVE'
      : systemLink.dataFreshness === 'delayed'
        ? 'DELAYED'
        : 'OFFLINE';

  return (
    <div className="flex items-center gap-4 text-xs font-medium text-white/90 whitespace-nowrap shrink-0">
      <div className="flex items-center gap-1.5">
        <Cpu
          className={`w-3.5 h-3.5 ${
            systemLink.plcConnected ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
          }`}
        />
        <span className="text-white/70">PLC</span>
        <span
          className={`font-mono-tabular font-bold ${
            systemLink.plcConnected ? 'text-white' : 'text-[#FCA5A5]'
          }`}
        >
          {systemLink.plcConnected ? 'ONLINE' : 'OFFLINE'}
        </span>
      </div>

      <span className="text-white/25" aria-hidden="true">|</span>

      <div className="flex items-center gap-1.5">
        <Database
          className={`w-3.5 h-3.5 ${
            systemLink.databaseConnected ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
          }`}
        />
        <span className="text-white/70">DB</span>
        <span
          className={`font-mono-tabular font-bold ${
            systemLink.databaseConnected ? 'text-white' : 'text-[#FCA5A5]'
          }`}
        >
          {systemLink.databaseConnected ? 'ONLINE' : 'OFFLINE'}
        </span>
      </div>

      <span className="text-white/25" aria-hidden="true">|</span>

      <div className="flex items-center gap-1.5">
        <Clock className="w-3.5 h-3.5 text-white/70" />
        <span className="font-mono-tabular text-white/80">
          {formatTime24(systemLink.lastSyncIso)}
        </span>
        <span
          className={`font-mono-tabular text-[0.68rem] font-bold ${
            systemLink.dataFreshness === 'live' ? 'text-[#6EE7B7]' : 'text-[#FCD34D]'
          }`}
        >
          {freshnessText}
        </span>
      </div>
    </div>
  );
};
