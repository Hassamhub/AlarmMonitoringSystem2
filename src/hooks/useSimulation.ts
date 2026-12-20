// Replaces src/hooks/useSimulation.ts: same export name, now polls the real API.
import { useEffect } from 'react';
import { create } from 'zustand';
import { AlarmRecord } from '../data/alarms';
import { INITIAL_VESSELS, VesselData } from '../data/vessels';
import { useMonitoringStore } from '../store/monitoringStore';

export const useAudioFiles = create<{ urls: Record<number, string> }>(() => ({ urls: {} }));

const tag = (id: string) => `${id.slice(0, 2)}-${id.slice(2)}`; // MV01 -> MV-01
const offline = (v: VesselData): VesselData => ({
  ...v, commOk: false, status: 'offline', runState: 'idle', thermalState: 'off',
  heatingActive: false, coolingActive: false,
  rpm: null, temperatureC: null, mixingTimeSec: null, secondaryValue: null,
  operatorName: null, productName: null,
});

// Never show the demo values.
useMonitoringStore.setState({ vessels: INITIAL_VESSELS.map(offline), alarms: [] });

async function poll() {
  try {
    const res = await fetch('/api/snapshot', { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();

    const alarms: AlarmRecord[] = data.alarms.flatMap((a: any) => {
      const v = INITIAL_VESSELS.find((x) => x.id === tag(a.VesselId));
      return v ? [{
        id: String(a.AlarmId), vesselId: v.id, vesselTag: v.tag, vesselName: v.name,
        vesselCategory: v.category, assignedScreen: v.assignedScreen, alarmType: a.AlarmType,
        parameter: a.AlarmType, actualValue: a.ActualValue, lifecycleState: a.State,
        triggeredAtIso: a.TriggeredAtUtc,
      }] : [];
    });

    const vessels = INITIAL_VESSELS.map((v): VesselData => {
      const id = v.id.replace('-', '');
      const value = (cpp: number): number | null =>
        data.readings.find((r: any) => r.VesselId === id && r.CppId === cpp)?.Value ?? null;
      const rpm = value(1), temperatureC = value(2), mixingTimeSec = value(3);
      if (rpm === null && temperatureC === null && mixingTimeSec === null) return offline(v);
      const valve = data.vessels.find((x: any) => x.VesselId === id);
      const operatorName = data.zones.find((z: any) => z.ZoneId === valve?.ZoneId)?.OperatorName ?? null;
      const productName = valve?.ProductName ?? null;
      const steam = Boolean(valve?.SteamValveOpen), cooling = Boolean(valve?.CoolingValveOpen);
      return {
        ...v, commOk: true, rpm, temperatureC, mixingTimeSec, secondaryValue: null,
        operatorName, productName,
        runState: rpm !== null && rpm > 0 ? 'running' : 'idle',
        heatingActive: steam, coolingActive: cooling,
        thermalState: steam ? 'heating' : cooling ? 'cooling' : 'off',
        status: alarms.some((a) => a.vesselId === v.id) ? 'alarm' : 'normal',
        lastUpdatedIso: new Date().toISOString(),
      };
    });

    useAudioFiles.setState({
      urls: Object.fromEntries(data.audio.filter((a: any) => a.FileName)
        .map((a: any) => [a.ScreenNo, `/audio/${a.FileName}?v=${encodeURIComponent(a.UpdatedAtUtc)}`])),
    });
    useMonitoringStore.setState((s) => ({
      vessels, alarms,
      systemLink: { ...s.systemLink, plcConnected: true, databaseConnected: true,
        dataFreshness: 'live', lastSyncIso: new Date().toISOString() },
    }));
  } catch {
    useMonitoringStore.setState((s) => ({
      vessels: s.vessels.map(offline),
      systemLink: { ...s.systemLink, plcConnected: false, databaseConnected: false, dataFreshness: 'disconnected' },
    }));
  }
}

const POLL_MS = 1_000; // screens refresh every second

export function useSimulation() {
  useEffect(() => {
    let timer: number;
    let stopped = false;
    const loop = async () => {
      await poll();
      if (!stopped) timer = window.setTimeout(loop, POLL_MS);
    };
    void loop();
    return () => { stopped = true; window.clearTimeout(timer); };
  }, []);
}
