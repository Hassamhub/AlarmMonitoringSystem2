// Replaces src/hooks/useAlarmAudio.ts: each screen plays its own uploaded file.
import { useEffect, useRef } from 'react';
import { ScreenNumber } from '../data/vessels';
import { useMonitoringStore } from '../store/monitoringStore';
import { useAudioFiles } from './useSimulation';

export function useAlarmAudio(screen: ScreenNumber) {
  const alarms = useMonitoringStore((s) => s.alarms);
  const url = useAudioFiles((s) => s.urls[screen]);
  const player = useRef<HTMLAudioElement | null>(null);

  // A new player whenever this screen's file changes.
  useEffect(() => {
    if (!url) return;
    const audio = new Audio(url);
    audio.loop = true;
    player.current = audio;
    return () => {
      audio.pause();
      player.current = null;
    };
  }, [url]);

  // Loop while this screen has an unacknowledged alarm (screen 4 = all alarms).
  useEffect(() => {
    const audio = player.current;
    if (!audio) return;
    const ringing = alarms.some(
      (a) => a.lifecycleState === 'active_unack' && (screen === 4 || a.assignedScreen === screen)
    );
    if (ringing) {
      // Retries on the next poll if the browser blocks autoplay.
      if (audio.paused) void audio.play().catch(() => {});
    } else {
      audio.pause();
      audio.currentTime = 0;
    }
  }, [alarms, screen, url]);
}
