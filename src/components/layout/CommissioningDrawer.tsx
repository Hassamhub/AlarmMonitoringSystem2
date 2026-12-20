import React, { useState } from 'react';
import {
  Check,
  Play,
  RotateCcw,
  Volume2,
  Wifi,
  WifiOff,
  X,
  AlertTriangle,
} from 'lucide-react';
import { AlarmType } from '../../data/alarms';
import { VesselCategory } from '../../data/thresholds';
import { ScreenNumber } from '../../data/vessels';
import { SOUND_IDENTITIES } from '../../services/audio/audioConfig';
import { alarmAudioEngine } from '../../services/audio/audioEngine';
import { useMonitoringStore } from '../../store/monitoringStore';

interface CommissioningDrawerProps {
  screen: ScreenNumber;
}

const ALARM_TYPES: AlarmType[] = [
  'RPM LOW',
  'RPM HIGH',
  'TEMPERATURE LOW',
  'TEMPERATURE HIGH',
  'MIXING TIME DEVIATION',
  'COMMUNICATION FAILURE',
  'GENERAL PROCESS ALARM',
];

export const CommissioningDrawer: React.FC<CommissioningDrawerProps> = ({
  screen,
}) => {
  const open = useMonitoringStore((s) => s.commissioningDrawerOpen);
  const setOpen = useMonitoringStore((s) => s.setCommissioningDrawerOpen);
  const vessels = useMonitoringStore((s) => s.vessels);
  const alarms = useMonitoringStore((s) => s.alarms);
  const systemLink = useMonitoringStore((s) => s.systemLink);
  const simulationRunning = useMonitoringStore((s) => s.simulationRunning);

  const toggleSimulation = useMonitoringStore((s) => s.toggleSimulation);
  const acknowledgeAlarm = useMonitoringStore((s) => s.acknowledgeAlarm);
  const acknowledgeAllForScreen = useMonitoringStore(
    (s) => s.acknowledgeAllForScreen
  );
  const recoverAlarm = useMonitoringStore((s) => s.recoverAlarm);
  const triggerSimulatedAlarm = useMonitoringStore(
    (s) => s.triggerSimulatedAlarm
  );
  const toggleVesselComm = useMonitoringStore((s) => s.toggleVesselComm);
  const togglePlcConnection = useMonitoringStore((s) => s.togglePlcConnection);
  const toggleDatabaseConnection = useMonitoringStore(
    (s) => s.toggleDatabaseConnection
  );

  const [selectedVesselId, setSelectedVesselId] = useState<string>(
    vessels[0]?.id ?? 'MV-01'
  );
  const [selectedAlarmType, setSelectedAlarmType] =
    useState<AlarmType>('TEMPERATURE HIGH');

  if (!open) return null;

  const openAlarms = alarms.filter((a) => a.lifecycleState !== 'cleared');

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#183B56]/40">
      <div className="w-[30rem] max-w-full bg-white h-full border-l border-[#DCE4E9] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#183B56] text-white shrink-0">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider">
              Engineering & Audio Commissioning
            </h2>
            <p className="text-xs text-white/70">
              Local speaker zone preview and simulation controls
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-xs hover:bg-white/10"
            aria-label="Close commissioning panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5 text-sm">
          {/* Audio Zone Preview */}
          <section className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#315F7D] border-b border-[#DCE4E9] pb-1">
              Four Category Audio Identities (PC Speaker Zone {screen})
            </h3>
            <p className="text-xs text-[#687987]">
              Browser Web Audio preview for operator recognition training. Production
              deployment routes each zone through the local Compact PC audio service.
            </p>
            <div className="grid grid-cols-1 gap-2">
              {(['manufacturing', 'service', 'storage', 'sugar'] as VesselCategory[]).map(
                (cat) => {
                  const profile = SOUND_IDENTITIES[cat];
                  return (
                    <div
                      key={cat}
                      className="flex items-center justify-between border border-[#DCE4E9] rounded-xs px-3 py-2 bg-[#F8FAFC]"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#183B56]">
                          {profile.name}
                        </div>
                        <div className="text-[0.7rem] text-[#687987]">
                          {profile.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void alarmAudioEngine.previewCategoryTone(cat)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#183B56] text-white text-xs font-semibold rounded-xs hover:bg-[#315F7D] transition-colors"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Play
                      </button>
                    </div>
                  );
                }
              )}
            </div>
          </section>

          {/* Alarm Lifecycle Testing */}
          <section className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between border-b border-[#DCE4E9] pb-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#315F7D]">
                Alarm Lifecycle Controls
              </h3>
              <button
                type="button"
                onClick={() => acknowledgeAllForScreen(screen)}
                className="text-xs font-semibold text-[#183B56] hover:underline"
              >
                Acknowledge Screen 0{screen}
              </button>
            </div>

            <div className="flex flex-col gap-2 max-h-56 overflow-y-auto">
              {openAlarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className="flex items-center justify-between gap-2 border border-[#DCE4E9] px-3 py-2 rounded-xs bg-white"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#183B56] truncate">
                      {alarm.vesselName}
                    </div>
                    <div className="text-[0.7rem] font-semibold text-[#C54B4B]">
                      {alarm.alarmType} ({alarm.lifecycleState.replace('_', ' ')})
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {(alarm.lifecycleState === 'active_unack' ||
                      alarm.lifecycleState === 'recovered_unack') && (
                      <button
                        type="button"
                        onClick={() => acknowledgeAlarm(alarm.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[0.7rem] font-semibold bg-[#183B56] text-white rounded-xs hover:bg-[#315F7D]"
                      >
                        <Check className="w-3 h-3" />
                        Ack
                      </button>
                    )}
                    {(alarm.lifecycleState === 'active_unack' ||
                      alarm.lifecycleState === 'active_ack') && (
                      <button
                        type="button"
                        onClick={() => recoverAlarm(alarm.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[0.7rem] font-semibold bg-[#287A68] text-white rounded-xs hover:opacity-90"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Recover
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Inject Simulated Alarm */}
          <section className="flex flex-col gap-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#315F7D] border-b border-[#DCE4E9] pb-1">
              Trigger Condition
            </h3>
            <div className="grid grid-cols-1 gap-2">
              <select
                value={selectedVesselId}
                onChange={(e) => setSelectedVesselId(e.target.value)}
                className="border border-[#DCE4E9] rounded-xs px-2.5 py-1.5 text-xs bg-white text-[#263746]"
              >
                {vessels.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.tag} — {v.name}
                  </option>
                ))}
              </select>
              <select
                value={selectedAlarmType}
                onChange={(e) => setSelectedAlarmType(e.target.value as AlarmType)}
                className="border border-[#DCE4E9] rounded-xs px-2.5 py-1.5 text-xs bg-white text-[#263746]"
              >
                {ALARM_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() =>
                  triggerSimulatedAlarm(selectedVesselId, selectedAlarmType)
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#C54B4B] text-white text-xs font-bold rounded-xs hover:opacity-90"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                Trigger Alarm
              </button>
            </div>
          </section>

          {/* Simulation & Communication Links */}
          <section className="flex flex-col gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#315F7D] border-b border-[#DCE4E9] pb-1">
              System Links & Simulation
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={toggleSimulation}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#DCE4E9] rounded-xs text-xs font-semibold text-[#183B56] hover:bg-[#F2F5F7]"
              >
                <Play className="w-3.5 h-3.5" />
                {simulationRunning ? 'Pause Updates' : 'Resume Updates'}
              </button>

              <button
                type="button"
                onClick={() => toggleVesselComm(selectedVesselId)}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#DCE4E9] rounded-xs text-xs font-semibold text-[#183B56] hover:bg-[#F2F5F7]"
              >
                <WifiOff className="w-3.5 h-3.5" />
                Toggle Vessel Link
              </button>

              <button
                type="button"
                onClick={togglePlcConnection}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#DCE4E9] rounded-xs text-xs font-semibold text-[#183B56] hover:bg-[#F2F5F7]"
              >
                <Wifi className="w-3.5 h-3.5" />
                PLC: {systemLink.plcConnected ? 'Online' : 'Offline'}
              </button>

              <button
                type="button"
                onClick={toggleDatabaseConnection}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#DCE4E9] rounded-xs text-xs font-semibold text-[#183B56] hover:bg-[#F2F5F7]"
              >
                <Wifi className="w-3.5 h-3.5" />
                SQL DB: {systemLink.databaseConnected ? 'Online' : 'Offline'}
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
