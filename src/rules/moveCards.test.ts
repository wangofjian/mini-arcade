import { describe, expect, it } from 'vitest';
import { applyMove, createMoveCards, legalMoves, hintMove } from './moveCards';

describe('角斗士棋', () => {
  it('开局双方各 5 子，各 2 张招式，中间 1 张', () => {
    const s = createMoveCards(0);
    expect(s.hands[0]).toHaveLength(2);
    expect(s.hands[1]).toHaveLength(2);
    expect(s.mid).toBeTruthy();
    expect(s.board[4].filter(Boolean)).toHaveLength(5);
    expect(s.board[0].filter(Boolean)).toHaveLength(5);
    expect(s.board[4][2]?.master).toBe(true);
  });

  it('合法着含招式交换', () => {
    const s = createMoveCards(1);
    const moves = legalMoves(s);
    expect(moves.length).toBeGreaterThan(0);
    const m = moves[0];
    const midBefore = s.mid.id;
    const next = applyMove(s, m.from, m.to, m.cardId)!;
    expect(next.mid.id).toBe(m.cardId);
    expect(next.hands[0].some((c) => c.id === midBefore)).toBe(true);
    expect(next.turn).toBe(1);
  });

  it('提示只返回一步', () => {
    const s = createMoveCards(2);
    const h = hintMove(s);
    expect(h?.text).toMatch(/建议/);
  });
});
