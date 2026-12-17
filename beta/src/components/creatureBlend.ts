/**
 * How the creature moves between moods: each mood is a weight from 0 to 1 that
 * eases in and out, and every motion is a mix of those weights, so a change of
 * mood never jumps. One "energy" level rides on top: your typing while he
 * listens, and a speech rhythm while he talks.
 *
 * The blending, the speech rhythm and their constants are adapted from SignalOrb
 * by React Bits (https://reactbits.dev), copyright (c) 2026 David Haz, used under
 * its MIT + Commons Clause licence
 * (https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md).
 */
import type { Mood } from './Creature';

export const MOODS: readonly Mood[] = ['idle', 'listen', 'think', 'talk', 'unsure', 'navigate'];

export type Weights = Record<Mood, number>;

export interface Blend {
  /** How far into each mood he is. The weights always add up to 1. */
  w: Weights;
  /** 0–1: how hard he's listening to your typing, or how loudly he's speaking. */
  energy: number;
  /** 0–1: whether his reply is flowing, smoothed from the pulses of streamed text. */
  flow: number;
  /** Seconds since he arrived, for the rhythms. */
  clock: number;
}

/** What the page tells him each frame. */
export interface Heard {
  /** 0–1: recent keystrokes in the chat field. */
  typing: number;
  /** 0–1: a piece of his reply just appeared. */
  pulse: number;
}

export function createBlend(mood: Mood): Blend {
  const w = Object.fromEntries(MOODS.map((m) => [m, m === mood ? 1 : 0])) as Weights;
  return { w, energy: 0, flow: 0, clock: 0 };
}

/** Ease toward `to` over about 1/rate seconds, whatever the frame rate. */
function ease(rate: number, dt: number) {
  return 1 - Math.exp(-dt * rate);
}

/** A syllable-like beat, between 0.16 and 0.84, for when he speaks. */
export function speechRhythm(t: number) {
  return 0.16 + 0.68 * Math.abs(Math.sin(8 * t) * Math.sin(5.4 * t + 0.72));
}

/** Advance one frame of `dt` seconds toward `mood`. */
export function stepBlend(b: Blend, mood: Mood, dt: number, heard: Heard) {
  const step = Math.min(Math.max(dt, 0), 0.1);
  b.clock += step;
  const k = ease(7.5, step);
  for (const m of MOODS) b.w[m] += ((m === mood ? 1 : 0) - b.w[m]) * k;

  // Text arrives in bursts; flow rises at once and fades over a few tenths of a second.
  b.flow += (heard.pulse - b.flow) * ease(heard.pulse > b.flow ? 20 : 2.5, step);

  // Listening breathes on its own and swells with each keystroke.
  const listening = Math.min(1, 0.22 + 0.12 * Math.sin(b.clock * 5) + 0.75 * heard.typing);
  // Speaking keeps a rhythm, louder while words are actually coming in.
  const speaking = speechRhythm(b.clock) * (0.35 + 0.65 * b.flow);
  const target = b.w.listen * listening + b.w.talk * speaking;
  b.energy += (Math.max(0, Math.min(1, target)) - b.energy) * ease(16, step);
}

/** The weighted mix of a value given for each mood. */
export function mix(w: Weights, table: Record<Mood, number>) {
  let sum = 0;
  for (const m of MOODS) sum += w[m] * table[m];
  return sum;
}
