/** 空当接龙：8 列、4 空位、4 归位，可撤销。标准花色交替降序与同花升序归位。 */

export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
export type CellCard = { id: string; suit: Suit; rank: Rank };

export type OpenCellState = {
  columns: CellCard[][];
  cells: (CellCard | null)[];
  foundations: CellCard[][];
  history: string[];
};

export type PileRef =
  | { kind: 'cell'; i: number }
  | { kind: 'found'; i: number }
  | { kind: 'col'; i: number; index: number };

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const SUIT_SYM: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_LABEL: Record<Rank, string> = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10', 11: 'J', 12: 'Q', 13: 'K',
};

export function isRed(suit: Suit): boolean {
  return suit === 'H' || suit === 'D';
}

export function cardLabel(c: CellCard): string {
  return SUIT_SYM[c.suit] + RANK_LABEL[c.rank];
}

export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeDeck(): CellCard[] {
  const deck: CellCard[] = [];
  for (const suit of SUITS) {
    for (let r = 1; r <= 13; r++) deck.push({ id: suit + r, suit, rank: r as Rank });
  }
  return deck;
}

function shuffle<T>(arr: T[], rand: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

function snapshot(s: OpenCellState): string {
  return JSON.stringify({
    columns: s.columns,
    cells: s.cells,
    foundations: s.foundations,
  });
}

export function parseSnapshot(raw: string): Pick<OpenCellState, 'columns' | 'cells' | 'foundations'> {
  return JSON.parse(raw) as Pick<OpenCellState, 'columns' | 'cells' | 'foundations'>;
}

export function dealOpenCell(seed = 1): OpenCellState {
  const deck = shuffle(makeDeck(), mulberry32(seed >>> 0));
  const columns: CellCard[][] = Array.from({ length: 8 }, () => []);
  deck.forEach((c, i) => columns[i % 8].push(c));
  return {
    columns,
    cells: [null, null, null, null],
    foundations: [[], [], [], []],
    history: [],
  };
}

export function cloneState(s: OpenCellState): OpenCellState {
  return {
    columns: s.columns.map((col) => col.slice()),
    cells: s.cells.slice(),
    foundations: s.foundations.map((f) => f.slice()),
    history: s.history.slice(),
  };
}

export function isWon(s: OpenCellState): boolean {
  return s.foundations.every((f) => f.length === 13);
}

export function emptyCells(s: OpenCellState): number {
  return s.cells.filter((c) => !c).length;
}

export function emptyCols(s: OpenCellState, except = -1): number {
  return s.columns.filter((col, i) => i !== except && col.length === 0).length;
}

/** 可移动的最长序列： (空位数+1) × 2^空列数；若目标是空列，空列数少算 1。 */
export function maxMoveSize(s: OpenCellState, destEmptyCol: boolean): number {
  const cols = emptyCols(s) - (destEmptyCol ? 1 : 0);
  return (emptyCells(s) + 1) * 2 ** Math.max(0, cols);
}

function stackOk(upper: CellCard, lower: CellCard): boolean {
  return upper.rank === lower.rank - 1 && isRed(upper.suit) !== isRed(lower.suit);
}

export function sequenceFrom(col: CellCard[], index: number): CellCard[] | null {
  if (index < 0 || index >= col.length) return null;
  const seq = col.slice(index);
  for (let i = 0; i < seq.length - 1; i++) {
    if (!stackOk(seq[i + 1], seq[i])) return null;
  }
  return seq;
}

function cardsAt(s: OpenCellState, from: PileRef): CellCard[] {
  if (from.kind === 'cell') {
    const c = s.cells[from.i];
    return c ? [c] : [];
  }
  if (from.kind === 'found') {
    const pile = s.foundations[from.i];
    return pile.length ? [pile[pile.length - 1]] : [];
  }
  return sequenceFrom(s.columns[from.i], from.index) ?? [];
}

function canOntoFoundation(card: CellCard, pile: CellCard[], suitIndex: number): boolean {
  if (pile.length === 0) return card.rank === 1 && card.suit === SUITS[suitIndex];
  const top = pile[pile.length - 1];
  return card.suit === top.suit && card.rank === top.rank + 1;
}

function canOntoColumn(card: CellCard, col: CellCard[]): boolean {
  if (col.length === 0) return true;
  return stackOk(card, col[col.length - 1]);
}

export function canMove(s: OpenCellState, from: PileRef, to: PileRef): boolean {
  if (from.kind === to.kind && from.i === to.i) return false;
  const seq = cardsAt(s, from);
  if (!seq.length) return false;
  if (to.kind === 'cell') {
    if (seq.length !== 1) return false;
    return s.cells[to.i] == null;
  }
  if (to.kind === 'found') {
    if (seq.length !== 1) return false;
    return canOntoFoundation(seq[0], s.foundations[to.i], to.i);
  }
  const destEmpty = s.columns[to.i].length === 0;
  if (seq.length > maxMoveSize(s, destEmpty)) return false;
  return canOntoColumn(seq[0], s.columns[to.i]);
}

function removeFrom(s: OpenCellState, from: PileRef, count: number): void {
  if (from.kind === 'cell') s.cells[from.i] = null;
  else if (from.kind === 'found') s.foundations[from.i].pop();
  else s.columns[from.i].splice(from.index, count);
}

export function moveCards(s: OpenCellState, from: PileRef, to: PileRef): OpenCellState {
  if (!canMove(s, from, to)) return s;
  const next = cloneState(s);
  const snap = snapshot(s);
  const seq = cardsAt(next, from);
  removeFrom(next, from, seq.length);
  if (to.kind === 'cell') next.cells[to.i] = seq[0];
  else if (to.kind === 'found') next.foundations[to.i].push(seq[0]);
  else next.columns[to.i].push(...seq);
  next.history = s.history.concat(snap);
  if (next.history.length > 200) next.history = next.history.slice(-200);
  return next;
}

export function undoMove(s: OpenCellState): OpenCellState {
  if (!s.history.length) return s;
  const raw = s.history[s.history.length - 1];
  const prev = parseSnapshot(raw);
  return {
    columns: prev.columns.map((c) => c.slice()),
    cells: prev.cells.slice(),
    foundations: prev.foundations.map((f) => f.slice()),
    history: s.history.slice(0, -1),
  };
}

export type HintMove = { from: PileRef; to: PileRef; reason: string };

export function hintOpenCell(s: OpenCellState): HintMove | null {
  const refs: PileRef[] = [];
  s.cells.forEach((c, i) => { if (c) refs.push({ kind: 'cell', i }); });
  s.columns.forEach((col, i) => {
    for (let index = 0; index < col.length; index++) {
      if (sequenceFrom(col, index)) refs.push({ kind: 'col', i, index });
    }
  });
  const dests: PileRef[] = [
    ...[0, 1, 2, 3].map((i) => ({ kind: 'found' as const, i })),
    ...[0, 1, 2, 3].map((i) => ({ kind: 'cell' as const, i })),
    ...s.columns.map((_, i) => ({ kind: 'col' as const, i, index: Math.max(0, s.columns[i].length - 1) })),
  ];
  for (const from of refs) {
    for (const to of dests) {
      if (to.kind === 'found' && canMove(s, from, to)) {
        return { from, to, reason: '可将' + cardLabel(cardsAt(s, from)[0]) + '送入归位；提示不代走，也不称唯一解。' };
      }
    }
  }
  for (const from of refs) {
    for (const to of dests) {
      if (to.kind === 'col' && canMove(s, from, to)) {
        return { from, to, reason: '可将一组牌接到另一列；这只是入门建议，不会代走。' };
      }
    }
  }
  return null;
}

export function allCards(s: OpenCellState): CellCard[] {
  return [
    ...s.columns.flat(),
    ...s.cells.filter((c): c is CellCard => !!c),
    ...s.foundations.flat(),
  ];
}
