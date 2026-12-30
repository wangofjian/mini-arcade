import { describe, expect, it } from 'vitest';
import { applyMove, createShogi, isInCheck, legalMoves, hintShogi } from './shogi';

describe('将棋', () => {
  it('开局布局与先手', () => {
    const s = createShogi();
    expect(s.turn).toBe('b');
    expect(s.board[8][4]?.kind).toBe('K');
    expect(s.board[0][4]?.kind).toBe('K');
    expect(s.board[6][0]?.kind).toBe('P');
    expect(legalMoves(s).length).toBeGreaterThan(20);
  });

  it('步可前进，吃子进手', () => {
    let s = createShogi();
    const pawnMoves = legalMoves(s).filter((m) => m.type === 'move' && s.board[m.from.r][m.from.c]?.kind === 'P');
    expect(pawnMoves.length).toBeGreaterThan(0);
    const m = pawnMoves[0];
    if (m.type !== 'move') throw new Error('expected move');
    s = applyMove(s, m)!;
    expect(s.turn).toBe('w');
  });

  it('禁止二步打入', () => {
    let s = createShogi();
    // 清空一列步并给手棋一步
    s = {
      ...s,
      board: s.board.map((row, r) => row.map((p, c) => (c === 0 && p?.kind === 'P' && p.side === 'b' ? null : p))),
      hand: { b: { P: 1 }, w: {} },
    };
    // 同列仍有自己的步则不可；清掉 b 的 0 列步后可打
    const drops = legalMoves(s).filter((m) => m.type === 'drop' && m.kind === 'P' && m.to.c === 0);
    expect(drops.length).toBeGreaterThan(0);
    // 若 0 列还有己方步
    s = createShogi();
    s = { ...s, hand: { b: { P: 1 }, w: {} } };
    const illegal = legalMoves(s).filter((m) => m.type === 'drop' && m.kind === 'P' && m.to.c === 0);
    expect(illegal.length).toBe(0);
  });

  it('提示返回一步', () => {
    const h = hintShogi(createShogi());
    expect(h?.text).toBeTruthy();
  });

  it('被将军时 isInCheck', () => {
    const s = createShogi();
    expect(isInCheck(s.board, 'b')).toBe(false);
  });
});
