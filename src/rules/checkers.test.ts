import { describe, expect, it } from 'vitest';
import {
  aiCheckersTurn, applyStep, applyTurn, cIdx, createCheckers, fullTurns, hintCheckers, legalSteps, mustCaptureNow,
  type CPiece, type CheckersState, type CSide,
} from './checkers';

function empty(turn: CSide = 0): CheckersState {
  return { board: Array.from({ length: 64 }, () => null), turn, chain: null, winner: null, quiet: 0, moves: 0 };
}
function put(s: CheckersState, r: number, c: number, side: CSide, king = false) {
  s.board[cIdx(r, c)] = { side, king } as CPiece;
}

describe('国际跳棋', () => {
  it('开局双方各 12 子，只在深色格', () => {
    const s = createCheckers();
    expect(s.board.filter((p) => p?.side === 0)).toHaveLength(12);
    expect(s.board.filter((p) => p?.side === 1)).toHaveLength(12);
    expect(legalSteps(s)).toHaveLength(7);
  });

  it('普通子只能向前斜走', () => {
    const s = empty();
    put(s, 4, 3, 0);
    const tos = legalSteps(s).map((x) => x.to).sort();
    expect(tos).toEqual([cIdx(3, 2), cIdx(3, 4)].sort());
  });

  it('强制吃子：有子可吃时不能普通移动', () => {
    const s = empty();
    put(s, 4, 3, 0);
    put(s, 3, 4, 1);
    put(s, 6, 1, 0);
    expect(mustCaptureNow(s)).toBe(true);
    const steps = legalSteps(s);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toEqual({ from: cIdx(4, 3), to: cIdx(2, 5), capture: cIdx(3, 4) });
  });

  it('连续跳吃：跳完还能跳时必须继续，由同一棋子走', () => {
    const s = empty();
    put(s, 6, 1, 0);
    put(s, 5, 2, 1);
    put(s, 3, 4, 1);
    put(s, 6, 7, 0);
    const n1 = applyStep(s, { from: cIdx(6, 1), to: cIdx(4, 3), capture: cIdx(5, 2) })!;
    expect(n1.chain).toBe(cIdx(4, 3));
    expect(n1.turn).toBe(0);
    const next = legalSteps(n1);
    expect(next).toEqual([{ from: cIdx(4, 3), to: cIdx(2, 5), capture: cIdx(3, 4) }]);
    const n2 = applyStep(n1, next[0])!;
    expect(n2.chain).toBeNull();
    expect(n2.turn).toBe(1);
    expect(n2.board.filter((p) => p?.side === 1)).toHaveLength(0);
    expect(n2.winner).toBe(0);
  });

  it('到底线升王，王可向后走；普通子跳吃升王后结束回合', () => {
    const s = empty();
    put(s, 1, 2, 0);
    const n = applyStep(s, { from: cIdx(1, 2), to: cIdx(0, 1), capture: null })!;
    expect(n.board[cIdx(0, 1)]?.king).toBe(true);
    const k = empty();
    put(k, 3, 3, 0, true);
    expect(legalSteps(k)).toHaveLength(4);

    const p = empty();
    put(p, 2, 3, 0);
    put(p, 1, 4, 1);
    put(p, 1, 6, 1);
    const q = applyStep(p, { from: cIdx(2, 3), to: cIdx(0, 5), capture: cIdx(1, 4) })!;
    expect(q.board[cIdx(0, 5)]?.king).toBe(true);
    expect(q.chain).toBeNull();
    expect(q.turn).toBe(1);
  });

  it('王可以向后跳吃', () => {
    const s = empty();
    put(s, 3, 3, 0, true);
    put(s, 4, 4, 1);
    expect(legalSteps(s)).toEqual([{ from: cIdx(3, 3), to: cIdx(5, 5), capture: cIdx(4, 4) }]);
  });

  it('人机与提示给出合法完整回合，提示不改局面', () => {
    const s = createCheckers();
    const before = JSON.stringify(s);
    for (const level of ['easy', 'medium'] as const) {
      const t = aiCheckersTurn(s, level, () => 0.4)!;
      expect(applyTurn(s, t)).not.toBeNull();
      expect(fullTurns(s).some((x) => JSON.stringify(x) === JSON.stringify(t))).toBe(true);
    }
    const h = hintCheckers(s);
    expect(h.steps.length).toBeGreaterThan(0);
    expect(h.reason).toContain('不会代走');
    expect(JSON.stringify(s)).toBe(before);
  });
});
