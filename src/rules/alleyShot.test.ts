import { describe, expect, it } from 'vitest';
import {
  applyLevelClear,
  defaultLevelSave,
  loadLevelSave,
  writeLevelSave,
} from './progressSave';
import {
  AS_LEVELS,
  AS_LEVEL_COUNT,
  AS_SAVE_KEY,
  createBall,
  hintShot,
  simulateShot,
  starsForMakes,
  stepBall,
} from './alleyShot';

describe('巷口投篮抛体与进球', () => {
  it('三关预设可用，参考弧在静止筐上能进', () => {
    expect(AS_LEVELS).toHaveLength(AS_LEVEL_COUNT);
    const world = AS_LEVELS[0];
    const hint = hintShot(world, 0);
    expect(hint.reason).not.toMatch(/最优/);
    expect(hint.reason).toMatch(/参考/);
    const result = simulateShot(world, hint.angle, hint.power);
    expect(result.scored).toBe(true);
    expect(result.missed).toBe(false);
  });

  it('力量过小会落地，不记进球', () => {
    const miss = simulateShot(AS_LEVELS[0], 40, 80);
    expect(miss.scored).toBe(false);
    expect(miss.missed).toBe(true);
  });

  it('步进函数在已结束时保持状态', () => {
    const done = { ...createBall(AS_LEVELS[0], 45, 300), scored: true };
    expect(stepBall(done, AS_LEVELS[0], 0.016, 0).scored).toBe(true);
  });

  it('星级与存档键', () => {
    expect(starsForMakes(5, 6)).toBe(3);
    expect(starsForMakes(4, 10)).toBe(2);
    expect(starsForMakes(2, 8)).toBe(1);
    expect(starsForMakes(1, 8)).toBe(0);
    const store: Record<string, string> = {};
    const mem = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    const saved = applyLevelClear(defaultLevelSave(AS_LEVEL_COUNT), 0, 3, 5, AS_LEVEL_COUNT);
    expect(writeLevelSave(AS_SAVE_KEY, saved, mem)).toBe(true);
    expect(loadLevelSave(AS_SAVE_KEY, AS_LEVEL_COUNT, mem).unlocked).toBe(2);
    expect(AS_SAVE_KEY).toBe('alley-shot-save');
  });
});
