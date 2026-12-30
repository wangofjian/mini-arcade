import { describe, expect, it } from 'vitest';
import { applyMove, legalMoves, type SgKind, type SgPiece, type SgSide, type SgState } from './shogi';

type Spec = [number, number, SgSide, SgKind];

function position(pieces: Spec[], hand: SgState['hand'], turn: SgSide = 'b'): SgState {
  const board: (SgPiece | null)[][] = Array.from({ length: 9 }, () => Array(9).fill(null));
  for (const [r, c, side, kind] of pieces) board[r][c] = { side, kind };
  return { board, turn, hand, winner: null, winReason: '', checked: false };
}

const dropAt = (s: SgState, kind: SgKind, r: number, c: number) =>
  legalMoves(s).some((m) => m.type === 'drop' && m.kind === kind && m.to.r === r && m.to.c === c);

describe('将棋打步诘', () => {
  // 后手玉在 (0,4)，两侧 (0,3)、(0,5) 被自己的香堵住；先手金在 (2,4) 保护打入点 (1,4)，并控制 (1,3)、(1,5)
  const mate: Spec[] = [
    [0, 4, 'w', 'K'], [0, 3, 'w', 'L'], [0, 5, 'w', 'L'],
    [2, 4, 'b', 'G'], [8, 8, 'b', 'K'],
  ];

  it('步打入直接将死为非法', () => {
    const s = position(mate, { b: { P: 1 }, w: {} });
    expect(dropAt(s, 'P', 1, 4)).toBe(false);
    expect(applyMove(s, { type: 'drop', kind: 'P', to: { r: 1, c: 4 } })).toBeNull();
  });

  it('同样位置用金打入将死合法', () => {
    const s = position(mate, { b: { G: 1 }, w: {} });
    expect(dropAt(s, 'G', 1, 4)).toBe(true);
    const n = applyMove(s, { type: 'drop', kind: 'G', to: { r: 1, c: 4 } });
    expect(n?.winner).toBe('b');
  });

  it('步打入只是将军、对方能应将时合法', () => {
    // 去掉 (0,5) 的香，玉可以逃到 (0,5)
    const s = position(mate.filter(([r, c]) => !(r === 0 && c === 5)), { b: { P: 1 }, w: {} });
    expect(dropAt(s, 'P', 1, 4)).toBe(true);
    const n = applyMove(s, { type: 'drop', kind: 'P', to: { r: 1, c: 4 } });
    expect(n?.checked).toBe(true);
    expect(n?.winner).toBeNull();
  });

  it('步打入将军但对方能吃掉无保护的步时合法', () => {
    // 去掉保护的金：玉可吃 (1,4) 的步
    const s = position(mate.filter(([r, c]) => !(r === 2 && c === 4)), { b: { P: 1 }, w: {} });
    expect(dropAt(s, 'P', 1, 4)).toBe(true);
  });

  it('走动的步将死合法（非打入）', () => {
    // 先手步在 (2,4)，向前走到 (1,4) 将死
    const t = position([...mate, [2, 4, 'b', 'P'], [2, 5, 'b', 'G']] as Spec[], { b: {}, w: {} });
    const mv = legalMoves(t).find((m) => m.type === 'move' && m.from.r === 2 && m.from.c === 4 && m.to.r === 1 && m.to.c === 4);
    expect(mv).toBeTruthy();
    const n = applyMove(t, mv!);
    expect(n?.winner).toBe('b');
  });
});
