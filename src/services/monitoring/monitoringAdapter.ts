import { AlarmRecord } from '../../data/alarms';
import { VesselData } from '../../data/vessels';

export interface SystemLinkStatus {
  plcConnected: boolean;
  databaseConnected: boolean;
  databaseHost: string;
  lastSyncIso: string;
  dataFreshness: 'live' | 'delayed' | 'disconnected';
}

export interface MonitoringSnapshot {
  vessels: VesselData[];
  alarms: AlarmRecord[];
  systemLink: SystemLinkStatus;
}

export interface VesselUtilityValveStates {
  hasUtilityLines: boolean;
  steamOpen: boolean;
  coolingOpen: boolean;
}

/**
 * Single source of truth resolving per-vessel Steam (heating) and Cooling valve
 * states from live telemetry / PLC flags. Storage vessels never expose utility lines.
 */
export function resolveVesselUtilityStates(
  vessel: VesselData
): VesselUtilityValveStates {
  const hasUtilityLines =
    vessel.category === 'manufacturing' ||
    vessel.category === 'service' ||
    vessel.category === 'sugar';

  if (!hasUtilityLines) {
    return { hasUtilityLines: false, steamOpen: false, coolingOpen: false };
  }

  if (!vessel.commOk || vessel.runState !== 'running') {
    return { hasUtilityLines: true, steamOpen: false, coolingOpen: false };
  }

  const steamOpen =
    typeof vessel.heatingActive === 'boolean'
      ? vessel.heatingActive
      : vessel.thermalState === 'heating';
  const coolingOpen =
    typeof vessel.coolingActive === 'boolean'
      ? vessel.coolingActive
      : vessel.thermalState === 'cooling';

  return { hasUtilityLines: true, steamOpen, coolingOpen };
}

/**
 * Frontend abstraction boundary for future backend / PLC integration.
 * Direct SQL Server connections or PLC drivers must never run in the browser.
 */
export interface IMonitoringAdapter {
  readonly mode: 'simulation' | 'api';
  getInitialSnapshot(): Promise<MonitoringSnapshot>;
  acknowledgeAlarm(alarmId: string): Promise<void>;
}

export function formatDurationHMS(totalSeconds: number | null): string {
  if (totalSeconds === null || Number.isNaN(totalSeconds)) {
    return '--:--:--';
  }
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function formatTime24(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '--:--:--';
  return date.toLocaleTimeString('en-GB', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}
