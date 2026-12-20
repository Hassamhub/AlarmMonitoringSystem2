import { useEffect, useState } from 'react';
import { ScreenNumber } from '../data/vessels';
import { alarmAudioEngine, AudioReadinessState } from '../services/audio/audioEngine';
import { resolveActiveAudioCategories } from '../services/audio/audioZones';
import { useMonitoringStore } from '../store/monitoringStore';

export function useAlarmAudio(screen: ScreenNumber) {
  const alarms = useMonitoringStore((s) => s.alarms);
  const [readiness, setReadiness] = useState<AudioReadinessState>(() =>
    alarmAudioEngine.getReadiness()
  );

  useEffect(() => {
    return alarmAudioEngine.subscribe(setReadiness);
  }, []);

  // Unlock audio automatically on first user gesture anywhere in the browser
  useEffect(() => {
    const handleGesture = () => {
      void alarmAudioEngine.unlock();
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, []);

  // Sync active categories without restarting audio on unrelated store ticks
  useEffect(() => {
    const activeCategories = resolveActiveAudioCategories(screen, alarms);
    alarmAudioEngine.syncActiveCategories(activeCategories);
  }, [screen, alarms]);

  return {
    readiness,
    unlockAudio: () => alarmAudioEngine.unlock(),
    toggleMute: () => alarmAudioEngine.setMuted(!alarmAudioEngine.getIsMuted()),
    isMuted: readiness === 'muted',
  };
}
