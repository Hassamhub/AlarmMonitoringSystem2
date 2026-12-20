import { VesselCategory } from '../../data/thresholds';
import { AUDIO_POLICY_CONFIG, SOUND_IDENTITIES } from './audioConfig';

export type AudioReadinessState = 'locked' | 'ready' | 'playing' | 'muted';

class WebAlarmAudioEngine {
  private ctx: AudioContext | null = null;
  private isMuted = false;
  private activeQueue: VesselCategory[] = [];
  private queueCursor = 0;
  private cycleTimer: number | null = null;
  private listeners = new Set<(state: AudioReadinessState) => void>();
  private lastSignature = '';
  private currentlyPlaying = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  public getReadiness(): AudioReadinessState {
    if (this.isMuted) return 'muted';
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'suspended') return 'locked';
    if (this.activeQueue.length > 0 && this.currentlyPlaying) return 'playing';
    return 'ready';
  }

  public subscribe(listener: (state: AudioReadinessState) => void): () => void {
    this.listeners.add(listener);
    listener(this.getReadiness());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const state = this.getReadiness();
    this.listeners.forEach((cb) => cb(state));
  }

  public async unlock(): Promise<AudioReadinessState> {
    const ctx = this.ensureContext();
    if (!ctx) return 'locked';
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser blocked resume until user gesture
      }
    }
    this.notify();
    if (ctx.state === 'running' && this.activeQueue.length > 0 && !this.cycleTimer) {
      this.startLoop();
    }
    return this.getReadiness();
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.currentlyPlaying = false;
    } else if (this.activeQueue.length > 0) {
      this.playNextInQueue();
    }
    this.notify();
  }

  public getIsMuted(): boolean {
    return this.isMuted;
  }

  public syncActiveCategories(categories: VesselCategory[]) {
    const signature = categories.join(',');
    if (signature === this.lastSignature) {
      return;
    }
    this.lastSignature = signature;
    this.activeQueue = [...categories];
    this.queueCursor = 0;

    if (this.activeQueue.length === 0) {
      this.stopLoop();
      this.currentlyPlaying = false;
      this.notify();
      return;
    }

    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'running' && !this.isMuted) {
      this.startLoop();
    } else {
      this.notify();
    }
  }

  private startLoop() {
    this.stopLoop();
    this.playNextInQueue();
    this.cycleTimer = window.setInterval(() => {
      this.playNextInQueue();
    }, AUDIO_POLICY_CONFIG.cycleIntervalMs);
  }

  private stopLoop() {
    if (this.cycleTimer !== null) {
      window.clearInterval(this.cycleTimer);
      this.cycleTimer = null;
    }
  }

  private playNextInQueue() {
    if (this.isMuted || this.activeQueue.length === 0) {
      this.currentlyPlaying = false;
      this.notify();
      return;
    }
    const category = this.activeQueue[this.queueCursor % this.activeQueue.length];
    this.queueCursor = (this.queueCursor + 1) % this.activeQueue.length;
    this.playCategoryTone(category);
  }

  public async previewCategoryTone(category: VesselCategory) {
    await this.unlock();
    this.playCategoryTone(category, true);
  }

  private playCategoryTone(category: VesselCategory, isPreview = false) {
    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    if (this.isMuted && !isPreview) return;

    const profile = SOUND_IDENTITIES[category];
    const startAt = ctx.currentTime + 0.02;
    let cursorSec = startAt;

    this.currentlyPlaying = true;
    this.notify();

    profile.notesHz.forEach((freq) => {
      const osc = ctx.createOscillator();
      const subOsc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = profile.waveform;
      osc.frequency.setValueAtTime(freq, cursorSec);

      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(freq * 2, cursorSec);

      const durSec = profile.noteDurationMs / 1000;
      const peak = profile.gainPeak * AUDIO_POLICY_CONFIG.masterVolume;

      gain.gain.setValueAtTime(0.0001, cursorSec);
      gain.gain.exponentialRampToValueAtTime(peak, cursorSec + 0.015);
      gain.gain.exponentialRampToValueAtTime(peak * 0.65, cursorSec + durSec * 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, cursorSec + durSec);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.18, cursorSec);

      osc.connect(gain);
      subOsc.connect(subGain);
      subGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(cursorSec);
      subOsc.start(cursorSec);
      osc.stop(cursorSec + durSec + 0.02);
      subOsc.stop(cursorSec + durSec + 0.02);

      cursorSec += durSec + profile.noteGapMs / 1000;
    });

    const totalMs =
      profile.notesHz.length * (profile.noteDurationMs + profile.noteGapMs) + 120;
    window.setTimeout(() => {
      if (this.activeQueue.length === 0) {
        this.currentlyPlaying = false;
        this.notify();
      }
    }, totalMs);
  }
}

export const alarmAudioEngine = new WebAlarmAudioEngine();
