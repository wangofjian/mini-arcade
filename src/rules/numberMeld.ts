/** 数字组牌：拉密思路简化。四色 1–13 各两张 + 百搭；首次出门 30 点；先出完手牌者胜。 */

export type NmColor = 'red' | 'blue' | 'yellow' | 'black';
export const NM_COLORS: NmColor[] = ['red', 'blue', 'yellow', 'black'];
export const NM_COLOR_LABEL: Record<NmColor, string> = {
  red: '红', blue: '蓝', yellow: '黄', black: '黑',
};

export type NmTile = { id: number; color: NmColor | null; n: number | null; joker: boolean };
export type NmMeld = NmTile[];
export type NmMode = 'ai' | 'pass';
export type NmPhase = 'handoff' | 'turn' | 'over';

export type NmPlayer = { name: string; hand: NmTile[]; opened: boolean; ai: boolean };

export type NmState = {
  mode: NmMode;
  players: NmPlayer[];
  table: NmMeld[];
  pot: NmTile[];
  turn: number;
  phase: NmPhase;
  seed: number;
  message: string;
  winner: number | null;
  /** 本回合开始时的快照，用于撤销未确认操作 */
  turnSnapshot: string | null;
  dirty: boolean;
  /** 整理区：从桌面拆下或从手牌放入、尚未重新组成合法组合的牌 */
  tray: NmTile[];
};

export const INITIAL_THRESHOLD = 30;

function nextSeed(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

function shuffle<T>(arr: T[], seed: number): { arr: T[]; seed: number } {
  const a = arr.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    const r = nextSeed(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return { arr: a, seed: s };
}

export function buildTiles(): NmTile[] {
  const tiles: NmTile[] = [];
  let id = 1;
  for (const color of NM_COLORS) {
    for (let n = 1; n <= 13; n++) {
      tiles.push({ id: id++, color, n, joker: false });
      tiles.push({ id: id++, color, n, joker: false });
    }
  }
  tiles.push({ id: id++, color: null, n: null, joker: true });
  tiles.push({ id: id++, color: null, n: null, joker: true });
  return tiles;
}

export function tileLabel(t: NmTile): string {
  if (t.joker) return '百搭';
  return NM_COLOR_LABEL[t.color!] + t.n;
}

export function tilePoints(t: NmTile): number {
  if (t.joker) return 30;
  return t.n ?? 0;
}

function isRun(tiles: NmTile[]): boolean {
  if (tiles.length < 3) return false;
  // 同色顺子，百搭可填
  const color = tiles.find((t) => !t.joker)?.color;
  if (!color) return false;
  if (tiles.some((t) => !t.joker && t.color !== color)) return false;
  const nums = tiles.map((t) => (t.joker ? null : t.n!));
  // 尝试所有百搭赋值
  return canFillRun(nums);
}

function canFillRun(nums: (number | null)[]): boolean {
  const fixed = nums.map((n, i) => ({ n, i })).filter((x) => x.n !== null) as { n: number; i: number }[];
  if (fixed.length === 0) return nums.length >= 3;
  fixed.sort((a, b) => a.n - b.n);
  for (let i = 1; i < fixed.length; i++) if (fixed[i].n === fixed[i - 1].n) return false;
  const min = fixed[0].n;
  const max = fixed[fixed.length - 1].n;
  if (max - min + 1 > nums.length) return false;
  if (max - min + 1 < nums.length) {
    // 有多余空位只能靠百搭延伸两端
    const need = max - min + 1;
    const jokers = nums.length - fixed.length;
    const holes = need - fixed.length;
    if (holes > jokers) return false;
    // 剩余百搭用于两端延伸：总长 = nums.length 必须能覆盖
    return nums.length <= 13 && min - (jokers - holes) >= 1 && max + (jokers - holes) <= 13 || holes === jokers;
  }
  // 正好覆盖区间
  for (let v = min; v <= max; v++) {
    if (!fixed.some((f) => f.n === v)) {
      // must be joker slot — already counted
    }
  }
  return true;
}

function isSet(tiles: NmTile[]): boolean {
  if (tiles.length < 3 || tiles.length > 4) return false;
  const num = tiles.find((t) => !t.joker)?.n;
  if (num == null) return false;
  if (tiles.some((t) => !t.joker && t.n !== num)) return false;
  const colors = tiles.filter((t) => !t.joker).map((t) => t.color!);
  if (new Set(colors).size !== colors.length) return false;
  return true;
}

export function isValidMeld(tiles: NmTile[]): boolean {
  if (tiles.length < 3) return false;
  return isRun(tiles) || isSet(tiles);
}

export function tableValid(table: NmMeld[]): boolean {
  return table.every(isValidMeld);
}

export function createNumberMeld(mode: NmMode, humanCount: number, seed: number): NmState {
  const total = mode === 'ai' ? Math.max(2, Math.min(4, humanCount + 1)) : Math.max(2, Math.min(4, humanCount));
  const sh = shuffle(buildTiles(), seed);
  let pot = sh.arr;
  const players: NmPlayer[] = Array.from({ length: total }, (_, i) => {
    const hand = pot.slice(0, 14);
    pot = pot.slice(14);
    return {
      name: mode === 'ai' && i === total - 1 ? '电脑' : (i + 1) + '号',
      hand,
      opened: false,
      ai: mode === 'ai' && i === total - 1,
    };
  });
  return {
    mode,
    players,
    table: [],
    pot,
    turn: 0,
    phase: mode === 'pass' ? 'handoff' : 'turn',
    seed: sh.seed,
    message: mode === 'pass'
      ? '请把手机交给 ' + players[0].name + '。首次出门需一组或多组合计至少 ' + INITIAL_THRESHOLD + ' 点。'
      : '首次出门需合计至少 ' + INITIAL_THRESHOLD + ' 点。可组同色顺子或同数异色，至少 3 张。',
    winner: null,
    turnSnapshot: null,
    dirty: false,
    tray: [],
  };
}

function snap(s: NmState): string {
  return JSON.stringify({
    players: s.players.map((p) => ({ hand: p.hand, opened: p.opened })),
    table: s.table,
    pot: s.pot,
    tray: s.tray ?? [],
  });
}

export function beginTurn(s: NmState): NmState {
  if (s.phase === 'handoff') {
    return {
      ...s,
      phase: 'turn',
      turnSnapshot: snap(s),
      dirty: false,
      message: s.players[s.turn].name + ' 的回合：从手牌组出合法组合，或摸一张牌结束。',
    };
  }
  if (s.phase === 'turn' && !s.turnSnapshot) {
    return { ...s, turnSnapshot: snap(s), dirty: false };
  }
  return s;
}

export function undoTurn(s: NmState): NmState {
  if (!s.turnSnapshot || !s.dirty) return s;
  const data = JSON.parse(s.turnSnapshot) as {
    players: { hand: NmTile[]; opened: boolean }[];
    table: NmMeld[];
    pot: NmTile[];
    tray?: NmTile[];
  };
  const players = s.players.map((p, i) => ({ ...p, hand: data.players[i].hand, opened: data.players[i].opened }));
  return {
    ...s,
    players,
    table: data.table,
    pot: data.pot,
    tray: data.tray ?? [],
    dirty: false,
    message: '已撤销本回合未确认的操作。',
  };
}

/** 从手牌打出一组新组合到桌面。 */
export function playNewMeld(s: NmState, handIndices: number[]): NmState {
  if (s.phase !== 'turn' || s.winner !== null) return s;
  const p = s.players[s.turn];
  const idxs = [...new Set(handIndices)].sort((a, b) => a - b);
  if (idxs.some((i) => i < 0 || i >= p.hand.length)) return s;
  const meld = idxs.map((i) => p.hand[i]);
  if (!isValidMeld(meld)) return { ...s, message: '这不是合法的顺子或刻子。' };
  const points = meld.reduce((sum, t) => sum + tilePoints(t), 0);
  if (!p.opened && points < INITIAL_THRESHOLD) {
    return { ...s, message: '首次出门需要至少 ' + INITIAL_THRESHOLD + ' 点（当前 ' + points + '）。可一次出多组后再试，或加大组合。' };
  }
  // 简化：首次可一次出一组达到阈值；多组需连续调用且未确认前 opened 仍 false——允许累计
  const base = s.dirty ? s : { ...s, turnSnapshot: s.turnSnapshot ?? snap(s) };
  const hand = p.hand.filter((_, i) => !idxs.includes(i));
  const players = base.players.map((pl, i) =>
    i === base.turn ? { ...pl, hand, opened: pl.opened || points >= INITIAL_THRESHOLD } : pl,
  );
  // 首次多组：若尚未 opened，检查本回合已出桌面新增点数
  let opened = players[base.turn].opened;
  if (!p.opened) {
    const gained = [...base.table, meld].filter((m) => true);
    // 简化：单组达到阈值即 opened；若未达到则拒绝（上面已拦）。多组首次：允许若当前 meld 自身达标。
    opened = points >= INITIAL_THRESHOLD;
    if (!opened) return { ...s, message: '首次出门这一组需至少 ' + INITIAL_THRESHOLD + ' 点。' };
  }
  players[base.turn] = { ...players[base.turn], opened: true };
  const table = [...base.table, meld];
  const next = { ...base, players, table, dirty: true, message: '已打出组合：' + meld.map(tileLabel).join(' ') };
  if (hand.length === 0 && (next.tray ?? []).length === 0) {
    return { ...next, phase: 'over', winner: base.turn, message: players[base.turn].name + ' 出完手牌，获胜！' };
  }
  return next;
}

export function drawTile(s: NmState): NmState {
  if (s.phase !== 'turn' || s.winner !== null) return s;
  if (s.dirty || (s.tray ?? []).length > 0) return { ...s, message: '本回合已改动桌面/手牌，请先「确认结束」或「撤销」。不能摸牌。' };
  if (s.pot.length === 0) return { ...s, message: '牌池已空。' };
  const tile = s.pot[0];
  const pot = s.pot.slice(1);
  const players = s.players.map((p, i) => (i === s.turn ? { ...p, hand: [...p.hand, tile] } : p));
  return endTurn({
    ...s,
    players,
    pot,
    dirty: false,
    turnSnapshot: null,
    tray: [],
    message: players[s.turn].name + ' 摸了一张牌。',
  });
}

type NmSnap = {
  players: { hand: NmTile[]; opened: boolean }[];
  table: NmMeld[];
  pot: NmTile[];
  tray?: NmTile[];
};

function readSnap(s: NmState): NmSnap | null {
  if (!s.turnSnapshot) return null;
  try {
    return JSON.parse(s.turnSnapshot) as NmSnap;
  } catch {
    return null;
  }
}

/** 本回合从手牌打到桌上（含整理区）的牌。 */
export function tilesPlayedFromHand(s: NmState): NmTile[] {
  const snapData = readSnap(s);
  const p = s.players[s.turn];
  if (!snapData || !p) return [];
  const before = snapData.players[s.turn]?.hand ?? [];
  const now = new Set(p.hand.map((t) => t.id));
  return before.filter((t) => !now.has(t.id));
}

/** 回合开始时当前玩家是否已开门。 */
export function openedAtTurnStart(s: NmState): boolean {
  const snapData = readSnap(s);
  if (!snapData) return !!s.players[s.turn]?.opened;
  return !!snapData.players[s.turn]?.opened;
}

function tableIds(table: NmMeld[]): Set<number> {
  const ids = new Set<number>();
  for (const m of table) for (const t of m) ids.add(t.id);
  return ids;
}

export function confirmTurn(s: NmState): NmState {
  if (s.phase !== 'turn' || !s.dirty) return { ...s, message: '没有需要确认的改动。' };
  const tray = s.tray ?? [];
  if (tray.length > 0) {
    return { ...s, message: '整理区还有 ' + tray.length + ' 张牌，请先把它们组成合法组合放回桌面，或撤销本回合。' };
  }
  if (!tableValid(s.table)) return { ...s, message: '桌面上有不合法组合，请继续调整或撤销后重试。' };
  const snapData = readSnap(s);
  if (snapData) {
    const before = tableIds(snapData.table);
    const after = tableIds(s.table);
    for (const id of before) {
      if (!after.has(id)) return { ...s, message: '桌上原有的牌必须全部留在桌面组合中，请撤销后重试。' };
    }
  }
  const played = tilesPlayedFromHand(s);
  if (played.length === 0) {
    return { ...s, message: '本回合至少要打出一张手牌；只调整桌面不能结束回合。可「撤销本回合」后摸牌。' };
  }
  let players = s.players;
  if (!openedAtTurnStart(s)) {
    const pts = played.reduce((sum, t) => sum + tilePoints(t), 0);
    if (pts < INITIAL_THRESHOLD) {
      return { ...s, message: '首次出门只能用手牌组牌，且合计至少 ' + INITIAL_THRESHOLD + ' 点（当前 ' + pts + ' 点）。' };
    }
    players = s.players.map((p, i) => (i === s.turn ? { ...p, opened: true } : p));
  }
  if (s.players[s.turn].hand.length === 0) {
    return { ...s, players, phase: 'over', winner: s.turn, message: s.players[s.turn].name + ' 出完手牌，获胜！' };
  }
  return endTurn({ ...s, players, turnSnapshot: null, dirty: false, tray: [], message: '回合结束。' });
}

function markDirty(s: NmState): NmState {
  return s.dirty ? s : { ...s, turnSnapshot: s.turnSnapshot ?? snap(s), dirty: true };
}

function canAct(s: NmState): boolean {
  return s.phase === 'turn' && s.winner === null;
}

/** 把桌面上某组合中的一张牌拆到整理区。未开门（回合开始时）不能动桌上的牌。 */
export function liftTableTile(s: NmState, meldIndex: number, tileIndex: number): NmState {
  if (!canAct(s)) return s;
  const meld = s.table[meldIndex];
  if (!meld || !meld[tileIndex]) return s;
  if (!openedAtTurnStart(s)) {
    return { ...s, message: '首次出门前不能拆改桌上已有的组合，只能用手牌组出至少 ' + INITIAL_THRESHOLD + ' 点。' };
  }
  const base = markDirty(s);
  const tile = meld[tileIndex];
  const rest = meld.filter((_, i) => i !== tileIndex);
  const table = base.table.map((m, i) => (i === meldIndex ? rest : m)).filter((m) => m.length > 0);
  return { ...base, table, tray: [...(base.tray ?? []), tile], dirty: true, message: '已把 ' + tileLabel(tile) + ' 拆到整理区。' };
}

/** 把整个桌面组合拆到整理区。 */
export function liftTableMeld(s: NmState, meldIndex: number): NmState {
  if (!canAct(s)) return s;
  const meld = s.table[meldIndex];
  if (!meld) return s;
  if (!openedAtTurnStart(s)) {
    return { ...s, message: '首次出门前不能拆改桌上已有的组合，只能用手牌组出至少 ' + INITIAL_THRESHOLD + ' 点。' };
  }
  const base = markDirty(s);
  const table = base.table.filter((_, i) => i !== meldIndex);
  return { ...base, table, tray: [...(base.tray ?? []), ...meld], dirty: true, message: '已把一组拆到整理区：' + meld.map(tileLabel).join(' ') };
}

/** 把手牌按索引放入整理区，便于和桌上拆下的牌重新组合。 */
export function stageHandTiles(s: NmState, handIndices: number[]): NmState {
  if (!canAct(s)) return s;
  const p = s.players[s.turn];
  const idxs = [...new Set(handIndices)].filter((i) => i >= 0 && i < p.hand.length);
  if (idxs.length === 0) return { ...s, message: '请先在手牌中点选要放入整理区的牌。' };
  const base = markDirty(s);
  const moved = idxs.map((i) => p.hand[i]);
  const hand = p.hand.filter((_, i) => !idxs.includes(i));
  const players = base.players.map((pl, i) => (i === base.turn ? { ...pl, hand } : pl));
  return { ...base, players, tray: [...(base.tray ?? []), ...moved], dirty: true, message: '已把手牌放入整理区：' + moved.map(tileLabel).join(' ') };
}

/** 用整理区中选中的牌组成一组放到桌面。组合必须合法。 */
export function placeTrayMeld(s: NmState, trayIndices: number[]): NmState {
  if (!canAct(s)) return s;
  const tray = s.tray ?? [];
  const idxs = [...new Set(trayIndices)].sort((a, b) => a - b);
  if (idxs.length === 0 || idxs.some((i) => i < 0 || i >= tray.length)) {
    return { ...s, message: '请先在整理区点选要组成一组的牌。' };
  }
  const meld = idxs.map((i) => tray[i]);
  if (!isValidMeld(meld)) return { ...s, message: '整理区选中的牌不是合法的顺子或刻子。' };
  const base = markDirty(s);
  const rest = tray.filter((_, i) => !idxs.includes(i));
  const next: NmState = {
    ...base,
    tray: rest,
    table: [...base.table, meld],
    dirty: true,
    message: '已放到桌面：' + meld.map(tileLabel).join(' '),
  };
  if (next.players[next.turn].hand.length === 0 && rest.length === 0 && tableValid(next.table)) {
    // 仍需确认：确认时检查是否打出过手牌、原桌面牌是否都在。
    return { ...next, message: next.message + '。手牌已空，点「确认结束回合」结算。' };
  }
  return next;
}

/** 把整理区里原本属于手牌的牌收回手牌（桌上拆下的牌不能收回手牌）。 */
export function returnTrayToHand(s: NmState, trayIndices: number[]): NmState {
  if (!canAct(s)) return s;
  const tray = s.tray ?? [];
  const idxs = [...new Set(trayIndices)].filter((i) => i >= 0 && i < tray.length);
  if (idxs.length === 0) return { ...s, message: '请先在整理区点选要收回的牌。' };
  const snapData = readSnap(s);
  const startHand = new Set((snapData?.players[s.turn]?.hand ?? s.players[s.turn].hand).map((t) => t.id));
  const chosen = idxs.map((i) => tray[i]);
  if (chosen.some((t) => !startHand.has(t.id))) {
    return { ...s, message: '桌上拆下的牌必须重新放回桌面，不能收进手牌。' };
  }
  const rest = tray.filter((_, i) => !idxs.includes(i));
  const players = s.players.map((pl, i) => (i === s.turn ? { ...pl, hand: [...pl.hand, ...chosen] } : pl));
  return { ...s, players, tray: rest, message: '已收回手牌：' + chosen.map(tileLabel).join(' ') };
}

function endTurn(s: NmState): NmState {
  const n = s.players.length;
  const turn = (s.turn + 1) % n;
  const modePass = s.mode === 'pass';
  return {
    ...s,
    turn,
    phase: modePass ? 'handoff' : 'turn',
    turnSnapshot: null,
    dirty: false,
    message: modePass
      ? '请把手机交给 ' + s.players[turn].name + '。'
      : '轮到 ' + s.players[turn].name + '。',
  };
}

/** 提示：找手牌中一组合法组合（不代出）。 */
export function hintMeld(s: NmState): { indices: number[]; text: string } | null {
  const hand = s.players[s.turn]?.hand ?? [];
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      for (let k = j + 1; k < hand.length; k++) {
        const idxs = [i, j, k];
        const meld = idxs.map((x) => hand[x]);
        if (!isValidMeld(meld)) continue;
        const pts = meld.reduce((sum, t) => sum + tilePoints(t), 0);
        if (!s.players[s.turn].opened && pts < INITIAL_THRESHOLD) continue;
        return { indices: idxs, text: '建议打出：' + meld.map(tileLabel).join(' ') + '（' + pts + ' 点）。' };
      }
    }
  }
  // 试 4 张
  for (let i = 0; i < hand.length; i++) {
    for (let j = i + 1; j < hand.length; j++) {
      for (let k = j + 1; k < hand.length; k++) {
        for (let l = k + 1; l < hand.length; l++) {
          const idxs = [i, j, k, l];
          const meld = idxs.map((x) => hand[x]);
          if (!isValidMeld(meld)) continue;
          const pts = meld.reduce((sum, t) => sum + tilePoints(t), 0);
          if (!s.players[s.turn].opened && pts < INITIAL_THRESHOLD) continue;
          return { indices: idxs, text: '建议打出：' + meld.map(tileLabel).join(' ') + '（' + pts + ' 点）。' };
        }
      }
    }
  }
  return { indices: [], text: '暂未找到可出门的组合，可摸一张牌。' };
}

export function aiTakeTurn(s: NmState): NmState {
  let cur = beginTurn(s);
  const h = hintMeld(cur);
  if (h && h.indices.length >= 3) {
    cur = playNewMeld(cur, h.indices);
    if (cur.dirty) cur = confirmTurn(cur);
    return cur;
  }
  return drawTile(cur);
}
