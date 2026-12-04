import { describe, expect, it } from 'vitest';
import {
  allCards,
  canMove,
  dealOpenCell,
  emptyCells,
  hintOpenCell,
  isWon,
  maxMoveSize,
  moveCards,
  undoMove,
  type CellCard,
  type OpenCellState,
} from './openCell';

function card(suit: CellCard['suit'], rank: CellCard['rank']): CellCard {
  return { id: suit + rank + '-' + Math.random().toString(16).slice(2), suit, rank };
}

function blank(extra?: Partial<OpenCellState>): OpenCellState {
  return {
    columns: [[], [], [], [], [], [], [], []],
    cells: [null, null, null, null],
    foundations: [[], [], [], []],
    history: [],
    ...extra,
  };
}

describe('空当接龙', () => {
  it('发牌 52 张不重复，前四列 7 张、后四列 6 张，四个空位与归位', () => {
    const s = dealOpenCell(2026);
    expect(s.columns).toHaveLength(8);
    expect(s.columns.slice(0, 4).every((c) => c.length === 7)).toBe(true);
    expect(s.columns.slice(4).every((c) => c.length === 6)).toBe(true);
    expect(s.cells).toEqual([null, null, null, null]);
    expect(s.foundations.every((f) => f.length === 0)).toBe(true);
    const ids = allCards(s).map((c) => c.suit + c.rank);
    expect(ids).toHaveLength(52);
    expect(new Set(ids).size).toBe(52);
  });

  it('空归位只收对应花色 A，随后同花升序；列上须异色降序', () => {
    const ace = card('S', 1);
    const two = card('S', 2);
    const s = blank({ columns: [[ace], [two], [], [], [], [], [], []] });
    expect(canMove(s, { kind: 'col', i: 0, index: 0 }, { kind: 'found', i: 0 })).toBe(true);
    expect(canMove(s, { kind: 'col', i: 1, index: 0 }, { kind: 'found', i: 0 })).toBe(false);
    const withAce = moveCards(s, { kind: 'col', i: 0, index: 0 }, { kind: 'found', i: 0 });
    expect(canMove(withAce, { kind: 'col', i: 1, index: 0 }, { kind: 'found', i: 0 })).toBe(true);
    const redQ = card('H', 12);
    const blackJ = card('S', 11);
    const redJ = card('D', 11);
    const t = blank({ columns: [[redQ], [blackJ], [redJ], [], [], [], [], []] });
    expect(canMove(t, { kind: 'col', i: 1, index: 0 }, { kind: 'col', i: 0, index: 0 })).toBe(true);
    expect(canMove(t, { kind: 'col', i: 2, index: 0 }, { kind: 'col', i: 0, index: 0 })).toBe(false);
  });

  it('空位只能放一张；序列长度受空位与空列限制', () => {
    const a = card('S', 5);
    const b = card('H', 4);
    const s = blank({
      columns: [[a, b], [], [], [], [], [], [], []],
      cells: [card('D', 9), card('C', 8), card('H', 7), null],
    });
    expect(canMove(s, { kind: 'col', i: 0, index: 1 }, { kind: 'cell', i: 3 })).toBe(true);
    expect(canMove(s, { kind: 'col', i: 0, index: 0 }, { kind: 'cell', i: 3 })).toBe(false);
    expect(emptyCells(s)).toBe(1);
    expect(maxMoveSize(s, false)).toBe(2 * 2 ** 7);
    const tight = blank({
      columns: [
        [card('S', 8), card('H', 7), card('S', 6), card('H', 5)],
        [card('C', 6)],
        [card('C', 2)],
        [card('D', 2)],
        [card('C', 3)],
        [card('D', 3)],
        [card('C', 4)],
        [card('D', 4)],
      ],
      cells: [card('S', 10), card('H', 10), card('C', 10), card('D', 10)],
    });
    expect(maxMoveSize(tight, false)).toBe(1);
    expect(canMove(tight, { kind: 'col', i: 0, index: 2 }, { kind: 'col', i: 1, index: 0 })).toBe(false);
    expect(canMove(tight, { kind: 'col', i: 0, index: 3 }, { kind: 'col', i: 1, index: 0 })).toBe(true);
  });

  it('撤销恢复上一局面；构造局可归位取胜；提示不称最优', () => {
    const ace = card('S', 1);
    let s = blank({ columns: [[ace], [], [], [], [], [], [], []] });
    s = moveCards(s, { kind: 'col', i: 0, index: 0 }, { kind: 'found', i: 0 });
    expect(s.foundations[0][0].rank).toBe(1);
    const undone = undoMove(s);
    expect(undone.foundations[0]).toHaveLength(0);
    expect(undone.columns[0][0].rank).toBe(1);
    expect(undoMove(undone)).toEqual(undone);

    const foundations = (['S', 'H', 'D', 'C'] as const).map((suit) =>
      Array.from({ length: 13 }, (_, i) => card(suit, (i + 1) as CellCard['rank'])),
    );
    const won = blank({ foundations });
    expect(isWon(won)).toBe(true);
    const almost = blank({
      foundations: foundations.map((f, i) => (i === 0 ? f.slice(0, 12) : f)),
      cells: [card('S', 13), null, null, null],
    });
    const done = moveCards(almost, { kind: 'cell', i: 0 }, { kind: 'found', i: 0 });
    expect(isWon(done)).toBe(true);
    const hint = hintOpenCell(almost);
    expect(hint).not.toBeNull();
    expect(hint!.reason).not.toMatch(/最优|必胜/);
  });
});
