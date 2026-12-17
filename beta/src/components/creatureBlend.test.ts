import { describe, expect, it } from 'vitest';
import { createBlend, mix, MOODS, speechRhythm, stepBlend } from './creatureBlend';

const quiet = { typing: 0, pulse: 0 };

function run(b: ReturnType<typeof createBlend>, mood: Parameters<typeof stepBlend>[1], seconds: number, heard = quiet) {
  for (let t = 0; t < seconds; t += 1 / 60) stepBlend(b, mood, 1 / 60, heard);
}

describe('creature mood blending', () => {
  it('starts fully in its first mood', () => {
    const b = createBlend('think');
    expect(b.w.think).toBe(1);
    expect(MOODS.filter((m) => m !== 'think').every((m) => b.w[m] === 0)).toBe(true);
  });

  it('eases into a new mood instead of jumping, and the weights stay whole', () => {
    const b = createBlend('idle');
    stepBlend(b, 'talk', 1 / 60, quiet);
    expect(b.w.talk).toBeGreaterThan(0);
    expect(b.w.talk).toBeLessThan(0.2);
    run(b, 'talk', 1);
    expect(b.w.talk).toBeGreaterThan(0.99);
    const total = MOODS.reduce((s, m) => s + b.w[m], 0);
    expect(total).toBeCloseTo(1, 6);
  });

  it('settles the same way at 20 and 60 frames a second', () => {
    const slow = createBlend('idle');
    const fast = createBlend('idle');
    for (let i = 0; i < 6; i += 1) stepBlend(slow, 'think', 1 / 20, quiet);
    for (let i = 0; i < 18; i += 1) stepBlend(fast, 'think', 1 / 60, quiet);
    expect(slow.w.think).toBeCloseTo(fast.w.think, 6);
  });

  it('mixes a per-mood value by the weights', () => {
    const b = createBlend('idle');
    b.w.idle = 0.25;
    b.w.think = 0.75;
    expect(mix(b.w, { idle: 2, listen: 0, think: 6, talk: 0, unsure: 0, navigate: 0 })).toBeCloseTo(5);
  });
});

describe('creature energy', () => {
  it('stays at rest when idle, even if keys are pressed', () => {
    const b = createBlend('idle');
    run(b, 'idle', 1, { typing: 1, pulse: 0 });
    expect(b.energy).toBeLessThan(0.001);
  });

  it('rises with typing while he listens', () => {
    const still = createBlend('listen');
    const typed = createBlend('listen');
    run(still, 'listen', 0.6);
    run(typed, 'listen', 0.6, { typing: 1, pulse: 0 });
    expect(typed.energy).toBeGreaterThan(still.energy + 0.4);
  });

  it('speaks louder while the reply is flowing', () => {
    const waiting = createBlend('talk');
    const flowing = createBlend('talk');
    let quietPeak = 0;
    let flowingPeak = 0;
    for (let t = 0; t < 2; t += 1 / 60) {
      stepBlend(waiting, 'talk', 1 / 60, quiet);
      stepBlend(flowing, 'talk', 1 / 60, { typing: 0, pulse: 0.8 });
      quietPeak = Math.max(quietPeak, waiting.energy);
      flowingPeak = Math.max(flowingPeak, flowing.energy);
    }
    expect(flowingPeak).toBeGreaterThan(quietPeak * 1.5);
  });

  it('keeps the speech rhythm within its range', () => {
    for (let t = 0; t < 10; t += 0.013) {
      const v = speechRhythm(t);
      expect(v).toBeGreaterThanOrEqual(0.16);
      expect(v).toBeLessThanOrEqual(0.84);
    }
  });
});
