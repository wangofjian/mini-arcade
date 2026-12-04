import { describe, expect, it } from 'vitest';
import {
  applyLevelClear,
  defaultLevelSave,
  loadLevelSave,
  writeLevelSave,
} from './progressSave';
import {
  GP_HOLES,
  GP_LEVEL_COUNT,
  GP_SAVE_KEY,
  createPuttBall,
  hintPutt,
  isStopped,
  simulatePutt,
  starsForStrokes,
  stepPutt,
  stroke,
} from './gardenPutt';

describe('花园推杆', () => {
  it('三洞都有球洞与边界，第一洞直线参考可推进', () => {
    expect(GP_HOLES).toHaveLength(GP_LEVEL_COUNT);
    const hole = GP_HOLES[0];
    const hint = hintPutt(hole, hole.start);
    expect(hint.reason).not.toMatch(/最优|必胜/);
    expect(simulatePutt(hole, hint.angle, hint.power).holed).toBe(true);
  });

  it('球静止前不能再推，进洞后保持', () => {
    const hole = GP_HOLES[0];
    let ball = createPuttBall(hole);
    expect(isStopped(ball)).toBe(true);
    ball = stroke(ball, 0, 200);
    expect(isStopped(ball)).toBe(false);
    const again = stroke(ball, 90, 200);
    expect(again.vx).toBe(ball.vx);
    ball = { ...createPuttBall(hole), holed: true };
    expect(stepPutt(ball, hole, 0.016).holed).toBe(true);
  });

  it('第二洞墙体存在时，乱推不一定进，星级与存档可用', () => {
    const miss = simulatePutt(GP_HOLES[1], 0, 80);
    expect(miss.holed).toBe(false);
    expect(starsForStrokes(2, 2)).toBe(3);
    expect(starsForStrokes(3, 2)).toBe(2);
    expect(starsForStrokes(6, 2)).toBe(0);
    const store: Record<string, string> = {};
    const mem = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    const saved = applyLevelClear(defaultLevelSave(GP_LEVEL_COUNT), 1, 2, 3, GP_LEVEL_COUNT);
    expect(writeLevelSave(GP_SAVE_KEY, saved, mem)).toBe(true);
    expect(loadLevelSave(GP_SAVE_KEY, GP_LEVEL_COUNT, mem).stars[1]).toBe(2);
    expect(GP_SAVE_KEY).toBe('garden-putt-save');
  });
});
