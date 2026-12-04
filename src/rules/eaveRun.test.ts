import { describe, expect, it } from 'vitest';
import {
  applyLevelClear,
  defaultLevelSave,
  loadLevelSave,
  writeLevelSave,
} from './progressSave';
import {
  ER_LEVELS,
  ER_LEVEL_COUNT,
  ER_SAVE_KEY,
  createRunner,
  hintEave,
  inActionWindow,
  nextHazard,
  starsForRun,
  stepRunner,
  type RunnerState,
} from './eaveRun';

function runFor(levelIndex: number, choose: (x: number) => { jump: boolean; slide: boolean }, seconds = 20): RunnerState {
  const level = ER_LEVELS[levelIndex];
  let s = createRunner();
  const dt = 1 / 60;
  for (let i = 0; i < seconds * 60 && s.alive && !s.finished; i++) {
    s = stepRunner(s, level, choose(s.x), dt);
  }
  return s;
}

describe('屋檐疾走', () => {
  it('不跳会掉进第一关缺口', () => {
    expect(ER_LEVELS).toHaveLength(ER_LEVEL_COUNT);
    const fail = runFor(0, () => ({ jump: false, slide: false }));
    expect(fail.alive).toBe(false);
    expect(fail.fail).toBe('gap');
  });

  it('按提示在缺口前起跳、灯笼前起跳可以通过第一关', () => {
    const win = runFor(0, (x) => {
      const h = hintEave(ER_LEVELS[0], x);
      const near = !!(h.hazard && inActionWindow(h.hazard, x));
      return { jump: near && h.action === 'jump', slide: near && h.action === 'slide' };
    });
    expect(win.finished).toBe(true);
    expect(win.alive).toBe(true);
    expect(starsForRun(ER_LEVELS[0], win)).toBeGreaterThan(0);
  });

  it('第二关低梁需要滑铲，提示不称最优；存档键可用', () => {
    const hint = hintEave(ER_LEVELS[1], 700);
    expect(hint.action).toBe('slide');
    expect(hint.reason).not.toMatch(/最优|必胜/);
    expect(nextHazard(ER_LEVELS[1], 0)?.kind).toBe('gap');
    const store: Record<string, string> = {};
    const mem = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    const saved = applyLevelClear(defaultLevelSave(ER_LEVEL_COUNT), 0, 3, 100, ER_LEVEL_COUNT);
    expect(writeLevelSave(ER_SAVE_KEY, saved, mem)).toBe(true);
    expect(loadLevelSave(ER_SAVE_KEY, ER_LEVEL_COUNT, mem).unlocked).toBe(2);
    expect(ER_SAVE_KEY).toBe('eave-run-save');
  });
});
