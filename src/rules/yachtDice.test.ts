import { describe, expect, it } from 'vitest';
import {
  CATEGORIES, createYacht, hintYacht, isFinished, loadYachtBest, rollYacht, saveYachtBest, scoreCategory, scoreInto,
  toggleHold, totalScore, upperBonus,
} from './yachtDice';

describe('快艇骰子', () => {
  it('13 项计分', () => {
    expect(CATEGORIES).toHaveLength(13);
  });

  it('各项计分规则', () => {
    expect(scoreCategory('threes', [3, 3, 1, 2, 3])).toBe(9);
    expect(scoreCategory('threeKind', [4, 4, 4, 2, 1])).toBe(15);
    expect(scoreCategory('threeKind', [4, 4, 3, 2, 1])).toBe(0);
    expect(scoreCategory('fourKind', [6, 6, 6, 6, 1])).toBe(25);
    expect(scoreCategory('fullHouse', [2, 2, 5, 5, 5])).toBe(25);
    expect(scoreCategory('fullHouse', [5, 5, 5, 5, 5])).toBe(0);
    expect(scoreCategory('smallStraight', [1, 2, 3, 4, 4])).toBe(30);
    expect(scoreCategory('largeStraight', [2, 3, 4, 5, 6])).toBe(40);
    expect(scoreCategory('largeStraight', [1, 2, 3, 4, 6])).toBe(0);
    expect(scoreCategory('yacht', [2, 2, 2, 2, 2])).toBe(50);
    expect(scoreCategory('chance', [1, 2, 3, 4, 5])).toBe(15);
  });

  it('上区满 63 加 35', () => {
    expect(upperBonus({ ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 18 })).toBe(35);
    expect(upperBonus({ ones: 3, twos: 6, threes: 9, fours: 12, fives: 15, sixes: 17 })).toBe(0);
    expect(totalScore({ chance: 20, yacht: 50 })).toBe(70);
  });

  it('每回合最多掷 3 次，保留的骰子不变', () => {
    let s = createYacht('solo', 5);
    expect(toggleHold(s, 0)).toBe(s);
    s = rollYacht(s, () => 0.2);
    expect(s.rolls).toBe(1);
    s = toggleHold(s, 0);
    const kept = s.dice[0];
    s = rollYacht(s, () => 0.9);
    expect(s.dice[0]).toBe(kept);
    expect(s.dice[1]).toBe(6);
    s = rollYacht(s, () => 0.5);
    expect(s.rolls).toBe(3);
    expect(rollYacht(s)).toBe(s);
    expect(toggleHold(s, 1)).toBe(s);
  });

  it('填分后换手，填满结束', () => {
    let s = createYacht('two', 9);
    expect(scoreInto(s, 'chance')).toBe(s);
    for (let k = 0; k < 26; k++) {
      s = rollYacht(s, () => 0.5);
      const open = CATEGORIES.find((c) => s.cards[s.turn][c.id] === undefined)!;
      const before = s.turn;
      s = scoreInto(s, open.id);
      if (k < 25) expect(s.turn).not.toBe(before);
    }
    expect(isFinished(s)).toBe(true);
  });

  it('提示只建议，不改变状态', () => {
    let s = createYacht('solo', 2);
    expect(hintYacht(s).reason).toContain('先掷');
    s = rollYacht(s, () => 0.99);
    const before = JSON.stringify(s);
    const h = hintYacht(s);
    expect(h.category).toBe('yacht');
    expect(h.reason).toContain('不会代填');
    expect(JSON.stringify(s)).toBe(before);
  });

  it('最高分存储异常时安全回退', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    expect(saveYachtBest(210, store)).toBe(true);
    expect(loadYachtBest(store)).toBe(210);
    const broken = { getItem: () => { throw new Error('x'); }, setItem: () => { throw new Error('x'); } };
    expect(loadYachtBest(broken)).toBe(0);
    expect(saveYachtBest(1, broken)).toBe(false);
  });
});
