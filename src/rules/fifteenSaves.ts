/** 十五款游戏的本机对局存档：键名、结构校验与恢复时的隐私遮罩。损坏存档一律返回 null，游戏回到新局。 */

import {
  intOrNull, isArr, isBool, isInt, isNum, isObj, isStr, isStrArr, oneOf,
} from './matchSave';
import type { ChessGame } from './chess';
import type { GoState } from './go';
import type { LandlordState } from './landlord';
import { allCells, keyOf, type TiaoqiState } from './tiaoqi';
import type { JungleState } from './jungleChess';
import type { CheckersState } from './checkers';
import type { MancalaState } from './mancala';
import type { WallPathState } from './wallPath';
import type { BackgammonState } from './backgammon';
import type { BluffState } from './diceBluff';
import { DS_COLUMNS, DS_HEIGHT, type DsState } from './diceStop';
import { PLANE_COUNT, canPlace, type Plane, type PlaneDir } from './planeStrike';
import type { NdState } from './numberDeduce';
import { WORD_PAIRS, type WordSpyState } from './wordSpy';
import type { PromptState } from './partyPrompt';

export const FIFTEEN_SAVE_KEYS = {
  chess: 'chess-match',
  go: 'go-match',
  landlord: 'landlord-match',
  tiaoqi: 'tiaoqi-match',
  jungleChess: 'jungle-chess-match',
  checkers: 'checkers-match',
  mancala: 'mancala-match',
  wallPath: 'wall-path-match',
  backgammon: 'backgammon-match',
  diceBluff: 'dice-bluff-match',
  diceStop: 'dice-stop-match',
  planeStrike: 'plane-strike-match',
  numberDeduce: 'number-deduce-match',
  wordSpy: 'word-spy-match',
  partyPrompt: 'party-prompt-match',
} as const;

const side01 = (x: unknown) => oneOf(x, [0, 1]);
const side01OrNull = (x: unknown) => x === null || side01(x);
const levelEM = (x: unknown) => oneOf(x, ['easy', 'medium']);
const isSq = (x: unknown, n = 8) => isObj(x) && isInt(x.r, 0, n - 1) && isInt(x.c, 0, n - 1);

function historyOf<T>(x: unknown, check: (v: unknown) => v is T, max = 2000): T[] {
  return Array.isArray(x) ? x.filter(check).slice(-max) : [];
}

// ---------------- 国际象棋 ----------------

export type ChessSave = {
  game: ChessGame;
  mode: 'ai' | 'two';
  human: 'w' | 'b';
  last: { from: { r: number; c: number }; to: { r: number; c: number } } | null;
};

export function isChessGame(g: unknown): g is ChessGame {
  if (!isObj(g)) return false;
  const piece = (p: unknown) => p === null || (isObj(p) && oneOf(p.side, ['w', 'b']) && oneOf(p.kind, ['K', 'Q', 'R', 'B', 'N', 'P']));
  if (!isArr(g.board, (row) => isArr(row, piece, 8, 8), 8, 8)) return false;
  const flat = (g.board as ({ side: string; kind: string } | null)[][]).flat();
  if (flat.filter((p) => p?.kind === 'K' && p.side === 'w').length !== 1) return false;
  if (flat.filter((p) => p?.kind === 'K' && p.side === 'b').length !== 1) return false;
  if (!oneOf(g.turn, ['w', 'b'])) return false;
  const c = g.castle;
  if (!isObj(c) || !isBool(c.wk) || !isBool(c.wq) || !isBool(c.bk) || !isBool(c.bq)) return false;
  if (!(g.ep === null || isSq(g.ep))) return false;
  if (!isInt(g.halfmove, 0, 100000) || !isInt(g.fullmove, 1, 100000)) return false;
  if (!(g.ended === null || oneOf(g.ended, ['checkmate', 'stalemate', 'draw']))) return false;
  return true;
}

export function validateChessSave(data: unknown): ChessSave | null {
  if (!isObj(data) || !isChessGame(data.game)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !oneOf(data.human, ['w', 'b'])) return null;
  let last: ChessSave['last'] = null;
  if (data.last !== null && data.last !== undefined) {
    const l = data.last;
    if (!isObj(l) || !isSq(l.from) || !isSq(l.to)) return null;
    last = { from: l.from as { r: number; c: number }, to: l.to as { r: number; c: number } };
  }
  return { game: data.game, mode: data.mode, human: data.human, last };
}

// ---------------- 围棋入门 ----------------

export type GoSave = { state: GoState; humanBoth: boolean };

export function isGoState(s: unknown): s is GoState {
  if (!isObj(s)) return false;
  if (!isArr(s.board, (c) => oneOf(c, [0, 1, 2]), 81, 81)) return false;
  if (!(s.previous === null || isArr(s.previous, (c) => oneOf(c, [0, 1, 2]), 81, 81))) return false;
  if (!oneOf(s.turn, [1, 2])) return false;
  if (!isInt(s.passes, 0, 10) || !isInt(s.ply, 0, 100000)) return false;
  if (!isArr(s.captures, (c) => isInt(c, 0, 10000), 3, 3)) return false;
  if (!isBool(s.ended)) return false;
  if (!(s.resigned === null || oneOf(s.resigned, [1, 2]))) return false;
  if (!isNum(s.komi) || !isStr(s.message, 2000)) return false;
  return true;
}

export function validateGoSave(data: unknown): GoSave | null {
  if (!isObj(data) || !isGoState(data.state) || !isBool(data.humanBoth)) return null;
  return { state: data.state, humanBoth: data.humanBoth };
}

// ---------------- 斗地主 ----------------

export type LandlordSave = { state: LandlordState; seed: number; round: number };

const isCard = (c: unknown) => isInt(c, 0, 53);

export function isLandlordState(s: unknown): s is LandlordState {
  if (!isObj(s)) return false;
  if (!isArr(s.hands, (h) => isArr(h, isCard, 20), 3, 3)) return false;
  if (!isArr(s.bottom, isCard, 3, 3)) return false;
  // 叫地主前底牌单独放；定地主后底牌已并入地主手牌，但仍保留在 bottom 里展示
  const inHands = (s.hands as number[][]).flat();
  if (new Set(inHands).size !== inHands.length) return false;
  if (s.landlord === -1) {
    const all = [...inHands, ...(s.bottom as number[])];
    if (new Set(all).size !== all.length) return false;
  } else if (!(s.bottom as number[]).every((c) => inHands.includes(c))) return false;
  if (!oneOf(s.phase, ['bid', 'play', 'done'])) return false;
  if (!isInt(s.turn, 0, 2) || !isInt(s.dealer, 0, 2) || !isInt(s.bidCount, 0, 3)) return false;
  if (!isInt(s.landlord, -1, 2) || !isInt(s.owner, -1, 2) || !isInt(s.passes, 0, 2)) return false;
  if (s.table !== null) {
    const t = s.table;
    if (!isObj(t) || !isStr(t.kind, 40) || !isNum(t.high) || !isInt(t.len, 0, 20) || !isArr(t.cards, isCard, 20, 1)) return false;
  }
  if (!(s.winner === null || oneOf(s.winner, ['地主', '农民']))) return false;
  if (!isArr(s.history, (h) => isObj(h) && isInt(h.seat, 0, 2) && isArr(h.cards, isCard, 20), 500)) return false;
  if (!isStr(s.message, 2000)) return false;
  return true;
}

export function validateLandlordSave(data: unknown): LandlordSave | null {
  if (!isObj(data) || !isLandlordState(data.state)) return null;
  if (!isInt(data.seed, 0, 0xffffffff) || !isInt(data.round, 0, 1e9)) return null;
  return { state: data.state, seed: data.seed, round: data.round };
}

// ---------------- 跳棋 ----------------

export type TiaoqiSave = { game: TiaoqiState; mode: 'ai' | 'two'; human: 1 | 2 };

const TIAOQI_CELLS = new Set(allCells().map(keyOf));

export function isTiaoqiState(s: unknown): s is TiaoqiState {
  if (!isObj(s) || !oneOf(s.turn, [1, 2])) return false;
  if (!(s.ended === null || oneOf(s.ended, [1, 2]))) return false;
  const p = s.pieces;
  if (!isObj(p)) return false;
  const seen = new Set<string>();
  for (const k of ['1', '2']) {
    const arr = p[k];
    if (!isArr(arr, (a) => isObj(a) && isInt(a.q, -8, 8) && isInt(a.r, -8, 8), 10, 10)) return false;
    for (const a of arr as { q: number; r: number }[]) {
      const key = keyOf(a);
      if (!TIAOQI_CELLS.has(key) || seen.has(key)) return false;
      seen.add(key);
    }
  }
  return true;
}

export function validateTiaoqiSave(data: unknown): TiaoqiSave | null {
  if (!isObj(data) || !isTiaoqiState(data.game)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !oneOf(data.human, [1, 2])) return null;
  return { game: data.game, mode: data.mode, human: data.human };
}

// ---------------- 斗兽棋 ----------------

export type JungleSave = { state: JungleState; history: JungleState[]; mode: 'ai' | 'two'; level: 'easy' | 'medium'; human: 0 | 1 };

export function isJungleState(s: unknown): s is JungleState {
  if (!isObj(s)) return false;
  const piece = (p: unknown) => p === null || (isObj(p) && side01(p.side) && isInt(p.rank, 1, 8));
  if (!isArr(s.board, piece, 63, 63)) return false;
  if (!side01(s.turn) || !side01OrNull(s.winner)) return false;
  if (!isStr(s.winReason, 200) || !isInt(s.moves, 0, 1e7)) return false;
  return true;
}

export function validateJungleSave(data: unknown): JungleSave | null {
  if (!isObj(data) || !isJungleState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !levelEM(data.level) || !side01(data.human)) return null;
  return { state: data.state, history: historyOf(data.history, isJungleState), mode: data.mode, level: data.level, human: data.human };
}

// ---------------- 国际跳棋 ----------------

export type CheckersSave = { state: CheckersState; history: CheckersState[]; mode: 'ai' | 'two'; level: 'easy' | 'medium'; human: 0 | 1 };

export function isCheckersState(s: unknown): s is CheckersState {
  if (!isObj(s)) return false;
  const piece = (p: unknown) => p === null || (isObj(p) && side01(p.side) && isBool(p.king));
  if (!isArr(s.board, piece, 64, 64)) return false;
  if (!side01(s.turn) || !side01OrNull(s.winner)) return false;
  if (!intOrNull(s.chain, 0, 63)) return false;
  if (!isInt(s.quiet, 0, 1e7) || !isInt(s.moves, 0, 1e7)) return false;
  return true;
}

export function validateCheckersSave(data: unknown): CheckersSave | null {
  if (!isObj(data) || !isCheckersState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !levelEM(data.level) || !side01(data.human)) return null;
  return { state: data.state, history: historyOf(data.history, isCheckersState), mode: data.mode, level: data.level, human: data.human };
}

// ---------------- 非洲播棋 ----------------

export type MancalaSave = { state: MancalaState; history: MancalaState[]; mode: 'ai' | 'two'; level: 'easy' | 'medium'; human: 0 | 1 };

export function isMancalaState(s: unknown): s is MancalaState {
  if (!isObj(s)) return false;
  if (!isArr(s.pits, (n) => isInt(n, 0, 48), 14, 14)) return false;
  if ((s.pits as number[]).reduce((a, b) => a + b, 0) !== 48) return false;
  if (!side01(s.turn)) return false;
  if (!(s.winner === null || s.winner === 'draw' || side01(s.winner))) return false;
  if (s.lastMove !== null) {
    const m = s.lastMove;
    if (!isObj(m) || !isInt(m.pit, 0, 13) || !isArr(m.path, (n) => isInt(n, 0, 13), 200) || !isBool(m.extra) || !isInt(m.captured, 0, 48)) return false;
  }
  return true;
}

export function validateMancalaSave(data: unknown): MancalaSave | null {
  if (!isObj(data) || !isMancalaState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !levelEM(data.level) || !side01(data.human)) return null;
  return { state: data.state, history: historyOf(data.history, isMancalaState), mode: data.mode, level: data.level, human: data.human };
}

// ---------------- 步步为营 ----------------

export type WallPathSave = { state: WallPathState; history: WallPathState[]; mode: 'ai' | 'two'; level: 'easy' | 'medium'; human: 0 | 1 };

const isWPos = (p: unknown) => isObj(p) && isInt(p.r, 0, 8) && isInt(p.c, 0, 8);

export function isWallPathState(s: unknown): s is WallPathState {
  if (!isObj(s)) return false;
  if (!isArr(s.pawns, isWPos, 2, 2)) return false;
  if (!isArr(s.wallsLeft, (n) => isInt(n, 0, 10), 2, 2)) return false;
  if (!isArr(s.walls, (w) => isObj(w) && oneOf(w.o, ['h', 'v']) && isInt(w.r, 0, 7) && isInt(w.c, 0, 7), 20)) return false;
  if (!side01(s.turn) || !side01OrNull(s.winner)) return false;
  return true;
}

export function validateWallPathSave(data: unknown): WallPathSave | null {
  if (!isObj(data) || !isWallPathState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !levelEM(data.level) || !side01(data.human)) return null;
  return { state: data.state, history: historyOf(data.history, isWallPathState), mode: data.mode, level: data.level, human: data.human };
}

// ---------------- 双陆棋 ----------------

export type BackgammonSave = { state: BackgammonState; history: BackgammonState[]; mode: 'ai' | 'two'; level: 'easy' | 'medium'; human: 0 | 1 };

export function isBackgammonState(s: unknown): s is BackgammonState {
  if (!isObj(s)) return false;
  if (!isArr(s.points, (n) => isInt(n, -15, 15), 24, 24)) return false;
  if (!isArr(s.bar, (n) => isInt(n, 0, 15), 2, 2) || !isArr(s.off, (n) => isInt(n, 0, 15), 2, 2)) return false;
  const pts = s.points as number[];
  const white = pts.reduce((a, n) => a + Math.max(0, n), 0) + (s.bar as number[])[0] + (s.off as number[])[0];
  const black = pts.reduce((a, n) => a + Math.max(0, -n), 0) + (s.bar as number[])[1] + (s.off as number[])[1];
  if (white !== 15 || black !== 15) return false;
  if (!side01(s.turn) || !side01OrNull(s.winner)) return false;
  if (!(s.dice === null || isArr(s.dice, (d) => isInt(d, 1, 6), 2, 2))) return false;
  if (!isArr(s.remaining, (d) => isInt(d, 1, 6), 4)) return false;
  return true;
}

export function validateBackgammonSave(data: unknown): BackgammonSave | null {
  if (!isObj(data) || !isBackgammonState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !levelEM(data.level) || !side01(data.human)) return null;
  return { state: data.state, history: historyOf(data.history, isBackgammonState), mode: data.mode, level: data.level, human: data.human };
}

// ---------------- 大话骰 ----------------

export type DiceBluffSave = { state: BluffState; mode: 'solo' | 'pass'; count: number };

export function isBluffState(s: unknown): s is BluffState {
  if (!isObj(s) || !oneOf(s.mode, ['solo', 'pass'])) return false;
  const player = (p: unknown) => isObj(p) && isStr(p.name, 40) && isArr(p.dice, (d) => isInt(d, 1, 6), 5) && isBool(p.alive) && isBool(p.ai);
  if (!isArr(s.players, player, 6, 2)) return false;
  const n = (s.players as unknown[]).length;
  if (!isInt(s.round, 1, 1e6) || !isInt(s.turn, 0, n - 1) || !isInt(s.starter, 0, n - 1)) return false;
  const bid = (b: unknown) => isObj(b) && isInt(b.qty, 1, 30) && isInt(b.face, 1, 6);
  if (!(s.bid === null || bid(s.bid))) return false;
  if (!intOrNull(s.bidder, 0, n - 1)) return false;
  if (!isBool(s.onesCalled)) return false;
  if (!oneOf(s.phase, ['handover', 'view', 'bid', 'reveal', 'over'])) return false;
  if (!isInt(s.seed) || !isStrArr(s.log, 5000)) return false;
  if (s.lastReveal !== null) {
    const r = s.lastReveal;
    if (!isObj(r) || !isInt(r.challenger, 0, n - 1) || !isInt(r.bidder, 0, n - 1) || !bid(r.bid) || !isInt(r.actual, 0, 30) || !isInt(r.loser, 0, n - 1) || !isBool(r.wild)) return false;
  }
  if (!intOrNull(s.winner, 0, n - 1)) return false;
  return true;
}

export function validateDiceBluffSave(data: unknown): DiceBluffSave | null {
  if (!isObj(data) || !isBluffState(data.state)) return null;
  if (!oneOf(data.mode, ['solo', 'pass']) || !isInt(data.count, 2, 6)) return null;
  if (data.state.mode !== data.mode) return null;
  return { state: data.state, mode: data.mode, count: data.count };
}

/** 传手机模式恢复时：正在看骰或叫点（骰面可见）的阶段退回交接遮罩，由当前玩家自己点开。 */
export function hideBluffDiceOnRestore(s: BluffState): BluffState {
  if (s.mode !== 'pass') return s;
  if (s.phase !== 'view' && s.phase !== 'bid') return s;
  return { ...s, phase: 'handover' };
}

// ---------------- 欲罢不能 ----------------

export type DiceStopSave = { state: DsState; mode: 'ai' | 'local'; count: number };

export function isDiceStopState(s: unknown): s is DsState {
  if (!isObj(s) || !oneOf(s.mode, ['ai', 'local'])) return false;
  const prog = (p: unknown) => isObj(p) && Object.entries(p).every(([k, v]) => DS_COLUMNS.includes(Number(k)) && isInt(v, 0, DS_HEIGHT[Number(k)]));
  const player = (p: unknown) => isObj(p) && isStr(p.name, 40) && isBool(p.ai) && prog(p.progress);
  if (!isArr(s.players, player, 4, 2)) return false;
  const n = (s.players as unknown[]).length;
  if (!isInt(s.turn, 0, n - 1)) return false;
  if (!(s.dice === null || isArr(s.dice, (d) => isInt(d, 1, 6), 4, 4))) return false;
  if (!prog(s.temp)) return false;
  if (!oneOf(s.phase, ['roll', 'pair', 'decide', 'bust', 'over'])) return false;
  if (!isInt(s.seed) || !intOrNull(s.winner, 0, n - 1) || !isStrArr(s.log, 5000)) return false;
  return true;
}

export function validateDiceStopSave(data: unknown): DiceStopSave | null {
  if (!isObj(data) || !isDiceStopState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'local']) || !isInt(data.count, 2, 4)) return null;
  if (data.state.mode !== data.mode) return null;
  return { state: data.state, mode: data.mode, count: data.count };
}

// ---------------- 炸飞机 ----------------

export type PlaneMode = 'solo' | 'two';
export type PlanePhase = 'place0' | 'cover' | 'place1' | 'battle' | 'handover' | 'over';
export type ShotCell = 'miss' | 'hit' | 'down' | null;

export type PlaneStrikeSave = {
  mode: PlaneMode;
  phase: PlanePhase;
  fleets: [Plane[], Plane[]];
  shots: [ShotCell[], ShotCell[]];
  draft: Plane[];
  dir: PlaneDir;
  attacker: 0 | 1;
  msg: string;
  winner: string;
  started: boolean;
};

function isPlane(p: unknown): p is Plane {
  return isObj(p) && isInt(p.head, 0, 99) && oneOf(p.dir, [0, 1, 2, 3]);
}

function isFleet(f: unknown, exact: boolean): f is Plane[] {
  if (!isArr(f, isPlane, PLANE_COUNT, exact ? PLANE_COUNT : 0)) return false;
  const placed: Plane[] = [];
  for (const p of f as Plane[]) {
    if (!canPlace(placed, p)) return false;
    placed.push(p);
  }
  return true;
}

const isShotMap = (m: unknown) => isArr(m, (c) => c === null || oneOf(c, ['miss', 'hit', 'down']), 100, 100);

export function validatePlaneStrikeSave(data: unknown): PlaneStrikeSave | null {
  if (!isObj(data)) return null;
  if (!oneOf(data.mode, ['solo', 'two'])) return null;
  if (!oneOf(data.phase, ['place0', 'cover', 'place1', 'battle', 'handover', 'over'])) return null;
  if (!isArr(data.fleets, () => true, 2, 2) || !isArr(data.shots, isShotMap, 2, 2)) return null;
  if (!isFleet(data.draft, false) || !oneOf(data.dir, [0, 1, 2, 3])) return null;
  if (!side01(data.attacker) || !isStr(data.msg, 2000) || !isStr(data.winner, 500) || !isBool(data.started)) return null;
  const [f0, f1] = data.fleets as unknown[];
  const phase = data.phase;
  if (data.mode === 'solo') {
    if (!oneOf(phase, ['battle', 'over']) || !isFleet(f0, true)) return null;
  } else {
    if (phase === 'place0') {
      if (!isFleet(f0, false)) return null;
    } else if (!isFleet(f0, true)) return null;
    if (phase === 'battle' || phase === 'handover' || phase === 'over') {
      if (!isFleet(f1, true)) return null;
    } else if (!isFleet(f1, false)) return null;
  }
  return {
    mode: data.mode, phase, fleets: data.fleets as [Plane[], Plane[]], shots: data.shots as [ShotCell[], ShotCell[]],
    draft: data.draft, dir: data.dir, attacker: data.attacker, msg: data.msg, winner: data.winner, started: data.started,
  };
}

/** 同机双人恢复时，布阵中或对攻中的画面会露出阵型或当前攻击方的记录，需要先遮住。 */
export function planeNeedsMaskOnRestore(save: Pick<PlaneStrikeSave, 'mode' | 'phase' | 'started'>): boolean {
  if (save.mode !== 'two' || !save.started) return false;
  return oneOf(save.phase, ['place0', 'place1', 'battle']);
}

// ---------------- 达芬奇密码 ----------------

export type NumberDeduceSave = { state: NdState; mode: 'ai' | 'two'; level: 'easy' | 'medium' };

export function isNdState(s: unknown): s is NdState {
  if (!isObj(s) || !oneOf(s.mode, ['ai', 'two'])) return false;
  const tile = (t: unknown) => isObj(t) && isInt(t.id, 0, 25) && oneOf(t.color, ['b', 'w']) && isInt(t.value, 0, 12);
  const card = (c: unknown) => isObj(c) && tile(c.tile) && isBool(c.revealed) && isBool(c.placed);
  const player = (p: unknown) => isObj(p) && isArr(p.hand, card, 30) && (p.drawn === null || card(p.drawn));
  if (!isArr(s.players, player, 2, 2)) return false;
  if (!isArr(s.pile, tile, 26)) return false;
  const ids: number[] = [];
  for (const p of s.players as { hand: { tile: { id: number } }[]; drawn: { tile: { id: number } } | null }[]) {
    for (const c of p.hand) ids.push(c.tile.id);
    if (p.drawn) ids.push(p.drawn.tile.id);
  }
  for (const t of s.pile as { id: number }[]) ids.push(t.id);
  if (new Set(ids).size !== ids.length) return false;
  if (!side01(s.turn) || !oneOf(s.phase, ['place', 'handover', 'guess', 'decide', 'over'])) return false;
  if (!isArr(s.placing, side01, 4)) return false;
  if (!isInt(s.seed) || !side01OrNull(s.winner) || !isStrArr(s.log, 5000) || !isInt(s.guesses, 0, 1e6)) return false;
  return true;
}

export function validateNumberDeduceSave(data: unknown): NumberDeduceSave | null {
  if (!isObj(data) || !isNdState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !levelEM(data.level)) return null;
  if (data.state.mode !== data.mode) return null;
  return { state: data.state, mode: data.mode, level: data.level };
}

/** 同机双人恢复时，放置任意牌、猜牌或决定阶段都会亮出当前玩家的手牌，需要先遮住。 */
export function deduceNeedsMaskOnRestore(s: NdState): boolean {
  return s.mode === 'two' && oneOf(s.phase, ['place', 'guess', 'decide']);
}

/** 遮罩上提示应接手的玩家。 */
export function deduceMaskPlayer(s: NdState): 0 | 1 {
  if (s.phase === 'place' && side01(s.placing[0])) return s.placing[0];
  return s.turn;
}

// ---------------- 谁是卧底 ----------------

export type WordSpySetup = {
  count: number;
  names: string[];
  spies: number;
  blanks: number;
  useCustom: boolean;
  customA: string;
  customB: string;
  used: number[];
  seed: number;
};

export type WordSpySave = WordSpySetup & { state: WordSpyState | null };

export function isWordSpyState(s: unknown): s is WordSpyState {
  if (!isObj(s)) return false;
  if (!oneOf(s.phase, ['handoff', 'reveal', 'talk', 'over'])) return false;
  const player = (p: unknown) => isObj(p) && isStr(p.name, 40) && oneOf(p.role, ['civilian', 'spy', 'blank']) && isBool(p.alive);
  if (!isArr(s.players, player, 10, 3)) return false;
  const n = (s.players as unknown[]).length;
  if (!isStr(s.civilianWord, 40) || !isStr(s.spyWord, 40) || !isStr(s.pairLabel, 40)) return false;
  if (!isInt(s.dealIndex, 0, n)) return false;
  if (!isArr(s.usedPairs, (i) => isInt(i, 0, WORD_PAIRS.length - 1), WORD_PAIRS.length)) return false;
  if (!isInt(s.seed) || !(s.winner === null || oneOf(s.winner, ['civilian', 'spy', 'blank']))) return false;
  if (!isStrArr(s.log, 5000) || !isStr(s.message, 2000)) return false;
  return true;
}

export function validateWordSpySave(data: unknown): WordSpySave | null {
  if (!isObj(data)) return null;
  if (!(data.state === null || isWordSpyState(data.state))) return null;
  if (!isInt(data.count, 3, 10)) return null;
  if (!isArr(data.names, (n) => isStr(n, 40), 10, 3) || data.names.length !== data.count) return null;
  if (!oneOf(data.spies, [1, 2]) || !oneOf(data.blanks, [0, 1]) || !isBool(data.useCustom)) return null;
  if (!isStr(data.customA, 40) || !isStr(data.customB, 40)) return null;
  if (!isArr(data.used, (i) => isInt(i, 0, WORD_PAIRS.length - 1), WORD_PAIRS.length)) return null;
  if (!isInt(data.seed)) return null;
  return {
    state: data.state as WordSpyState | null, count: data.count, names: data.names as string[], spies: data.spies, blanks: data.blanks,
    useCustom: data.useCustom, customA: data.customA, customB: data.customB, used: data.used as number[], seed: data.seed,
  };
}

/** 恢复时若停在看词页，退回交接页，由当前这位自己点「点击查看身份」。 */
export function hideWordSpyOnRestore(s: WordSpyState): WordSpyState {
  if (s.phase !== 'reveal') return s;
  const p = s.players[s.dealIndex];
  return { ...s, phase: 'handoff', message: '已恢复本局。请把手机交给 ' + (p?.name ?? '当前玩家') + '，确认周围无人后再点「点击查看身份」。' };
}

// ---------------- 聚会抽题器 ----------------

export type PartyPromptSave = { state: PromptState; namesText: string };

export function isPromptState(s: unknown): s is PromptState {
  if (!isObj(s)) return false;
  if (!oneOf(s.pack, ['friends', 'family', 'couple', 'team']) || !oneOf(s.mode, ['truth', 'dare', 'random'])) return false;
  const card = (c: unknown) => isObj(c) && oneOf(c.kind, ['truth', 'dare']) && isStr(c.text, 1000);
  if (!isArr(s.deck, card, 1000) || !isInt(s.deckSize, 0, 1000)) return false;
  if (!(s.current === null || card(s.current))) return false;
  if (!isBool(s.reshuffled) || !isBool(s.started)) return false;
  if (!isArr(s.players, (p) => isStr(p, 40), 20)) return false;
  const n = (s.players as unknown[]).length;
  if (!isInt(s.turn, 0, Math.max(0, n - 1))) return false;
  if (!isInt(s.seed) || !isInt(s.drawnCount, 0, 1e9)) return false;
  return true;
}

export function validatePartyPromptSave(data: unknown): PartyPromptSave | null {
  if (!isObj(data) || !isPromptState(data.state) || !isStr(data.namesText, 2000)) return null;
  return { state: data.state, namesText: data.namesText };
}
