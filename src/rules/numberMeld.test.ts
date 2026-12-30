import { describe, expect, it } from 'vitest';
import {
  INITIAL_THRESHOLD, beginTurn, createNumberMeld, drawTile, isValidMeld, playNewMeld, tileLabel,
} from './numberMeld';

describe('数字组牌', () => {
  it('牌组规模与门槛', () => {
    const s = createNumberMeld('ai', 1, 1);
    expect(s.players[0].hand).toHaveLength(14);
    expect(INITIAL_THRESHOLD).toBe(30);
  });

  it('同色顺子与同数异色合法', () => {
    expect(isValidMeld([
      { id: 1, color: 'red', n: 3, joker: false },
      { id: 2, color: 'red', n: 4, joker: false },
      { id: 3, color: 'red', n: 5, joker: false },
    ])).toBe(true);
    expect(isValidMeld([
      { id: 1, color: 'red', n: 7, joker: false },
      { id: 2, color: 'blue', n: 7, joker: false },
      { id: 3, color: 'yellow', n: 7, joker: false },
    ])).toBe(true);
    expect(isValidMeld([
      { id: 1, color: 'red', n: 1, joker: false },
      { id: 2, color: 'red', n: 2, joker: false },
    ])).toBe(false);
  });

  it('首次出门不足 30 点拒绝', () => {
    let s = createNumberMeld('pass', 2, 2);
    s = beginTurn(s);
    s = {
      ...s,
      players: s.players.map((p, i) => i === 0 ? {
        ...p,
        opened: false,
        hand: [
          { id: 1, color: 'red', n: 1, joker: false },
          { id: 2, color: 'red', n: 2, joker: false },
          { id: 3, color: 'red', n: 3, joker: false },
          { id: 4, color: 'blue', n: 9, joker: false },
        ],
      } : p),
    };
    const next = playNewMeld(s, [0, 1, 2]);
    expect(next.message).toMatch(/30/);
    expect(next.table).toHaveLength(0);
  });

  it('摸牌结束回合', () => {
    let s = createNumberMeld('ai', 1, 3);
    s = beginTurn({ ...s, phase: 'turn' });
    const pot = s.pot.length;
    s = drawTile(s);
    expect(s.pot.length).toBe(pot - 1);
    expect(s.turn).toBe(1);
  });

  it('tileLabel', () => {
    expect(tileLabel({ id: 1, color: 'black', n: 13, joker: false })).toBe('黑13');
    expect(tileLabel({ id: 2, color: null, n: null, joker: true })).toBe('百搭');
  });
});
