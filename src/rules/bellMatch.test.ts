import { describe, expect, it } from 'vitest';
import { createBellMatch, flipCard, fruitTotals, ringBell, ringingFruit } from './bellMatch';

describe('德国心脏病', () => {
  it('牌组含五种水果各 1–5 点各两张', () => {
    const s = createBellMatch('ai', 1, 1);
    expect(s.deck.length).toBe(50);
    expect(s.players).toHaveLength(2);
    expect(s.players[1].ai).toBe(true);
  });

  it('总数恰为 5 时可抢对得分', () => {
    let s = createBellMatch('hotseat', 2, 2);
    s = {
      ...s,
      phase: 'show',
      open: [
        { fruit: 'apple', count: 2 },
        { fruit: 'apple', count: 3 },
        { fruit: 'banana', count: 1 },
      ],
    };
    expect(ringingFruit(s.open)).toBe('apple');
    expect(fruitTotals(s.open).apple).toBe(5);
    s = ringBell(s, 0);
    expect(s.players[0].score).toBe(1);
    expect(s.open).toHaveLength(0);
  });

  it('抢错扣分', () => {
    let s = createBellMatch('hotseat', 2, 3);
    s = { ...s, phase: 'show', open: [{ fruit: 'pear', count: 2 }] };
    s = ringBell(s, 1);
    expect(s.players[1].score).toBe(-1);
    expect(s.open).toHaveLength(1);
  });

  it('翻牌推进', () => {
    let s = createBellMatch('ai', 1, 4);
    const before = s.deck.length;
    s = flipCard(s);
    expect(s.deck.length).toBe(before - 1);
    expect(s.open.length).toBe(1);
    expect(s.phase).toBe('show');
  });
});
