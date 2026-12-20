import { VesselCategory } from './thresholds';

export type AlarmType =
  | 'RPM LOW'
  | 'RPM HIGH'
  | 'TEMPERATURE LOW'
  | 'TEMPERATURE HIGH'
  | 'MIXING TIME DEVIATION'
  | 'COMMUNICATION FAILURE'
  | 'GENERAL PROCESS ALARM';

export type AlarmLifecycleState =
  | 'active_unack'
  | 'active_ack'
  | 'recovered_unack'
  | 'cleared';

export interface AlarmRecord {
  id: string;
  vesselId: string;
  vesselTag: string;
  vesselName: string;
  vesselCategory: VesselCategory;
  assignedScreen: 1 | 2 | 3;
  alarmType: AlarmType;
  parameter: string;
  actualValue: string;
  lifecycleState: AlarmLifecycleState;
  triggeredAtIso: string;
  acknowledgedAtIso?: string;
  recoveredAtIso?: string;
}

export const INITIAL_ALARMS: AlarmRecord[] = [];
