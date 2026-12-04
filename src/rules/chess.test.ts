import { describe, expect, it } from 'vitest';
import {
  allLegalMoves,
  aiMove,
  alg,
  evaluateEnd,
  hintMove,
  initialGame,
  isChecked,
  isLegalMove,
  playMove,
  type ChessGame,
  type Move,
  type Piece,
} from './chess';

function sq(algStr: string): { r: number; c: number } {
  const c = algStr.charCodeAt(0) - 97;
  const r = 8 - Number(algStr[1]);
  return { r, c };
}

function mv(from: string, to: string, promo?: Move['promo']): Move {
  return { from: sq(from), to: sq(to), promo };
}

function play(g: ChessGame, ...steps: string[]): ChessGame {
  let cur = g;
  for (const step of steps) {
    const promo = step.includes('=') ? (step.slice(-1) as Move['promo']) : undefined;
    const body = promo ? step.slice(0, -2) : step;
    const [from, to] = body.split('-');
    const next = playMove(cur, mv(from, to, promo));
    expect(next, step).toBeTruthy();
    cur = next!;
  }
  return cur;
}

function place(fenLike: Array<[string, Piece]>): ChessGame {
  const g = initialGame();
  for (const row of g.board) row.fill(null);
  g.castle = { wk: false, wq: false, bk: false, bq: false };
  for (const [a, p] of fenLike) {
    const s = sq(a);
    g.board[s.r][s.c] = p;
  }
  return g;
}

describe('国际象棋基本走法', () => {
  it('开局 20 着：兵两格、马跳，且白先行', () => {
    const g = initialGame();
    expect(g.turn).toBe('w');
    expect(allLegalMoves(g)).toHaveLength(20);
    const e4 = playMove(g, mv('e2', 'e4'));
    expect(e4?.board[sq('e4').r][sq('e4').c]?.kind).toBe('P');
    expect(e4?.board[sq('e2').r][sq('e2').c]).toBeNull();
    expect(e4?.ep && alg(e4.ep)).toBe('e3');
    const nf3 = playMove(g, mv('g1', 'f3'));
    expect(nf3?.board[sq('f3').r][sq('f3').c]?.kind).toBe('N');
  });

  it('不能把自己走成被将军', () => {
    const g = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['e8', { side: 'b', kind: 'K' }],
      ['d2', { side: 'w', kind: 'P' }],
      ['a5', { side: 'b', kind: 'B' }],
    ]);
    expect(isLegalMove(g, mv('d2', 'd3'))).toBe(false);
    expect(isLegalMove(g, mv('e1', 'f1'))).toBe(true);
  });
});

describe('王车易位、吃过路兵、升变', () => {
  it('短易位与长易位在路径畅通且不经过将军时合法', () => {
    const g = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['a1', { side: 'w', kind: 'R' }],
      ['h1', { side: 'w', kind: 'R' }],
      ['e8', { side: 'b', kind: 'K' }],
    ]);
    g.castle = { wk: true, wq: true, bk: false, bq: false };
    const short = playMove(g, mv('e1', 'g1'));
    expect(short?.board[sq('g1').r][sq('g1').c]?.kind).toBe('K');
    expect(short?.board[sq('f1').r][sq('f1').c]?.kind).toBe('R');
    expect(short?.board[sq('h1').r][sq('h1').c]).toBeNull();
    expect(short?.castle.wk).toBe(false);
    const long = playMove(g, mv('e1', 'c1'));
    expect(long?.board[sq('c1').r][sq('c1').c]?.kind).toBe('K');
    expect(long?.board[sq('d1').r][sq('d1').c]?.kind).toBe('R');
  });

  it('被将军或路径被攻击、有子阻挡时不能易位', () => {
    const checked = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['h1', { side: 'w', kind: 'R' }],
      ['e8', { side: 'b', kind: 'K' }],
      ['e5', { side: 'b', kind: 'R' }],
    ]);
    checked.castle = { wk: true, wq: false, bk: false, bq: false };
    expect(isChecked(checked.board, 'w')).toBe(true);
    expect(isLegalMove(checked, mv('e1', 'g1'))).toBe(false);

    const through = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['h1', { side: 'w', kind: 'R' }],
      ['e8', { side: 'b', kind: 'K' }],
      ['f5', { side: 'b', kind: 'R' }],
    ]);
    through.castle = { wk: true, wq: false, bk: false, bq: false };
    expect(isLegalMove(through, mv('e1', 'g1'))).toBe(false);

    const blocked = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['h1', { side: 'w', kind: 'R' }],
      ['f1', { side: 'w', kind: 'B' }],
      ['e8', { side: 'b', kind: 'K' }],
    ]);
    blocked.castle = { wk: true, wq: false, bk: false, bq: false };
    expect(isLegalMove(blocked, mv('e1', 'g1'))).toBe(false);
  });

  it('刚走两格的兵可被过路兵吃，隔一手则失效', () => {
    let g = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['e8', { side: 'b', kind: 'K' }],
      ['e5', { side: 'w', kind: 'P' }],
      ['d7', { side: 'b', kind: 'P' }],
    ]);
    g.turn = 'b';
    g = play(g, 'd7-d5');
    expect(g.ep && alg(g.ep)).toBe('d6');
    const ep = playMove(g, mv('e5', 'd6'));
    expect(ep?.board[sq('d6').r][sq('d6').c]?.side).toBe('w');
    expect(ep?.board[sq('d5').r][sq('d5').c]).toBeNull();

    g = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['e8', { side: 'b', kind: 'K' }],
      ['e5', { side: 'w', kind: 'P' }],
      ['d7', { side: 'b', kind: 'P' }],
      ['a7', { side: 'b', kind: 'P' }],
      ['h2', { side: 'w', kind: 'P' }],
    ]);
    g.turn = 'b';
    g = play(g, 'd7-d5', 'h2-h3');
    expect(g.ep).toBeNull();
    expect(isLegalMove(g, mv('e5', 'd6'))).toBe(false);
  });

  it('兵到底线必须升变，可选后或其它子', () => {
    const g = place([
      ['e1', { side: 'w', kind: 'K' }],
      ['e8', { side: 'b', kind: 'K' }],
      ['a7', { side: 'w', kind: 'P' }],
    ]);
    const queen = playMove(g, mv('a7', 'a8', 'Q'));
    expect(queen?.board[sq('a8').r][sq('a8').c]).toEqual({ side: 'w', kind: 'Q' });
    const knight = playMove(g, mv('a7', 'a8', 'N'));
    expect(knight?.board[sq('a8').r][sq('a8').c]?.kind).toBe('N');
    // 未指定时按后处理
    const def = playMove(g, mv('a7', 'a8'));
    expect(def?.board[sq('a8').r][sq('a8').c]?.kind).toBe('Q');
  });
});

describe('将死、逼和与提示', () => {
  it('愚人配可形成将死', () => {
    const g = play(initialGame(), 'f2-f3', 'e7-e6', 'g2-g4', 'd8-h4');
    expect(g.ended).toBe('checkmate');
    expect(isChecked(g.board, 'w')).toBe(true);
    expect(allLegalMoves(g)).toHaveLength(0);
  });

  it('无子可动且未被将军为逼和', () => {
    const g = place([
      ['a8', { side: 'b', kind: 'K' }],
      ['b6', { side: 'w', kind: 'K' }],
      ['c7', { side: 'w', kind: 'Q' }],
    ]);
    g.turn = 'b';
    expect(playMove(g, mv('b6', 'b6'))).toBeNull();
    expect(evaluateEnd(g)).toBe('stalemate');
  });

  it('提示与人机只给出合法着，不自动改盘，也不声称最优', () => {
    const g = initialGame();
    const hint = hintMove(g);
    expect(hint).toBeTruthy();
    expect(isLegalMove(g, hint!.move)).toBe(true);
    expect(hint!.reason).not.toMatch(/最优|必胜/);
    expect(g.board[6][4]?.kind).toBe('P'); // 提示不走子
    const ai = aiMove(g);
    expect(ai && isLegalMove(g, ai)).toBe(true);
    expect(initialGame().board[6][4]?.kind).toBe('P');
  });
});
