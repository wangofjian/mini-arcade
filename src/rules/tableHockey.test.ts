import { describe, expect, it } from 'vitest';
import {
  applyLevelClear,
  defaultLevelSave,
  loadLevelSave,
  writeLevelSave,
} from './progressSave';
import {
  TH_H,
  TH_LEVELS,
  TH_LEVEL_COUNT,
  TH_SAVE_KEY,
  TH_W,
  createHockey,
  hintStand,
  moveMallet,
  starsForMatch,
  stepHockey,
} from './tableHockey';

describe('对桌冰球', () => {
  it('三档人机关卡，球拍限制在本半场', () => {
    expect(TH_LEVELS).toHaveLength(TH_LEVEL_COUNT);
    const s = createHockey();
    const left = moveMallet(s.mallets[0], 0, TH_W, TH_H, 0.016);
    expect(left.x).toBeLessThan(TH_W / 2);
    const right = moveMallet(s.mallets[1], 1, 0, 0, 0.016);
    expect(right.x).toBeGreaterThan(TH_W / 2);
  });

  it('球击中左侧球门给右侧得分并可结束比赛', () => {
    let s = createHockey();
    s = { ...s, wait: 0, puck: { x: 20, y: TH_H / 2, vx: -400, vy: 0 } };
    s = stepHockey(s, 0.05, 1);
    expect(s.score[1]).toBe(1);
    expect(s.ended).toBe(1);
  });

  it('球拍能把静止球打出去；提示只给站位', () => {
    let s = createHockey();
    s = { ...s, wait: 0, puck: { x: 180, y: TH_H / 2, vx: 0, vy: 0 }, mallets: [ { x: 140, y: TH_H / 2, vx: 500, vy: 0 }, s.mallets[1] ] };
    s = stepHockey(s, 0.05, 5);
    expect(s.puck.vx).toBeGreaterThan(0);
    const hint = hintStand(s, 0);
    expect(hint.reason).toMatch(/参考|不会自动/);
    expect(hint.reason).not.toMatch(/最优|必胜/);
  });

  it('星级与存档', () => {
    expect(starsForMatch([3, 0], 3, true)).toBe(3);
    expect(starsForMatch([3, 2], 3, true)).toBe(2);
    expect(starsForMatch([1, 3], 3, false)).toBe(0);
    const store: Record<string, string> = {};
    const mem = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    const saved = applyLevelClear(defaultLevelSave(TH_LEVEL_COUNT), 0, 3, 3, TH_LEVEL_COUNT);
    expect(writeLevelSave(TH_SAVE_KEY, saved, mem)).toBe(true);
    expect(loadLevelSave(TH_SAVE_KEY, TH_LEVEL_COUNT, mem).unlocked).toBe(2);
    expect(TH_SAVE_KEY).toBe('table-hockey-save');
  });
});
