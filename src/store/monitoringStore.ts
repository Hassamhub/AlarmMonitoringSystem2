import { create } from 'zustand';
import { AlarmRecord, AlarmType, INITIAL_ALARMS } from '../data/alarms';
import { CONFIGURABLE_THRESHOLDS, MONITORING_SERVICE_CONFIG } from '../data/thresholds';
import { INITIAL_VESSELS, VesselData } from '../data/vessels';
import {
  createAlarmFromTrigger,
  evaluateVesselAlarmValues,
  stepSimulatedVessels,
} from '../data/simulation';
import { SystemLinkStatus } from '../services/monitoring/monitoringAdapter';

interface MonitoringStoreState {
  vessels: VesselData[];
  alarms: AlarmRecord[];
  systemLink: SystemLinkStatus;
  simulationRunning: boolean;
  tickCount: number;
  commissioningDrawerOpen: boolean;

  stepSimulation: () => void;
  toggleSimulation: () => void;
  setCommissioningDrawerOpen: (open: boolean) => void;

  // Alarm lifecycle actions
  acknowledgeAlarm: (alarmId: string) => void;
  acknowledgeAllForScreen: (screen: 1 | 2 | 3 | 4) => void;
  recoverAlarm: (alarmId: string) => void;
  triggerSimulatedAlarm: (vesselId: string, alarmType: AlarmType) => void;

  // Commissioning / link simulation actions
  toggleVesselComm: (vesselId: string) => void;
  togglePlcConnection: () => void;
  toggleDatabaseConnection: () => void;
}

export const useMonitoringStore = create<MonitoringStoreState>((set, get) => ({
  vessels: INITIAL_VESSELS,
  alarms: INITIAL_ALARMS,
  systemLink: {
    plcConnected: true,
    databaseConnected: true,
    databaseHost: MONITORING_SERVICE_CONFIG.sqlServerHost,
    lastSyncIso: new Date().toISOString(),
    dataFreshness: 'live',
  },
  simulationRunning: MONITORING_SERVICE_CONFIG.simulationEnabled,
  tickCount: 0,
  commissioningDrawerOpen: false,

  setCommissioningDrawerOpen: (open) => set({ commissioningDrawerOpen: open }),

  toggleSimulation: () =>
    set((state) => ({ simulationRunning: !state.simulationRunning })),

  stepSimulation: () => {
    const { simulationRunning, vessels, alarms, tickCount, systemLink } = get();
    if (!simulationRunning) return;
    if (!systemLink.plcConnected) {
      set({
        systemLink: {
          ...systemLink,
          dataFreshness: 'disconnected',
        },
      });
      return;
    }

    const nextTick = tickCount + 1;
    const elapsedSec = Math.round(MONITORING_SERVICE_CONFIG.simulationTickMs / 1000);
    const nextVessels = stepSimulatedVessels(vessels, nextTick, elapsedSec);
    const nextAlarms = evaluateVesselAlarmValues(nextVessels, alarms);

    set({
      vessels: nextVessels,
      alarms: nextAlarms,
      tickCount: nextTick,
      systemLink: {
        ...systemLink,
        lastSyncIso: new Date().toISOString(),
        dataFreshness: 'live',
      },
    });
  },

  acknowledgeAlarm: (alarmId) =>
    set((state) => {
      const nowIso = new Date().toISOString();
      const nextAlarms = state.alarms.map((alarm) => {
        if (alarm.id !== alarmId) return alarm;
        // Acknowledging an active alarm keeps it active (active_ack)
        if (alarm.lifecycleState === 'active_unack') {
          return {
            ...alarm,
            lifecycleState: 'active_ack' as const,
            acknowledgedAtIso: nowIso,
          };
        }
        // Acknowledging a recovered unack alarm transitions it to cleared in history
        if (alarm.lifecycleState === 'recovered_unack') {
          return {
            ...alarm,
            lifecycleState: 'cleared' as const,
            acknowledgedAtIso: nowIso,
          };
        }
        return alarm;
      });
      return { alarms: nextAlarms };
    }),

  acknowledgeAllForScreen: (screen) =>
    set((state) => {
      const nowIso = new Date().toISOString();
      const nextAlarms = state.alarms.map((alarm) => {
        if (screen !== 4 && alarm.assignedScreen !== screen) return alarm;
        if (alarm.lifecycleState === 'active_unack') {
          return {
            ...alarm,
            lifecycleState: 'active_ack' as const,
            acknowledgedAtIso: nowIso,
          };
        }
        if (alarm.lifecycleState === 'recovered_unack') {
          return {
            ...alarm,
            lifecycleState: 'cleared' as const,
            acknowledgedAtIso: nowIso,
          };
        }
        return alarm;
      });
      return { alarms: nextAlarms };
    }),

  recoverAlarm: (alarmId) =>
    set((state) => {
      const nowIso = new Date().toISOString();
      const target = state.alarms.find((a) => a.id === alarmId);
      if (!target) return state;

      const nextAlarms = state.alarms.filter((alarm) => alarm.id !== alarmId);

      const vesselStillHasActive = nextAlarms.some(
        (a) =>
          a.vesselId === target.vesselId &&
          (a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack')
      );

      const nextVessels = state.vessels.map((v) => {
        if (v.id !== target.vesselId) return v;
        const cfg = CONFIGURABLE_THRESHOLDS[v.category];
        if (target.alarmType === 'COMMUNICATION FAILURE') {
          return {
            ...v,
            commOk: true,
            runState: 'running' as const,
            rpm: cfg.rpmNominal,
            temperatureC: cfg.tempNominal ?? null,
            mixingTimeSec: 1240,
            heatingActive: v.thermalState === 'heating',
            coolingActive: v.thermalState === 'cooling',
            status: vesselStillHasActive ? ('alarm' as const) : ('normal' as const),
            lastUpdatedIso: nowIso,
          };
        }
        return {
          ...v,
          rpm: v.runState === 'running' ? cfg.rpmNominal : 0,
          temperatureC:
            v.temperatureC !== null && cfg.tempNominal !== undefined
              ? cfg.tempNominal
              : v.temperatureC,
          mixingTimeSec:
            target.alarmType === 'MIXING TIME DEVIATION' ? 1800 : v.mixingTimeSec,
          status: vesselStillHasActive ? ('alarm' as const) : ('normal' as const),
          lastUpdatedIso: nowIso,
        };
      });

      return { alarms: nextAlarms, vessels: nextVessels };
    }),

  triggerSimulatedAlarm: (vesselId, alarmType) =>
    set((state) => {
      const targetVessel = state.vessels.find((v) => v.id === vesselId);
      if (!targetVessel) return state;
      const cfg = CONFIGURABLE_THRESHOLDS[targetVessel.category];
      const nowIso = new Date().toISOString();

      const updatedVessels = state.vessels.map((v) => {
        if (v.id !== vesselId) return v;
        if (alarmType === 'COMMUNICATION FAILURE') {
          return {
            ...v,
            commOk: false,
            status: 'offline' as const,
            rpm: null,
            temperatureC: null,
            mixingTimeSec: null,
          };
        }
        let nextRpm = v.rpm ?? cfg.rpmNominal;
        let nextTemp = v.temperatureC;
        let nextMixing = v.mixingTimeSec ?? 1200;

        if (alarmType === 'RPM LOW') nextRpm = Math.max(8, cfg.rpmMin - 8);
        if (alarmType === 'RPM HIGH') nextRpm = cfg.rpmMax + 14;
        if (alarmType === 'TEMPERATURE LOW' && cfg.tempMin !== undefined) {
          nextTemp = Number((cfg.tempMin - 4.2).toFixed(1));
        }
        if (alarmType === 'TEMPERATURE HIGH' && cfg.tempMax !== undefined) {
          nextTemp = Number((cfg.tempMax + 4.8).toFixed(1));
        }
        if (alarmType === 'MIXING TIME DEVIATION') {
          nextMixing = cfg.mixingTimeMaxSec + 640;
        }

        return {
          ...v,
          commOk: true,
          runState: 'running' as const,
          status: 'alarm' as const,
          rpm: nextRpm,
          temperatureC: nextTemp,
          mixingTimeSec: nextMixing,
          lastUpdatedIso: nowIso,
        };
      });

      const updatedTarget = updatedVessels.find((v) => v.id === vesselId)!;
      const newAlarm = createAlarmFromTrigger(updatedTarget, alarmType);

      return {
        vessels: updatedVessels,
        alarms: [newAlarm, ...state.alarms].slice(0, 40),
      };
    }),

  toggleVesselComm: (vesselId) =>
    set((state) => {
      const target = state.vessels.find((v) => v.id === vesselId);
      if (!target) return state;

      if (target.commOk) {
        const nextVessels = state.vessels.map((v) =>
          v.id === vesselId
            ? {
                ...v,
                commOk: false,
                status: 'offline' as const,
                rpm: null,
                temperatureC: null,
                mixingTimeSec: null,
                heatingActive: false,
                coolingActive: false,
              }
            : v
        );
        const commAlarm = createAlarmFromTrigger(
          nextVessels.find((v) => v.id === vesselId)!,
          'COMMUNICATION FAILURE'
        );
        return {
          vessels: nextVessels,
          alarms: [commAlarm, ...state.alarms].slice(0, 40),
        };
      } else {
        const cfg = CONFIGURABLE_THRESHOLDS[target.category];
        const nowIso = new Date().toISOString();
        const nextVessels = state.vessels.map((v) =>
          v.id === vesselId
            ? {
                ...v,
                commOk: true,
                runState: 'running' as const,
                status: 'normal' as const,
                rpm: cfg.rpmNominal,
                temperatureC: cfg.tempNominal ?? null,
                mixingTimeSec: 940,
                heatingActive: v.thermalState === 'heating',
                coolingActive: v.thermalState === 'cooling',
                lastUpdatedIso: nowIso,
              }
            : v
        );
        const nextAlarms = state.alarms.filter(
          (a) =>
            !(
              a.vesselId === vesselId &&
              a.alarmType === 'COMMUNICATION FAILURE'
            )
        );
        return { vessels: nextVessels, alarms: nextAlarms };
      }
    }),

  togglePlcConnection: () =>
    set((state) => {
      const nextConnected = !state.systemLink.plcConnected;
      return {
        systemLink: {
          ...state.systemLink,
          plcConnected: nextConnected,
          dataFreshness: nextConnected ? 'live' : 'disconnected',
          lastSyncIso: nextConnected ? new Date().toISOString() : state.systemLink.lastSyncIso,
        },
        vessels: nextConnected
          ? INITIAL_VESSELS
          : state.vessels.map((v) => ({
              ...v,
              commOk: false,
              status: 'offline' as const,
              rpm: null,
              temperatureC: null,
              mixingTimeSec: null,
              heatingActive: false,
              coolingActive: false,
            })),
      };
    }),

  toggleDatabaseConnection: () =>
    set((state) => ({
      systemLink: {
        ...state.systemLink,
        databaseConnected: !state.systemLink.databaseConnected,
      },
    })),
}));
