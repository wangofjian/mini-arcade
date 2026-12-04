import { describe, expect, it } from 'vitest';
import {
  LANE_LEFT,
  LANE_RIGHT,
  applyRoll,
  downCount,
  emptySheet,
  frameComplete,
  gameComplete,
  hintBowl,
  pinLayout,
  scoreRolls,
  sheetTotal,
  simulateShot,
} from './pinBowl';

describe('保龄球计分', () => {
  it('全中十二球合计 300', () => {
    const rolls = Array.from({ length: 12 }, () => 10);
    const s = scoreRolls(rolls);
    expect(s.frames).toHaveLength(10);
    expect(s.frames.every((n) => n === 30)).toBe(true);
    expect(s.total).toBe(300);
  });

  it('补中把下一球计入本局；开放局只加算两球', () => {
    expect(scoreRolls([7, 3, 4, 2]).frames[0]).toBe(14);
    expect(scoreRolls([7, 3, 4, 2]).frames[1]).toBe(6);
    expect(scoreRolls([7, 2, 4, 5]).frames[0]).toBe(9);
    expect(scoreRolls([10, 3, 6]).frames[0]).toBe(19);
  });

  it('第十局全中可再掷两球，补中可再掷一球', () => {
    const prefix = Array.from({ length: 9 }, () => [10]).flat();
    const strike10 = scoreRolls([...prefix, 10, 10, 10]);
    expect(strike10.total).toBe(300);
    const spare10 = applyRoll(emptySheet(), 0);
    let sheet = emptySheet();
    for (let i = 0; i < 9; i++) sheet = applyRoll(applyRoll(sheet, 4), 5);
    sheet = applyRoll(sheet, 7);
    expect(frameComplete(sheet, 9)).toBe(false);
    sheet = applyRoll(sheet, 3);
    expect(frameComplete(sheet, 9)).toBe(false);
    sheet = applyRoll(sheet, 8);
    expect(frameComplete(sheet, 9)).toBe(true);
    expect(gameComplete(sheet)).toBe(true);
    expect(sheet.rolls[9]).toEqual([7, 3, 8]);
    expect(sheetTotal(sheet)).toBe(scoreRolls(Array.from({ length: 9 }, () => [4, 5]).flat().concat([7, 3, 8])).total);
    expect(spare10.rolls[0][0]).toBe(0);
  });
});

describe('保龄球简化物理', () => {
  it('十瓶三角排列，正中有力一球能打倒若干瓶，洗沟则零瓶', () => {
    expect(pinLayout()).toHaveLength(10);
    const mid = (LANE_LEFT + LANE_RIGHT) / 2;
    const hit = simulateShot(mid, 560);
    expect(hit.settled).toBe(true);
    expect(downCount(hit.pins)).toBeGreaterThanOrEqual(4);
    const gutter = simulateShot(LANE_LEFT - 20, 500);
    expect(downCount(gutter.pins)).toBe(0);
  });

  it('提示瞄准瓶阵但不称必中', () => {
    const hint = hintBowl({ ball: { x: midSafe(), y: 560, vx: 0, vy: 0, active: false }, pins: pinLayout(), settled: true });
    expect(hint.power).toBeGreaterThan(100);
    expect(hint.reason).not.toMatch(/最优|必胜|必中/);
  });
});

function midSafe(): number {
  return (LANE_LEFT + LANE_RIGHT) / 2;
}
