import { describe, expect, it } from 'vitest';
import {
  allCells,
  allLegalMoves,
  aiMove,
  applyMove,
  createTiaoqi,
  destCells,
  hintMove,
  homeCells,
  hopDests,
  isBoardCell,
  keyOf,
  legalMovesFrom,
  stepDests,
  type Axial,
  type TiaoqiState,
} from './tiaoqi';

function at(q: number, r: number): Axial {
  return { q, r };
}

function stateWith(pieces: TiaoqiState['pieces'], turn: 1 | 2 = 1): TiaoqiState {
  return { turn, pieces, ended: null };
}

describe('中国跳棋棋盘与二人营地', () => {
  it('六角星共 121 点，双方营地各 10 点且相对', () => {
    expect(allCells()).toHaveLength(121);
    expect(homeCells(1)).toHaveLength(10);
    expect(homeCells(2)).toHaveLength(10);
    expect(destCells(1).map(keyOf).sort()).toEqual(homeCells(2).map(keyOf).sort());
    const start = createTiaoqi();
    expect(start.pieces[1]).toHaveLength(10);
    expect(start.pieces[2]).toHaveLength(10);
    expect(start.turn).toBe(1);
    expect(start.ended).toBeNull();
  });

  it('开局棋子都能走邻格或短跳，且不会走出棋盘', () => {
    const start = createTiaoqi();
    const moves = allLegalMoves(start);
    expect(moves.length).toBeGreaterThan(0);
    for (const m of moves) {
      expect(allCells().some((c) => c.q === m.to.q && c.r === m.to.r)).toBe(true);
    }
  });
});

describe('短跳、连跳与禁远程跳', () => {
  it('邻格空则可走一步', () => {
    const s = stateWith({ 1: [at(0, 0)], 2: [at(0, -6)] });
    expect(stepDests(s, at(0, 0)).some((c) => c.q === 1 && c.r === 0)).toBe(true);
  });

  it('可越过相邻子落到紧邻空点，并可连跳', () => {
    const s = stateWith({ 1: [at(0, 0)], 2: [at(1, 0), at(3, 0)] });
    const hops = hopDests(s, at(0, 0));
    expect(hops.some((c) => c.q === 2 && c.r === 0)).toBe(true);
    expect(hops.some((c) => c.q === 4 && c.r === 0)).toBe(true);
  });

  it('不允许隔着空点的远程跳', () => {
    const s = stateWith({ 1: [at(0, 0)], 2: [at(2, 0)] });
    const hops = hopDests(s, at(0, 0));
    expect(hops.some((c) => c.q === 4 && c.r === 0)).toBe(false);
    expect(hops).toHaveLength(0);
  });
});

describe('胜负、提示与人机', () => {
  it('十子全部进入对岸营地即获胜', () => {
    const dest = destCells(1);
    const destSet = new Set(dest.map(keyOf));
    let entry = dest[0];
    let from: Axial | null = null;
    for (const d of dest) {
      for (const n of [at(d.q + 1, d.r), at(d.q - 1, d.r), at(d.q, d.r + 1), at(d.q, d.r - 1), at(d.q + 1, d.r - 1), at(d.q - 1, d.r + 1)]) {
        if (destSet.has(keyOf(n)) || !isBoardCell(n.q, n.r)) continue;
        from = n;
        entry = d;
        break;
      }
      if (from) break;
    }
    expect(from).toBeTruthy();
    const almost = dest.filter((c) => keyOf(c) !== keyOf(entry));
    const ready = stateWith({ 1: [...almost, from!], 2: [at(0, 0)] });
    const legal = legalMovesFrom(ready, from!).find((m) => m.to.q === entry.q && m.to.r === entry.r);
    expect(legal).toBeTruthy();
    const next = applyMove(ready, legal!);
    expect(next?.ended).toBe(1);
  });

  it('提示只给出合法着且不改盘，措辞不称最优', () => {
    const s = createTiaoqi();
    const snap = JSON.stringify(s);
    const hint = hintMove(s);
    expect(hint).toBeTruthy();
    expect(legalMovesFrom(s, hint!.move.from).some((m) => m.to.q === hint!.move.to.q && m.to.r === hint!.move.to.r)).toBe(true);
    expect(hint!.reason).not.toMatch(/最优|必胜/);
    expect(JSON.stringify(s)).toBe(snap);
    const ai = aiMove(s);
    expect(ai).toBeTruthy();
    const played = applyMove(s, ai!);
    expect(played).toBeTruthy();
    expect(JSON.stringify(s)).toBe(snap);
  });
});
