/** 九款新游戏的本机对局存档：键名、校验与恢复时的隐私处理。损坏存档一律返回 null，游戏回到新局。 */

import {
  intOrNull, isArr, isBool, isInt, isNum, isObj, isStr, isStrArr, oneOf,
} from './matchSave';
import type { BellState } from './bellMatch';
import type { McState } from './moveCards';
import { MOVE_DECK } from './moveCards';
import type { SgKind, SgState } from './shogi';
import type { MsState } from './miniSports';
import type { RoleId, RolePassState } from './rolePass';
import type { WordCodeState } from './wordCode';
import type { BpState } from './bluffPlay';
import type { SlState } from './secretLetter';

export const NINE_SAVE_KEYS = {
  numberMeld: 'number-meld-match',
  bellMatch: 'bell-match-match',
  moveCards: 'move-cards-match',
  shogi: 'shogi-match',
  miniSports: 'mini-sports-match',
  rolePass: 'role-pass-match',
  wordCode: 'word-code-match',
  bluffPlay: 'bluff-play-match',
  secretLetter: 'secret-letter-match',
} as const;

const FRUITS = ['apple', 'banana', 'grape', 'berry', 'pear'] as const;

// ---------------- 抢铃配对 ----------------

export type BellSave = { state: BellState; mode: 'ai' | 'hotseat'; humans: number };

export function validateBellSave(data: unknown): BellSave | null {
  if (!isObj(data) || !isObj(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'hotseat']) || !isInt(data.humans, 2, 4)) return null;
  const s = data.state;
  const card = (c: unknown) => isObj(c) && oneOf(c.fruit, FRUITS) && isInt(c.count, 1, 5);
  const player = (p: unknown) => isObj(p) && isStr(p.name, 40) && isInt(p.score, -1000, 1000) && isBool(p.ai);
  if (!oneOf(s.mode, ['ai', 'hotseat'])) return null;
  if (!isArr(s.players, player, 4, 2)) return null;
  if (!isArr(s.deck, card, 200) || !isArr(s.open, card, 200)) return null;
  if (!oneOf(s.phase, ['ready', 'show', 'over'])) return null;
  if (!isInt(s.seed) || !isStr(s.message, 2000) || !isInt(s.targetScore, 1, 100) || !isInt(s.flips, 0, 10000)) return null;
  if (s.lastBell !== null) {
    const lb = s.lastBell;
    if (!isObj(lb) || !isInt(lb.player, 0, 3) || !isBool(lb.correct) || !(lb.fruit === null || oneOf(lb.fruit, FRUITS))) return null;
  }
  return { state: s as unknown as BellState, mode: data.mode, humans: data.humans };
}

// ---------------- 移牌对弈 ----------------

export type MoveCardsSave = { state: McState; history: McState[]; mode: 'ai' | 'two'; level: 'easy' | 'medium' };

const MOVE_IDS = MOVE_DECK.map((c) => c.id);

function isMoveCard(c: unknown): boolean {
  return isObj(c) && typeof c.id === 'string' && MOVE_IDS.includes(c.id) && isStr(c.name, 20) && Array.isArray(c.steps);
}

export function isMcState(s: unknown): s is McState {
  if (!isObj(s)) return false;
  const piece = (p: unknown) => p === null || (isObj(p) && oneOf(p.side, [0, 1]) && isBool(p.master));
  if (!isArr(s.board, (row) => isArr(row, piece, 5, 5), 5, 5)) return false;
  if (!oneOf(s.turn, [0, 1])) return false;
  if (!isArr(s.hands, (h) => isArr(h, isMoveCard, 2, 2), 2, 2)) return false;
  if (!isMoveCard(s.mid)) return false;
  const ids = [...(s.hands as { id: string }[][]).flat().map((c) => c.id), (s.mid as { id: string }).id];
  if (new Set(ids).size !== 5) return false;
  if (!(s.winner === null || oneOf(s.winner, [0, 1]))) return false;
  if (!isStr(s.winReason, 200)) return false;
  // 用牌库中的标准定义替换存档里的牌，避免被篡改的步法
  const fix = (c: { id: string }) => MOVE_DECK.find((d) => d.id === c.id)!;
  s.hands = (s.hands as { id: string }[][]).map((h) => h.map(fix));
  s.mid = fix(s.mid as { id: string });
  return true;
}

export function validateMoveCardsSave(data: unknown): MoveCardsSave | null {
  if (!isObj(data) || !isMcState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !oneOf(data.level, ['easy', 'medium'])) return null;
  const history = Array.isArray(data.history) ? data.history.filter(isMcState).slice(-400) : [];
  if (Array.isArray(data.history) && history.length !== Math.min(data.history.length, 400)) return null;
  return { state: data.state, history, mode: data.mode, level: data.level };
}

// ---------------- 将棋 ----------------

export type ShogiSave = {
  state: SgState;
  history: SgState[];
  mode: 'ai' | 'two';
  level: 'easy' | 'medium';
  human: 'b' | 'w';
};

const SG_KINDS: SgKind[] = ['K', 'R', 'B', 'G', 'S', 'N', 'L', 'P', '+R', '+B', '+S', '+N', '+L', '+P'];
const SG_HAND_KINDS: SgKind[] = ['R', 'B', 'G', 'S', 'N', 'L', 'P'];

function isHand(h: unknown): boolean {
  if (!isObj(h)) return false;
  return Object.entries(h).every(([k, v]) => (SG_HAND_KINDS as string[]).includes(k) && isInt(v, 0, 18));
}

export function isSgState(s: unknown): s is SgState {
  if (!isObj(s)) return false;
  const piece = (p: unknown) => p === null || (isObj(p) && oneOf(p.side, ['b', 'w']) && oneOf(p.kind, SG_KINDS));
  if (!isArr(s.board, (row) => isArr(row, piece, 9, 9), 9, 9)) return false;
  if (!oneOf(s.turn, ['b', 'w'])) return false;
  if (!isObj(s.hand) || !isHand(s.hand.b) || !isHand(s.hand.w)) return false;
  if (!(s.winner === null || oneOf(s.winner, ['b', 'w']))) return false;
  if (!isStr(s.winReason, 200) || !isBool(s.checked)) return false;
  const kings = { b: 0, w: 0 };
  for (const row of s.board as ({ side: 'b' | 'w'; kind: string } | null)[][]) {
    for (const p of row) if (p && p.kind === 'K') kings[p.side]++;
  }
  return kings.b === 1 && kings.w === 1;
}

export function validateShogiSave(data: unknown): ShogiSave | null {
  if (!isObj(data) || !isSgState(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'two']) || !oneOf(data.level, ['easy', 'medium']) || !oneOf(data.human, ['b', 'w'])) return null;
  let history: SgState[] = [];
  if (data.history !== undefined) {
    if (!Array.isArray(data.history) || !data.history.every(isSgState)) return null;
    history = (data.history as SgState[]).slice(-600);
  }
  return { state: data.state, history, mode: data.mode, level: data.level, human: data.human };
}

// ---------------- 迷你运动会 ----------------

export type MiniSportsSave = { state: MsState; mode: 'ai' | 'hotseat'; humans: number };

export function validateMiniSportsSave(data: unknown): MiniSportsSave | null {
  if (!isObj(data) || !isObj(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'hotseat']) || !isInt(data.humans, 2, 4)) return null;
  const s = data.state;
  const player = (p: unknown) => isObj(p) && isStr(p.name, 40) && isNum(p.score) && isBool(p.ai);
  if (!oneOf(s.mode, ['ai', 'hotseat'])) return null;
  if (!isArr(s.players, player, 4, 2)) return null;
  const n = (s.players as unknown[]).length;
  if (!oneOf(s.phase, ['lobby', 'event', 'eventResult', 'podium'])) return null;
  if (!isInt(s.eventIndex, 0, 3)) return null;
  if (!isArr(s.eventOrder, (e) => oneOf(e, ['react', 'highlow', 'stopper']), 3, 3)) return null;
  if (new Set(s.eventOrder as string[]).size !== 3) return null;
  if (!isStr(s.message, 2000) || !isInt(s.seed)) return null;
  const idx = (v: unknown) => isInt(v, 0, n - 1);
  if (s.react !== null) {
    const r = s.react;
    if (!isObj(r) || !isBool(r.lit) || !isArr(r.falseStart, idx, 4) || !isArr(r.reacted, idx, 4) || !isNum(r.startedAt) || !isNum(r.delay)) return null;
  }
  if (s.highlow !== null) {
    const h = s.highlow;
    if (!isObj(h) || !isArr(h.rolls, (v) => v === null || isInt(v, 1, 6), n, n) || !isInt(h.rolling, 0, n)) return null;
  }
  if (s.stopper !== null) {
    const t = s.stopper;
    if (!isObj(t) || !isNum(t.target) || !isBool(t.running) || !isNum(t.startedAt) || !isArr(t.stops, (v) => v === null || isNum(v), n, n) || !isInt(t.current, 0, n)) return null;
  }
  if (!isArr(s.lastEventScores, isNum, 4)) return null;
  return { state: s as unknown as MsState, mode: data.mode, humans: data.humans };
}

/** 计时基于 performance.now()，刷新后基准变化：恢复时让进行中的计时项目重新开始本轮计时。 */
export function normalizeMiniSportsAfterRestore(s: MsState): MsState {
  let next = s;
  if (next.react && next.phase === 'event') {
    next = { ...next, react: { ...next.react, lit: false, startedAt: 0 } };
  }
  if (next.stopper && next.stopper.running) {
    next = {
      ...next,
      stopper: { ...next.stopper, running: false, startedAt: 0 },
      message: '已恢复上次进度。停表计时需要重新点「开始计时」。',
    };
  }
  return next;
}

// ---------------- 传手机发身份 ----------------

const ROLE_IDS: RoleId[] = ['villager', 'wolf', 'seer', 'guard', 'witch', 'hunter'];

export type RolePassSave = {
  state: RolePassState | null;
  count: number;
  names: string[];
  roles: RoleId[];
  seed: number;
};

function isRoleState(s: unknown): s is RolePassState {
  if (!isObj(s)) return false;
  const player = (p: unknown) => isObj(p) && isStr(p.name, 60) && oneOf(p.role, ROLE_IDS) && isBool(p.alive);
  if (!oneOf(s.phase, ['setup', 'handoff', 'reveal', 'night', 'day', 'vote', 'over'])) return false;
  if (!isArr(s.players, player, 10, 4)) return false;
  const n = (s.players as unknown[]).length;
  if (!isInt(s.dealIndex, 0, n) || !isInt(s.nightStep, 0, 10) || !isInt(s.day, 1, 1000)) return false;
  if (!isStrArr(s.log, 5000) || !isStr(s.message, 4000)) return false;
  if (!(s.winner === null || oneOf(s.winner, ['good', 'wolf']))) return false;
  if (!isInt(s.seed)) return false;
  return true;
}

export function validateRolePassSave(data: unknown): RolePassSave | null {
  if (!isObj(data)) return null;
  if (!(data.state === null || isRoleState(data.state))) return null;
  if (!isInt(data.count, 4, 10)) return null;
  if (!isArr(data.names, (v) => isStr(v, 60), 10, 4) || !isArr(data.roles, (v) => oneOf(v, ROLE_IDS), 10, 4)) return null;
  if (!isInt(data.seed)) return null;
  return {
    state: data.state as RolePassState | null,
    count: data.count,
    names: data.names as string[],
    roles: data.roles as RoleId[],
    seed: data.seed,
  };
}

/** 恢复时若停在「正在查看身份」，退回到交接遮罩，避免把身份直接亮给旁人。 */
export function hideRoleOnRestore(s: RolePassState): RolePassState {
  if (s.phase !== 'reveal') return s;
  const p = s.players[s.dealIndex];
  return {
    ...s,
    phase: 'handoff',
    message: '已恢复本局。请把手机交给 ' + (p?.name ?? '当前玩家') + '，确认周围无人后再点「查看身份」。',
  };
}

// ---------------- 词语暗号 ----------------

export type WordCodeSave = { state: WordCodeState | null; starter: 'red' | 'blue' };

export function validateWordCodeSave(data: unknown): WordCodeSave | null {
  if (!isObj(data) || !oneOf(data.starter, ['red', 'blue'])) return null;
  if (data.state === null) return { state: null, starter: data.starter };
  const s = data.state;
  if (!isObj(s)) return null;
  const cell = (c: unknown) => isObj(c) && isStr(c.word, 40) && oneOf(c.camp, ['red', 'blue', 'neutral', 'assassin']) && isBool(c.revealed);
  if (!oneOf(s.phase, ['setup', 'captain', 'guess', 'over'])) return null;
  if (!isArr(s.grid, cell, 25, 25)) return null;
  if (!oneOf(s.turn, ['red', 'blue']) || !oneOf(s.starter, ['red', 'blue'])) return null;
  if (!isStr(s.clue, 100) || !isInt(s.clueCount, 0, 9) || !isInt(s.guessesLeft, 0, 20)) return null;
  if (!isInt(s.redLeft, 0, 9) || !isInt(s.blueLeft, 0, 9)) return null;
  if (!(s.winner === null || oneOf(s.winner, ['red', 'blue']))) return null;
  if (!isStr(s.message, 2000) || !isInt(s.seed) || !isBool(s.showKey)) return null;
  if (!isStrArr(s.log ?? [], 5000)) return null;
  return { state: s as unknown as WordCodeState, starter: data.starter };
}

// ---------------- 质疑出牌 ----------------

export type BluffSave = { state: BpState; mode: 'ai' | 'pass'; humans: number };

export function validateBluffSave(data: unknown): BluffSave | null {
  if (!isObj(data) || !isObj(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'pass']) || !isInt(data.humans, 2, 4)) return null;
  const s = data.state;
  const card = (c: unknown) => isInt(c, 1, 5);
  const player = (p: unknown) => isObj(p) && isStr(p.name, 40) && isArr(p.hand, card, 60) && isInt(p.lives, 0, 20) && isBool(p.ai);
  if (!oneOf(s.mode, ['ai', 'pass'])) return null;
  if (!isArr(s.players, player, 4, 2)) return null;
  const n = (s.players as unknown[]).length;
  if (!isInt(s.turn, 0, n - 1) || !card(s.target)) return null;
  if (!oneOf(s.phase, ['handoff', 'view', 'play', 'react', 'reveal', 'over'])) return null;
  if (!isInt(s.claimCount, 0, 3) || !isArr(s.played, card, 3)) return null;
  if (!(s.reactor === null || isInt(s.reactor, 0, n - 1))) return null;
  if (!isInt(s.seed) || !isStrArr(s.log, 5000) || !isStr(s.message, 2000)) return null;
  if (!(s.winner === null || isInt(s.winner, 0, n - 1))) return null;
  if (s.lastReveal !== null) {
    const lr = s.lastReveal;
    if (!isObj(lr) || !isBool(lr.truth) || !card(lr.claim) || !isArr(lr.cards, card, 3) || !isInt(lr.loser, 0, n - 1)) return null;
  }
  return { state: s as unknown as BpState, mode: data.mode, humans: data.humans };
}

/** 传手机模式恢复时，若手牌正亮着，退回交接遮罩。 */
export function hideBluffOnRestore(s: BpState): BpState {
  if (s.mode !== 'pass' || (s.phase !== 'view' && s.phase !== 'play')) return s;
  return { ...s, phase: 'handoff', message: '已恢复本局。请把手机交给 ' + s.players[s.turn].name + '，再点「查看手牌」。' };
}

// ---------------- 密信推理 ----------------

export type SecretLetterSave = { state: SlState; mode: 'ai' | 'pass'; humans: number };

export function validateSecretLetterSave(data: unknown): SecretLetterSave | null {
  if (!isObj(data) || !isObj(data.state)) return null;
  if (!oneOf(data.mode, ['ai', 'pass']) || !isInt(data.humans, 2, 4)) return null;
  const s = data.state;
  const card = (c: unknown) => isInt(c, 1, 8);
  const player = (p: unknown) =>
    isObj(p) && isStr(p.name, 40) && isArr(p.hand, card, 2) && isBool(p.alive) && isBool(p.protected) && isInt(p.tokens, 0, 20) && isBool(p.ai);
  if (!oneOf(s.mode, ['ai', 'pass'])) return null;
  if (!isArr(s.players, player, 4, 2)) return null;
  const n = (s.players as unknown[]).length;
  if (!isArr(s.deck, card, 20)) return null;
  if (!isArr(s.discard, (d) => isObj(d) && card(d.card) && isInt(d.by, 0, n - 1), 40)) return null;
  if (!isInt(s.turn, 0, n - 1)) return null;
  if (!oneOf(s.phase, ['handoff', 'turn', 'chooseTarget', 'guess', 'over'])) return null;
  if (!intOrNull(s.drawn, 1, 8) || !intOrNull(s.pendingCard, 1, 8)) return null;
  if (!isStr(s.message, 2000) || !isStrArr(s.log, 5000) || !isInt(s.seed)) return null;
  if (!isInt(s.round, 1, 1000) || !(s.winner === null || isInt(s.winner, 0, n - 1))) return null;
  if (!isInt(s.tokensToWin, 1, 20)) return null;
  if (s.lastPeek !== null) {
    const lp = s.lastPeek;
    if (!isObj(lp) || !isInt(lp.viewer, 0, n - 1) || !isInt(lp.target, 0, n - 1) || !card(lp.card)) return null;
  }
  return { state: s as unknown as SlState, mode: data.mode, humans: data.humans };
}

/** 传手机模式恢复时，若当前玩家的手牌或摸牌正亮着，退回交接遮罩。 */
export function hideSecretOnRestore(s: SlState): SlState {
  if (s.mode !== 'pass' || s.winner !== null) return s;
  if (s.phase !== 'turn' && s.phase !== 'chooseTarget' && s.phase !== 'guess') return s;
  return { ...s, phase: 'handoff', message: '已恢复本局。请把手机交给 ' + s.players[s.turn].name + '，再点「开始回合」。' };
}
