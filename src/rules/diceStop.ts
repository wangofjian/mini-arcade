/**
 * 欲罢不能：4 颗骰子，两两配对成两个和，推进 2–12 列的标记。
 * 列高：2/12 为 3，3/11 为 5，4/10 为 7，5/9 为 9，6/8 为 11，7 为 13。
 * 每回合最多占用 3 列临时标记；没有任何配对能前进则爆掉，临时进度清空。
 * 停手后临时进度变永久；先占满 3 列顶端者胜。
 */

export type DsMode = 'ai' | 'local';
export type Pairing = [number, number];

export const DS_COLUMNS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
export const DS_HEIGHT: Record<number, number> = { 2: 3, 3: 5, 4: 7, 5: 9, 6: 11, 7: 13, 8: 11, 9: 9, 10: 7, 11: 5, 12: 3 };
export const DS_TEMP_LIMIT = 3;
export const DS_WIN_COLUMNS = 3;

export type DsPlayer = { name: string; ai: boolean; progress: Record<number, number> };

export type DsPhase = 'roll' | 'pair' | 'decide' | 'bust' | 'over';

export type DsState = {
  mode: DsMode;
  players: DsPlayer[];
  turn: number;
  dice: number[] | null;
  /** 本回合临时位置（列 -> 高度） */
  temp: Record<number, number>;
  phase: DsPhase;
  seed: number;
  winner: number | null;
  log: string[];
};

function rnd(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function createDiceStop(mode: DsMode, count = 2, seed = 1): DsState {
  const n = mode === 'ai' ? Math.max(2, Math.min(4, count)) : Math.max(2, Math.min(4, count));
  const players: DsPlayer[] = Array.from({ length: n }, (_, i) => ({
    name: mode === 'ai' ? (i === 0 ? '你' : '电脑' + i) : '玩家' + (i + 1),
    ai: mode === 'ai' && i !== 0,
    progress: {},
  }));
  return { mode, players, turn: 0, dice: null, temp: {}, phase: 'roll', seed, winner: null, log: [] };
}

export function rollDiceStop(s: DsState): DsState {
  if (s.phase !== 'roll' || s.winner !== null) return s;
  let seed = s.seed;
  const dice: number[] = [];
  for (let i = 0; i < 4; i++) {
    const r = rnd(seed);
    seed = r.seed;
    dice.push(1 + Math.floor(r.value * 6));
  }
  const next = { ...s, dice, seed, phase: 'pair' as DsPhase };
  if (pairingOptions(next).length === 0) return bust(next);
  return next;
}

/** 三种配对方式，返回两个和 */
export function pairings(dice: number[]): Pairing[] {
  const [a, b, c, d] = dice;
  const raw: Pairing[] = [[a + b, c + d], [a + c, b + d], [a + d, b + c]];
  const seen = new Set<string>();
  const out: Pairing[] = [];
  for (const p of raw) {
    const k = Math.min(p[0], p[1]) + '-' + Math.max(p[0], p[1]);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(p);
  }
  return out;
}

export function claimedBy(s: DsState, col: number): number | null {
  for (let i = 0; i < s.players.length; i++) if ((s.players[i].progress[col] ?? 0) >= DS_HEIGHT[col]) return i;
  return null;
}

function position(s: DsState, temp: Record<number, number>, col: number): number {
  if (temp[col] !== undefined) return temp[col];
  return s.players[s.turn].progress[col] ?? 0;
}

/** 依次尝试推进这些列，返回能推进的列与新的临时状态 */
export function tryAdvance(s: DsState, sums: number[]): { advanced: number[]; temp: Record<number, number> } {
  const temp = { ...s.temp };
  const advanced: number[] = [];
  for (const col of sums) {
    if (claimedBy(s, col) !== null) continue;
    const active = Object.keys(temp).length;
    if (temp[col] === undefined && active >= DS_TEMP_LIMIT) continue;
    const pos = position(s, temp, col);
    if (pos >= DS_HEIGHT[col]) continue;
    temp[col] = pos + 1;
    advanced.push(col);
  }
  return { advanced, temp };
}

export type PairOption = { index: number; sums: Pairing; advanced: number[] };

export function pairingOptions(s: DsState): PairOption[] {
  if (!s.dice) return [];
  return pairings(s.dice)
    .map((sums, index) => ({ index, sums, advanced: tryAdvance(s, sums).advanced }))
    .filter((o) => o.advanced.length > 0);
}

function bust(s: DsState): DsState {
  return { ...s, temp: {}, phase: 'bust', log: [...s.log, s.players[s.turn].name + ' 爆掉，本回合临时进度清空'] };
}

export function choosePairing(s: DsState, index: number): DsState | null {
  if (s.phase !== 'pair' || !s.dice) return null;
  const sums = pairings(s.dice)[index];
  if (!sums) return null;
  const r = tryAdvance(s, sums);
  if (r.advanced.length === 0) return null;
  return { ...s, temp: r.temp, phase: 'decide', log: [...s.log, s.players[s.turn].name + ' 选择 ' + sums.join(' 和 ') + '，推进 ' + r.advanced.join('、')] };
}

export function continueTurn(s: DsState): DsState {
  if (s.phase !== 'decide') return s;
  return { ...s, dice: null, phase: 'roll' };
}

export function claimedCount(s: DsState, player: number, temp?: Record<number, number>): number {
  let n = 0;
  for (const col of DS_COLUMNS) {
    const v = temp && temp[col] !== undefined ? temp[col] : s.players[player].progress[col] ?? 0;
    if (v >= DS_HEIGHT[col] && (claimedBy(s, col) === null || claimedBy(s, col) === player)) n++;
  }
  return n;
}

function nextTurn(s: DsState): DsState {
  return { ...s, turn: (s.turn + 1) % s.players.length, dice: null, temp: {}, phase: 'roll' };
}

export function stopTurn(s: DsState): DsState {
  if (s.phase !== 'decide') return s;
  const me = s.turn;
  const progress = { ...s.players[me].progress };
  for (const [k, v] of Object.entries(s.temp)) progress[Number(k)] = v;
  const players = s.players.map((p, i) => (i === me ? { ...p, progress } : p));
  const ns = { ...s, players, log: [...s.log, s.players[me].name + ' 停手，临时进度变成永久'] };
  if (claimedCount(ns, me) >= DS_WIN_COLUMNS) return { ...ns, winner: me, phase: 'over', temp: {} };
  return nextTurn(ns);
}

export function nextAfterBust(s: DsState): DsState {
  if (s.phase !== 'bust') return s;
  return nextTurn(s);
}

export type DsHint = { pairing: number | null; stop: boolean | null; reason: string };

export function hintDiceStop(s: DsState): DsHint {
  if (s.phase === 'pair' && s.dice) {
    const opts = pairingOptions(s);
    if (opts.length === 0) return { pairing: null, stop: null, reason: '没有可用的配对。' };
    const score = (o: PairOption) => o.advanced.reduce((a, col) => a + (col === 7 ? 1 : 7 - Math.abs(7 - col) <= 2 ? 2 : 3), 0) + o.advanced.length;
    const best = [...opts].sort((a, b) => score(b) - score(a))[0];
    return { pairing: best.index, stop: null, reason: '建议：配对成 ' + best.sums.join(' 和 ') + '，可推进 ' + best.advanced.join('、') + ' 列。提示只建议，不会代选。' };
  }
  if (s.phase === 'decide') {
    const cols = Object.keys(s.temp).length;
    const nearTop = Object.entries(s.temp).some(([c, v]) => DS_HEIGHT[Number(c)] - v <= 1);
    const stop = cols >= 3 && !nearTop ? true : cols >= 3;
    return { pairing: null, stop, reason: (stop ? '建议：已占用 ' + cols + ' 列临时标记，可以考虑停手保住进度。' : '建议：临时标记只占 ' + cols + ' 列，可以考虑继续掷。') + '提示只建议，不会代操作。' };
  }
  if (s.phase === 'roll') return { pairing: null, stop: null, reason: '先掷骰子。' };
  return { pairing: null, stop: null, reason: '当前没有建议。' };
}

export function aiChoosePairing(s: DsState, rand: () => number = Math.random): number | null {
  const opts = pairingOptions(s);
  if (opts.length === 0) return null;
  const h = hintDiceStop(s).pairing;
  if (rand() < 0.2) return opts[Math.floor(rand() * opts.length)].index;
  return h ?? opts[0].index;
}

export function aiShouldStop(s: DsState): boolean {
  const cols = Object.keys(s.temp).length;
  const steps = Object.values(s.temp).reduce((a, b) => a + b, 0) - Object.keys(s.temp).reduce((a, c) => a + (s.players[s.turn].progress[Number(c)] ?? 0), 0);
  if (claimedCount(s, s.turn, s.temp) >= DS_WIN_COLUMNS) return true;
  if (cols >= 3) return steps >= 4 || Object.entries(s.temp).some(([c, v]) => DS_HEIGHT[Number(c)] - v <= 2);
  return steps >= 6;
}
