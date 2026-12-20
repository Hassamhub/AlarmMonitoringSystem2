import { AlarmRecord } from '../../data/alarms';
import { VesselCategory } from '../../data/thresholds';
import { ScreenNumber } from '../../data/vessels';
import { AUDIO_POLICY_CONFIG } from './audioConfig';

export interface AudioZoneRouting {
  screen: ScreenNumber;
  zoneLabel: string;
}

export const SCREEN_AUDIO_ZONES: Record<ScreenNumber, AudioZoneRouting> = {
  1: { screen: 1, zoneLabel: 'Zone 1' },
  2: { screen: 2, zoneLabel: 'Zone 2' },
  3: { screen: 3, zoneLabel: 'Zone 3' },
  4: { screen: 4, zoneLabel: 'Zone 4' },
};

/**
 * Determines which distinct vessel categories should trigger sound playback
 * for the active screen route without generating overlapping or duplicate alerts.
 */
export function resolveActiveAudioCategories(
  screen: ScreenNumber,
  alarms: AlarmRecord[]
): VesselCategory[] {
  const unackAlarms = alarms.filter((a) =>
    AUDIO_POLICY_CONFIG.stopOnAcknowledge
      ? a.lifecycleState === 'active_unack'
      : a.lifecycleState === 'active_unack' || a.lifecycleState === 'active_ack'
  );

  const scopedAlarms =
    screen === 4
      ? unackAlarms
      : unackAlarms.filter((a) => a.assignedScreen === screen);

  if (screen === 4 && AUDIO_POLICY_CONFIG.screen4CollectivePolicy === 'muted') {
    return [];
  }

  const orderedCategories: VesselCategory[] = [
    'manufacturing',
    'service',
    'storage',
    'sugar',
  ];

  const activeSet = new Set(scopedAlarms.map((a) => a.vesselCategory));
  const result = orderedCategories.filter((cat) => activeSet.has(cat));

  if (screen === 4 && AUDIO_POLICY_CONFIG.screen4CollectivePolicy === 'primary_only') {
    return result.slice(0, 1);
  }

  return result;
}
