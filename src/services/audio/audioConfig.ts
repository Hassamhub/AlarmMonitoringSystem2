import { VesselCategory } from '../../data/thresholds';

export interface SoundIdentityProfile {
  id: 'A' | 'B' | 'C' | 'D';
  category: VesselCategory;
  name: string;
  description: string;
  notesHz: number[];
  noteDurationMs: number;
  noteGapMs: number;
  waveform: OscillatorType;
  gainPeak: number;
}

export const SOUND_IDENTITIES: Record<VesselCategory, SoundIdentityProfile> = {
  manufacturing: {
    id: 'A',
    category: 'manufacturing',
    name: 'Sound A — Manufacturing Vessels',
    description: 'Ascending harmonic triad chime',
    notesHz: [523.25, 659.25, 783.99, 1046.5],
    noteDurationMs: 145,
    noteGapMs: 55,
    waveform: 'triangle',
    gainPeak: 0.16,
  },
  service: {
    id: 'B',
    category: 'service',
    name: 'Sound B — Service Vessels',
    description: 'Double-pulse fifth interval tone',
    notesHz: [587.33, 880.0, 587.33, 880.0],
    noteDurationMs: 160,
    noteGapMs: 90,
    waveform: 'sine',
    gainPeak: 0.18,
  },
  storage: {
    id: 'C',
    category: 'storage',
    name: 'Sound C — Storage Vessels',
    description: 'Warm low-mid resonant cadence',
    notesHz: [349.23, 523.25, 349.23],
    noteDurationMs: 210,
    noteGapMs: 85,
    waveform: 'sine',
    gainPeak: 0.18,
  },
  sugar: {
    id: 'D',
    category: 'sugar',
    name: 'Sound D — Sugar Vessel',
    description: 'Crystalline alternating motif',
    notesHz: [783.99, 987.77, 1174.66, 987.77],
    noteDurationMs: 130,
    noteGapMs: 50,
    waveform: 'triangle',
    gainPeak: 0.15,
  },
};

export interface AudioPolicyConfig {
  cycleIntervalMs: number;
  masterVolume: number;
  stopOnAcknowledge: boolean;
  screen4CollectivePolicy: 'sequential_categories' | 'primary_only' | 'muted';
  localAudioServiceEndpoint: string;
}

/**
 * Audio configuration designed for Compact PC-driven local speaker playback.
 * In production, each Compact PC runs a local speaker service bound to its zone.
 */
export const AUDIO_POLICY_CONFIG: AudioPolicyConfig = {
  cycleIntervalMs: 3600,
  masterVolume: 0.65,
  stopOnAcknowledge: true,
  screen4CollectivePolicy: 'sequential_categories',
  localAudioServiceEndpoint: 'http://127.0.0.1:4810/api/audio-zone',
};
