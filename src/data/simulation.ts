import { AlarmRecord, AlarmType } from './alarms';
import { CONFIGURABLE_THRESHOLDS } from './thresholds';
import { VesselData } from './vessels';
import { formatDurationHMS } from '../services/monitoring/monitoringAdapter';

/**
 * Advances simulated vessel parameters smoothly without randomizing away from
 * deterministic realistic operating profiles.
 */
export function stepSimulatedVessels(
  vessels: VesselData[],
  tickCount: number,
  elapsedSec: number
): VesselData[] {
  const nowIso = new Date().toISOString();

  return vessels.map((vessel, idx) => {
    if (!vessel.commOk) {
      // Never fabricate live values for disconnected vessels
      return {
        ...vessel,
        rpm: null,
        temperatureC: null,
        mixingTimeSec: null,
        secondaryValue: null,
        heatingActive: false,
        coolingActive: false,
        status: 'offline',
      };
    }

    if (vessel.runState === 'idle') {
      return {
        ...vessel,
        rpm: 0,
        heatingActive: false,
        coolingActive: false,
        lastUpdatedIso: nowIso,
      };
    }

    const cfg = CONFIGURABLE_THRESHOLDS[vessel.category];
    const wave = Math.sin((tickCount + idx * 1.7) * 0.45);
    const smallJitter = Math.round(wave * 2);

    // Keep intentional alarm vessels in realistic alarm state unless user/scenario recovers them
    let nextRpm = vessel.rpm ?? cfg.rpmNominal;
    if (vessel.id === 'ST-03' && vessel.status === 'alarm') {
      nextRpm = 14 + Math.round(Math.sin(tickCount * 0.4) * 1);
    } else if (vessel.id === 'SV-02' && vessel.status === 'alarm') {
      nextRpm = 167 + Math.round(Math.cos(tickCount * 0.5) * 2);
    } else {
      const targetRpm = vessel.rpm ?? cfg.rpmNominal;
      nextRpm = Math.max(10, Math.round(targetRpm + smallJitter * 0.5));
      // Gentle mean reversion toward safe nominal if not intentionally in alarm
      if (vessel.status === 'normal') {
        nextRpm = Math.round(nextRpm * 0.85 + (cfg.rpmNominal + smallJitter) * 0.15);
      }
    }

    let nextTemp = vessel.temperatureC;
    if (nextTemp !== null) {
      if (vessel.id === 'MV-01' && vessel.status === 'alarm') {
        nextTemp = Number((79.1 + Math.sin(tickCount * 0.35) * 0.4).toFixed(1));
      } else if (vessel.thermalState === 'heating') {
        nextTemp = Number(Math.min(70, nextTemp + 0.05 + wave * 0.08).toFixed(1));
      } else if (vessel.thermalState === 'cooling') {
        nextTemp = Number(Math.max(24, nextTemp - 0.04 + wave * 0.06).toFixed(1));
      } else {
        nextTemp = Number((nextTemp + wave * 0.1).toFixed(1));
      }
    }

    const nextMixing = (vessel.mixingTimeSec ?? 0) + elapsedSec;
    const nextSecondary =
      vessel.secondaryValue !== undefined && vessel.secondaryValue !== null
        ? Math.max(20, Math.min(95, Math.round(vessel.secondaryValue + wave * 1.2)))
        : vessel.secondaryValue;

    return {
      ...vessel,
      rpm: nextRpm,
      temperatureC: nextTemp,
      mixingTimeSec: nextMixing,
      secondaryValue: nextSecondary,
      lastUpdatedIso: nowIso,
    };
  });
}

export function evaluateVesselAlarmValues(
  vessels: VesselData[],
  alarms: AlarmRecord[]
): AlarmRecord[] {
  const vesselMap = new Map(vessels.map((v) => [v.id, v]));

  return alarms
    .filter(
      (alarm) =>
        alarm.lifecycleState === 'active_unack' ||
        alarm.lifecycleState === 'active_ack'
    )
    .flatMap((alarm) => {
      const v = vesselMap.get(alarm.vesselId);
      if (!v) return [];

      const cfg = CONFIGURABLE_THRESHOLDS[v.category];

      if (alarm.alarmType === 'COMMUNICATION FAILURE') {
        if (v.commOk) return [];
        return [{ ...alarm, actualValue: 'No Response' }];
      }

      if (!v.commOk) return [];

      let stillActive = true;
      let updatedVal = alarm.actualValue;

      if (alarm.alarmType === 'RPM LOW') {
        stillActive = v.rpm !== null && v.runState === 'running' && v.rpm < cfg.rpmMin;
        updatedVal = v.rpm !== null ? `${v.rpm} RPM` : 'Unavailable';
      } else if (alarm.alarmType === 'RPM HIGH') {
        stillActive = v.rpm !== null && v.runState === 'running' && v.rpm > cfg.rpmMax;
        updatedVal = v.rpm !== null ? `${v.rpm} RPM` : 'Unavailable';
      } else if (alarm.alarmType === 'TEMPERATURE LOW') {
        stillActive =
          v.temperatureC !== null &&
          cfg.tempMin !== undefined &&
          v.temperatureC < cfg.tempMin;
        updatedVal = v.temperatureC !== null ? `${v.temperatureC.toFixed(1)} °C` : 'Unavailable';
      } else if (alarm.alarmType === 'TEMPERATURE HIGH') {
        stillActive =
          v.temperatureC !== null &&
          cfg.tempMax !== undefined &&
          v.temperatureC > cfg.tempMax;
        updatedVal = v.temperatureC !== null ? `${v.temperatureC.toFixed(1)} °C` : 'Unavailable';
      } else if (alarm.alarmType === 'MIXING TIME DEVIATION') {
        stillActive =
          v.mixingTimeSec !== null && v.mixingTimeSec > cfg.mixingTimeMaxSec;
        updatedVal = formatDurationHMS(v.mixingTimeSec);
      }

      if (!stillActive) return [];

      return [
        {
          ...alarm,
          actualValue: updatedVal,
        },
      ];
    });
}

export function createAlarmFromTrigger(
  vessel: VesselData,
  alarmType: AlarmType
): AlarmRecord {
  const id = `ALM-${Date.now().toString().slice(-5)}`;
  let parameter = 'Process';
  let actualValue = 'Fault';

  switch (alarmType) {
    case 'RPM LOW':
    case 'RPM HIGH':
      parameter = 'Agitation RPM';
      actualValue = vessel.rpm !== null ? `${vessel.rpm} RPM` : '-- RPM';
      break;
    case 'TEMPERATURE LOW':
    case 'TEMPERATURE HIGH':
      parameter = 'Temperature';
      actualValue =
        vessel.temperatureC !== null ? `${vessel.temperatureC.toFixed(1)} °C` : '-- °C';
      break;
    case 'MIXING TIME DEVIATION':
      parameter = 'Mixing Time';
      actualValue = formatDurationHMS(vessel.mixingTimeSec);
      break;
    case 'COMMUNICATION FAILURE':
      parameter = 'PLC Link';
      actualValue = 'No Response';
      break;
    case 'GENERAL PROCESS ALARM':
      parameter = 'Process Interlock';
      actualValue = 'Active';
      break;
  }

  return {
    id,
    vesselId: vessel.id,
    vesselTag: vessel.tag,
    vesselName: vessel.name,
    vesselCategory: vessel.category,
    assignedScreen: vessel.assignedScreen,
    alarmType,
    parameter,
    actualValue,
    lifecycleState: 'active_unack',
    triggeredAtIso: new Date().toISOString(),
  };
}
