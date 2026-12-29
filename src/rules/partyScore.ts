/** 聚会计分板：离线多人记分，2–12 人，支持撤销、流水、排行与本机保存。 */

export const PARTY_SCORE_KEY = 'party-score-save';
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 12;
export const QUICK_DELTAS = [1, 5, 10, -1, -5, -10] as const;
const UNDO_LIMIT = 60;
const LOG_LIMIT = 400;

export type ScorePlayer = { id: number; name: string; score: number };

export type ScoreLogKind = 'score' | 'batch' | 'clear' | 'new' | 'roster';

export type ScoreLog = {
  id: number;
  /** 毫秒时间戳 */
  at: number;
  /** 第几局 */
  game: number;
  /** 本局第几轮（记分动作序号） */
  round: number;
  kind: ScoreLogKind;
  text: string;
  changes: { id: number; name: string; delta: number }[];
};

export type PartyScoreState = {
  players: ScorePlayer[];
  logs: ScoreLog[];
  round: number;
  game: number;
  nextPlayerId: number;
  nextLogId: number;
};

export type PartyScoreSave = { state: PartyScoreState; undo: PartyScoreState[] };

export type StorageLike = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
};

export function createPartyScore(names?: string[]): PartyScoreState {
  const base = names && names.length >= MIN_PLAYERS ? names.slice(0, MAX_PLAYERS) : ['玩家1', '玩家2', '玩家3', '玩家4'];
  const players = base.map((name, i) => ({ id: i + 1, name: cleanName(name, i + 1), score: 0 }));
  return { players, logs: [], round: 0, game: 1, nextPlayerId: players.length + 1, nextLogId: 1 };
}

export function cleanName(name: string, fallbackIndex: number): string {
  const t = (name ?? '').trim().slice(0, 8);
  return t || '玩家' + fallbackIndex;
}

function clone(s: PartyScoreState): PartyScoreState {
  return {
    ...s,
    players: s.players.map((p) => ({ ...p })),
    logs: s.logs.map((l) => ({ ...l, changes: l.changes.map((c) => ({ ...c })) })),
  };
}

function pushLog(s: PartyScoreState, log: Omit<ScoreLog, 'id'>): void {
  s.logs = [...s.logs, { ...log, id: s.nextLogId }];
  s.nextLogId += 1;
  if (s.logs.length > LOG_LIMIT) s.logs = s.logs.slice(s.logs.length - LOG_LIMIT);
}

export function isValidDelta(delta: number): boolean {
  return Number.isFinite(delta) && Number.isInteger(delta) && Math.abs(delta) <= 100000;
}

function fmtDelta(d: number): string {
  return d > 0 ? '+' + d : String(d);
}

/** 单人加减分。无效分值或找不到玩家时返回原状态。 */
export function applyDelta(s: PartyScoreState, playerId: number, delta: number, at = Date.now()): PartyScoreState {
  if (!isValidDelta(delta) || delta === 0) return s;
  const p = s.players.find((x) => x.id === playerId);
  if (!p) return s;
  const n = clone(s);
  const target = n.players.find((x) => x.id === playerId)!;
  target.score += delta;
  n.round += 1;
  pushLog(n, {
    at,
    game: n.game,
    round: n.round,
    kind: 'score',
    text: target.name + ' ' + fmtDelta(delta),
    changes: [{ id: target.id, name: target.name, delta }],
  });
  return n;
}

/** 本局多人同时结算：deltas 为 playerId -> 分值，0 或缺省表示不变。 */
export function applyBatch(s: PartyScoreState, deltas: Record<number, number>, at = Date.now()): PartyScoreState {
  const changes: ScoreLog['changes'] = [];
  for (const p of s.players) {
    const d = deltas[p.id];
    if (d === undefined || d === 0) continue;
    if (!isValidDelta(d)) return s;
    changes.push({ id: p.id, name: p.name, delta: d });
  }
  if (changes.length === 0) return s;
  const n = clone(s);
  for (const c of changes) n.players.find((x) => x.id === c.id)!.score += c.delta;
  n.round += 1;
  pushLog(n, {
    at,
    game: n.game,
    round: n.round,
    kind: 'batch',
    text: '同时结算：' + changes.map((c) => c.name + ' ' + fmtDelta(c.delta)).join('，'),
    changes,
  });
  return n;
}

export function addPlayer(s: PartyScoreState, name?: string, at = Date.now()): PartyScoreState {
  if (s.players.length >= MAX_PLAYERS) return s;
  const n = clone(s);
  const id = n.nextPlayerId;
  n.nextPlayerId += 1;
  const finalName = cleanName(name ?? '', n.players.length + 1);
  n.players.push({ id, name: finalName, score: 0 });
  pushLog(n, { at, game: n.game, round: n.round, kind: 'roster', text: '加入 ' + finalName, changes: [] });
  return n;
}

export function removePlayer(s: PartyScoreState, playerId: number, at = Date.now()): PartyScoreState {
  if (s.players.length <= MIN_PLAYERS) return s;
  const p = s.players.find((x) => x.id === playerId);
  if (!p) return s;
  const n = clone(s);
  n.players = n.players.filter((x) => x.id !== playerId);
  pushLog(n, { at, game: n.game, round: n.round, kind: 'roster', text: '移除 ' + p.name, changes: [] });
  return n;
}

export function renamePlayer(s: PartyScoreState, playerId: number, name: string): PartyScoreState {
  const p = s.players.find((x) => x.id === playerId);
  if (!p) return s;
  const idx = s.players.findIndex((x) => x.id === playerId) + 1;
  const finalName = cleanName(name, idx);
  if (finalName === p.name) return s;
  const n = clone(s);
  n.players.find((x) => x.id === playerId)!.name = finalName;
  return n;
}

/** 清空分数，保留名单。 */
export function clearScores(s: PartyScoreState, at = Date.now()): PartyScoreState {
  const n = clone(s);
  n.players = n.players.map((p) => ({ ...p, score: 0 }));
  n.round = 0;
  pushLog(n, { at, game: n.game, round: 0, kind: 'clear', text: '清空分数（保留名单）', changes: [] });
  return n;
}

/** 开新局：分数清零、轮次归零、局数加一，保留名单。 */
export function newGame(s: PartyScoreState, at = Date.now()): PartyScoreState {
  const n = clone(s);
  n.players = n.players.map((p) => ({ ...p, score: 0 }));
  n.round = 0;
  n.game += 1;
  pushLog(n, { at, game: n.game, round: 0, kind: 'new', text: '开新局：第 ' + n.game + ' 局', changes: [] });
  return n;
}

export function ranking(s: PartyScoreState): (ScorePlayer & { rank: number })[] {
  const sorted = s.players
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => b.score - a.score || a.i - b.i);
  let rank = 0;
  let prev: number | null = null;
  return sorted.map((p, idx) => {
    if (prev === null || p.score !== prev) rank = idx + 1;
    prev = p.score;
    return { id: p.id, name: p.name, score: p.score, rank };
  });
}

export function pushUndo(undo: PartyScoreState[], prev: PartyScoreState): PartyScoreState[] {
  const next = [...undo, prev];
  return next.length > UNDO_LIMIT ? next.slice(next.length - UNDO_LIMIT) : next;
}

function safeStorage(): StorageLike | null {
  try {
    const ls = (globalThis as { localStorage?: StorageLike }).localStorage;
    if (!ls || typeof ls.getItem !== 'function' || typeof ls.setItem !== 'function') return null;
    return ls;
  } catch {
    return null;
  }
}

function isPlayer(x: unknown): x is ScorePlayer {
  if (!x || typeof x !== 'object') return false;
  const p = x as Record<string, unknown>;
  return typeof p.id === 'number' && typeof p.name === 'string' && typeof p.score === 'number' && Number.isFinite(p.score);
}

function parseState(raw: unknown): PartyScoreState | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.players)) return null;
  const players = o.players.filter(isPlayer).slice(0, MAX_PLAYERS).map((p, i) => ({ id: p.id, name: cleanName(p.name, i + 1), score: Math.trunc(p.score) }));
  if (players.length < MIN_PLAYERS) return null;
  const ids = new Set(players.map((p) => p.id));
  if (ids.size !== players.length) return null;
  const logs: ScoreLog[] = Array.isArray(o.logs)
    ? (o.logs as unknown[]).filter((l): l is ScoreLog => {
        if (!l || typeof l !== 'object') return false;
        const x = l as Record<string, unknown>;
        return typeof x.id === 'number' && typeof x.at === 'number' && typeof x.text === 'string' && Array.isArray(x.changes);
      }).map((l) => ({
        id: l.id,
        at: l.at,
        game: typeof l.game === 'number' ? l.game : 1,
        round: typeof l.round === 'number' ? l.round : 0,
        kind: (['score', 'batch', 'clear', 'new', 'roster'] as string[]).includes(l.kind) ? l.kind : 'score',
        text: l.text,
        changes: l.changes.filter((c) => c && typeof c.delta === 'number').map((c) => ({ id: c.id, name: String(c.name ?? ''), delta: c.delta })),
      }))
    : [];
  const maxPid = Math.max(...players.map((p) => p.id));
  const maxLid = logs.reduce((m, l) => Math.max(m, l.id), 0);
  return {
    players,
    logs,
    round: typeof o.round === 'number' && o.round >= 0 ? Math.floor(o.round) : 0,
    game: typeof o.game === 'number' && o.game >= 1 ? Math.floor(o.game) : 1,
    nextPlayerId: typeof o.nextPlayerId === 'number' && o.nextPlayerId > maxPid ? o.nextPlayerId : maxPid + 1,
    nextLogId: typeof o.nextLogId === 'number' && o.nextLogId > maxLid ? o.nextLogId : maxLid + 1,
  };
}

export function parsePartyScoreSave(raw: unknown): PartyScoreSave | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const state = parseState(o.state ?? o);
  if (!state) return null;
  const undo = Array.isArray(o.undo) ? o.undo.map(parseState).filter((x): x is PartyScoreState => !!x).slice(-UNDO_LIMIT) : [];
  return { state, undo };
}

export function loadPartyScore(storage?: StorageLike | null): PartyScoreSave | null {
  const store = storage === undefined ? safeStorage() : storage;
  if (!store) return null;
  try {
    const raw = store.getItem(PARTY_SCORE_KEY);
    if (!raw) return null;
    return parsePartyScoreSave(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** 写入失败（禁用、配额、抛错）时返回 false，页面继续用内存状态。 */
export function savePartyScore(save: PartyScoreSave, storage?: StorageLike | null): boolean {
  const store = storage === undefined ? safeStorage() : storage;
  if (!store) return false;
  try {
    store.setItem(PARTY_SCORE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export function formatLogTime(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, '0');
  return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
}
