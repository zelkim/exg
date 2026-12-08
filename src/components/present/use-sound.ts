"use client";

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";

/**
 * Sound for the big screen, synthesised with the Web Audio API (no files, no
 * licences): a drumroll while a giver waits, a bell chime when the tag turns
 * over, and a short flourish at the finale.
 *
 * Browsers only allow audio after a user gesture, so nothing is created until
 * `unlock()` runs inside one (the Start press, or any later press). Mute is
 * remembered on this device.
 */

const MUTE_KEY = "monitoa:present-muted";
const VOLUME = 0.7;

/* ---------- mute, persisted ---------- */

const muteListeners = new Set<() => void>();

function readMuted(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

function subscribeMuted(listener: () => void) {
  muteListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    muteListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function writeMuted(muted: boolean) {
  try {
    if (muted) window.localStorage.setItem(MUTE_KEY, "1");
    else window.localStorage.removeItem(MUTE_KEY);
  } catch {
    // Private mode: the choice lasts for this page only.
  }
  muteListeners.forEach((listener) => listener());
}

/* ---------- the synthesiser ---------- */

type Drum = { timer: number; next: number; startedAt: number; count: number };

class SoundEngine {
  private ctx: AudioContext;
  private master: GainNode;
  private noise: AudioBuffer;
  private drum: Drum | null = null;

  constructor(muted: boolean) {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctor();
    const limiter = this.ctx.createDynamicsCompressor();
    limiter.threshold.value = -10;
    limiter.ratio.value = 8;
    limiter.connect(this.ctx.destination);
    this.master = this.ctx.createGain();
    this.master.gain.value = muted ? 0 : VOLUME;
    this.master.connect(limiter);

    // One second of white noise, reused for every drum hit.
    this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }

  resume() {
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(muted: boolean) {
    this.master.gain.setTargetAtTime(muted ? 0 : VOLUME, this.ctx.currentTime, 0.03);
  }

  /** One snare stroke: band-passed noise plus a short tonal body. */
  private hit(time: number, level: number) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 1700 + Math.random() * 500;
    band.Q.value = 0.8;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, time);
    noiseGain.gain.exponentialRampToValueAtTime(level, time + 0.003);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.1);
    src.connect(band).connect(noiseGain).connect(this.master);
    src.start(time, Math.random() * 0.8);
    src.stop(time + 0.12);

    const body = ctx.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(200, time);
    body.frequency.exponentialRampToValueAtTime(130, time + 0.06);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, time);
    bodyGain.gain.exponentialRampToValueAtTime(level * 0.35, time + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.07);
    body.connect(bodyGain).connect(this.master);
    body.start(time);
    body.stop(time + 0.08);
  }

  /** Hits that start slow and speed up into a roll, getting louder, until stopped. */
  startDrumroll() {
    this.stopDrumroll();
    const now = this.ctx.currentTime;
    const drum: Drum = { timer: 0, next: now + 0.05, startedAt: now, count: 0 };
    const schedule = () => {
      // Schedule a little ahead so timer jitter never makes the roll stumble.
      while (drum.next < this.ctx.currentTime + 0.12) {
        const elapsed = drum.next - drum.startedAt;
        const interval = Math.max(0.048, 0.2 * Math.pow(0.86, drum.count));
        const level = Math.min(0.8, 0.18 + elapsed * 0.1) * (drum.count % 2 ? 0.78 : 1);
        this.hit(drum.next, level);
        drum.next += interval;
        drum.count += 1;
      }
    };
    schedule();
    drum.timer = window.setInterval(schedule, 25);
    this.drum = drum;
  }

  stopDrumroll() {
    if (!this.drum) return;
    window.clearInterval(this.drum.timer);
    this.drum = null;
  }

  /** A struck bell: a few inharmonic sine partials, the higher ones dying away first. */
  private bell(freq: number, time: number, duration: number, level: number) {
    const partials: [number, number][] = [
      [1, 1],
      [2, 0.45],
      [2.76, 0.32],
      [4.07, 0.18],
      [5.4, 0.1],
    ];
    partials.forEach(([ratio, weight], i) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq * ratio;
      const gain = this.ctx.createGain();
      const end = time + duration / (1 + i * 0.7);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(level * weight, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(gain).connect(this.master);
      osc.start(time);
      osc.stop(end + 0.05);
    });
  }

  chime() {
    const t = this.ctx.currentTime + 0.01;
    this.bell(880, t, 2.6, 0.32); // A5
    this.bell(1318.5, t + 0.1, 2.4, 0.24); // E6
    this.bell(1760, t + 0.2, 2.2, 0.16); // A6
  }

  /** A rising arpeggio that lands on a ringing chord. */
  flourish() {
    const t = this.ctx.currentTime + 0.01;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98]; // C5 E5 G5 C6 E6 G6
    notes.forEach((freq, i) => {
      const at = t + i * 0.085;
      const osc = this.ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.value = freq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.16, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.35);
      osc.connect(gain).connect(this.master);
      osc.start(at);
      osc.stop(at + 0.4);
    });
    const land = t + notes.length * 0.085;
    this.bell(523.25, land, 2.8, 0.18);
    this.bell(659.25, land, 2.8, 0.14);
    this.bell(783.99, land, 2.8, 0.14);
    this.bell(1046.5, land + 0.04, 2.6, 0.12);
  }

  dispose() {
    this.stopDrumroll();
    void this.ctx.close();
  }
}

export type Sound = {
  muted: boolean;
  toggleMute: () => void;
  /** Call from a user gesture: creates or resumes the audio context. */
  unlock: () => void;
  startDrumroll: () => void;
  stopDrumroll: () => void;
  chime: () => void;
  flourish: () => void;
};

export function useSound(): Sound {
  const muted = useSyncExternalStore(subscribeMuted, readMuted, () => false);
  const engine = useRef<SoundEngine | null>(null);
  const mutedRef = useRef(muted);

  useEffect(() => {
    mutedRef.current = muted;
    engine.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => () => {
    engine.current?.dispose();
    engine.current = null;
  }, []);

  const unlock = useCallback(() => {
    if (typeof window === "undefined") return;
    if (!engine.current) {
      try {
        engine.current = new SoundEngine(mutedRef.current);
      } catch {
        return; // No Web Audio: the show runs silent.
      }
    }
    engine.current.resume();
  }, []);

  const toggleMute = useCallback(() => writeMuted(!readMuted()), []);
  const startDrumroll = useCallback(() => engine.current?.startDrumroll(), []);
  const stopDrumroll = useCallback(() => engine.current?.stopDrumroll(), []);
  const chime = useCallback(() => engine.current?.chime(), []);
  const flourish = useCallback(() => engine.current?.flourish(), []);

  return useMemo(
    () => ({ muted, toggleMute, unlock, startDrumroll, stopDrumroll, chime, flourish }),
    [muted, toggleMute, unlock, startDrumroll, stopDrumroll, chime, flourish],
  );
}
