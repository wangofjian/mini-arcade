/**
 * 达芬奇密码：黑白两色数字牌 0–11，每色另有一张「任意」牌，共 26 张。
 * 两人各 4 张，按数字从小到大排好（同数字黑在白左），任意牌由持有者自选位置。
 * 回合：抽一张（牌堆空则不抽），猜对方某张未亮出的牌；猜对可继续或停手；猜错亮出自己刚抽的牌（没抽则亮出自己一张）。
 */

export type NdColor = 'b' | 'w';
export type NdMode = 'ai' | 'two';
/** value: 0–11，12 表示任意牌 */
export type NdTile = { id: number; color: NdColor; value: number };
export type NdCard = { tile: NdTile; revealed: boolean; placed: boolean };
export type NdPhase = 'place' | 'handover' | 'guess' | 'decide' | 'over';

export const ND_JOKER = 12;
export const ND_HAND = 4;

export type NdPlayer = { hand: NdCard[]; drawn: NdCard | null };

export type NdState = {
  mode: NdMode;
  players: [NdPlayer, NdPlayer];
  pile: NdTile[];
  turn: 0 | 1;
  phase: NdPhase;
  /** 等待放置任意牌的玩家，按顺序 */
  placing: number[];
  seed: number;
  winner: 0 | 1 | null;
  log: string[];
  guesses: number;
};

export function ndNext(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

export function tileText(t: NdTile): string {
  return (t.color === 'b' ? '黑' : '白') + (t.value === ND_JOKER ? '任意' : String(t.value));
}

export function buildDeck(): NdTile[] {
  const deck: NdTile[] = [];
  let id = 0;
  for (const color of ['b', 'w'] as NdColor[]) {
    for (let v = 0; v <= 11; v++) deck.push({ id: id++, color, value: v });
    deck.push({ id: id++, color, value: ND_JOKER });
  }
  return deck;
}

function sortKey(t: NdTile): number {
  return t.value * 2 + (t.color === 'b' ? 0 : 1);
}

/** 把一张非任意牌插入已排好的手牌 */
export function insertSorted(hand: NdCard[], card: NdCard): NdCard[] {
  const out = hand.slice();
  let i = 0;
  while (i < out.length) {
    const c = out[i];
    if (c.tile.value !== ND_JOKER && sortKey(c.tile) > sortKey(card.tile)) break;
    if (c.tile.value === ND_JOKER) {
      // 任意牌位置由持有者决定，按其代表的区间跳过：若任意牌右侧有更小的牌则任意牌在前
      const right = out.slice(i + 1).find((x) => x.tile.value !== ND_JOKER);
      const left = out.slice(0, i).reverse().find((x) => x.tile.value !== ND_JOKER);
      if (right && sortKey(right.tile) <= sortKey(card.tile) && !(left && sortKey(left.tile) > sortKey(card.tile))) { i++; continue; }
      if (!right && left && sortKey(left.tile) <= sortKey(card.tile)) { i++; continue; }
      break;
    }
    i++;
  }
  out.splice(i, 0, card);
  return out;
}

export function createDeduce(mode: NdMode, seed = 1): NdState {
  const deck = buildDeck();
  let s = seed;
  for (let i = deck.length - 1; i > 0; i--) {
    const r = ndNext(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const hands: NdCard[][] = [[], []];
  for (let k = 0; k < ND_HAND; k++) for (const p of [0, 1]) hands[p].push({ tile: deck.pop()!, revealed: false, placed: false });
  const players = hands.map((h) => {
    const normal = h.filter((c) => c.tile.value !== ND_JOKER).sort((a, b) => sortKey(a.tile) - sortKey(b.tile)).map((c) => ({ ...c, placed: true }));
    const jokers = h.filter((c) => c.tile.value === ND_JOKER);
    return { hand: [...normal, ...jokers], drawn: null };
  }) as [NdPlayer, NdPlayer];
  const placing: number[] = [];
  for (const p of [0, 1]) if (players[p].hand.some((c) => !c.placed)) placing.push(p);
  return {
    mode, players, pile: deck, turn: 0, phase: placing.length ? 'place' : 'guess', placing, seed: s, winner: null, log: [], guesses: 0,
  };
}

/** 把任意牌放到位置 index（0..hand.length-1，表示插在该位置之前的空隙编号，最大为 length-1+? 用 0..n） */
export function placeJoker(s: NdState, player: number, index: number): NdState | null {
  if (s.phase !== 'place' || s.placing[0] !== player) return null;
  const p = s.players[player];
  const joker = p.hand.find((c) => !c.placed);
  if (!joker) return null;
  const rest = p.hand.filter((c) => c !== joker);
  if (index < 0 || index > rest.length) return null;
  const hand = rest.slice();
  hand.splice(index, 0, { ...joker, placed: true });
  const players = s.players.map((x, i) => (i === player ? { ...x, hand } : x)) as [NdPlayer, NdPlayer];
  const placing = s.placing.slice(1);
  // 同一玩家可能有两张任意牌
  if (players[player].hand.some((c) => !c.placed)) placing.unshift(player);
  return { ...s, players, placing, phase: placing.length ? 'place' : s.mode === 'two' ? 'handover' : 'guess' };
}

export function autoPlaceJokers(s: NdState): NdState {
  let cur = s;
  while (cur.phase === 'place') {
    const p = cur.placing[0];
    const hand = cur.players[p].hand;
    const idx = hand.filter((c) => c.placed).length;
    cur = placeJoker(cur, p, idx)!;
  }
  return cur;
}

export function beginTurnView(s: NdState): NdState {
  if (s.phase !== 'handover') return s;
  return { ...s, phase: 'guess' };
}

function updatePlayer(s: NdState, i: number, p: NdPlayer): [NdPlayer, NdPlayer] {
  return s.players.map((x, k) => (k === i ? p : x)) as [NdPlayer, NdPlayer];
}

/** 回合开始抽一张。已抽过则不变。 */
export function drawTile(s: NdState): NdState {
  if (s.phase !== 'guess' || s.players[s.turn].drawn) return s;
  if (s.pile.length === 0) return s;
  const pile = s.pile.slice();
  const tile = pile.pop()!;
  const me = s.players[s.turn];
  return { ...s, pile, players: updatePlayer(s, s.turn, { ...me, drawn: { tile, revealed: false, placed: true } }) };
}

function endTurnTo(s: NdState, next: 0 | 1): NdState {
  return { ...s, turn: next, phase: s.mode === 'two' ? 'handover' : 'guess' };
}

export type GuessResult = { state: NdState; correct: boolean };

export function guessTile(s: NdState, targetIndex: number, value: number): GuessResult | null {
  if (s.phase !== 'guess' || s.winner !== null) return null;
  const me = s.turn;
  const opp: 0 | 1 = me === 0 ? 1 : 0;
  const target = s.players[opp].hand[targetIndex];
  if (!target || target.revealed) return null;
  if (value < 0 || value > ND_JOKER) return null;
  const correct = target.tile.value === value;
  const guesses = s.guesses + 1;
  const label = (v: number) => (v === ND_JOKER ? '任意' : String(v));
  if (correct) {
    const hand = s.players[opp].hand.map((c, i) => (i === targetIndex ? { ...c, revealed: true } : c));
    const players = updatePlayer(s, opp, { ...s.players[opp], hand });
    const log = [...s.log, ndName(s, me) + ' 猜' + ndName(s, opp) + '第 ' + (targetIndex + 1) + ' 张是 ' + label(value) + '，猜对了'];
    if (hand.every((c) => c.revealed)) {
      // 猜对最后一张：把自己抽的牌收回手中
      const mine = players[me];
      const withDrawn = mine.drawn ? { hand: insertSorted(mine.hand, { ...mine.drawn, revealed: false }), drawn: null } : mine;
      return { state: { ...s, players: updatePlayer({ ...s, players }, me, withDrawn), winner: me, phase: 'over', log, guesses }, correct };
    }
    return { state: { ...s, players, phase: 'decide', log, guesses }, correct };
  }
  // 猜错
  let mine = s.players[me];
  let log = [...s.log, ndName(s, me) + ' 猜' + ndName(s, opp) + '第 ' + (targetIndex + 1) + ' 张是 ' + label(value) + '，猜错了'];
  if (mine.drawn) {
    const drawn = { ...mine.drawn, revealed: true };
    mine = { hand: insertSorted(mine.hand, drawn), drawn: null };
    log = [...log, ndName(s, me) + ' 亮出刚抽的 ' + tileText(drawn.tile)];
  } else {
    const idx = mine.hand.findIndex((c) => !c.revealed);
    if (idx >= 0) {
      mine = { ...mine, hand: mine.hand.map((c, i) => (i === idx ? { ...c, revealed: true } : c)) };
      log = [...log, '牌堆已空，' + ndName(s, me) + ' 亮出自己的 ' + tileText(mine.hand[idx].tile)];
    }
  }
  let players = updatePlayer(s, me, mine);
  let winner: 0 | 1 | null = null;
  if (mine.hand.every((c) => c.revealed)) winner = opp;
  const ns: NdState = { ...s, players, log, guesses, winner };
  if (winner !== null) return { state: { ...ns, phase: 'over' }, correct };
  return { state: endTurnTo(ns, opp), correct };
}

export function continueGuessing(s: NdState): NdState {
  if (s.phase !== 'decide') return s;
  return { ...s, phase: 'guess' };
}

export function stopGuessing(s: NdState): NdState {
  if (s.phase !== 'decide') return s;
  const me = s.turn;
  const opp: 0 | 1 = me === 0 ? 1 : 0;
  const mine = s.players[me];
  const players = mine.drawn ? updatePlayer(s, me, { hand: insertSorted(mine.hand, { ...mine.drawn, revealed: false }), drawn: null }) : s.players;
  return endTurnTo({ ...s, players, log: [...s.log, ndName(s, me) + ' 停手，收回抽到的牌'] }, opp);
}

export function ndName(s: NdState, p: number): string {
  if (s.mode === 'ai') return p === 0 ? '你' : '电脑';
  return p === 0 ? '玩家一' : '玩家二';
}

/** 根据排序规则推断对方某张牌的可能值 */
export function possibleValues(hand: NdCard[], index: number): number[] {
  const card = hand[index];
  if (!card || card.revealed) return [];
  const all: number[] = [];
  for (let v = 0; v <= 11; v++) all.push(v);
  all.push(ND_JOKER);
  // 左侧最近的已亮出非任意牌为下界，右侧最近的为上界
  let lo = -1;
  let hi = 25;
  for (let i = index - 1; i >= 0; i--) {
    const c = hand[i];
    if (c.revealed && c.tile.value !== ND_JOKER) { lo = sortKey(c.tile); break; }
  }
  for (let i = index + 1; i < hand.length; i++) {
    const c = hand[i];
    if (c.revealed && c.tile.value !== ND_JOKER) { hi = sortKey(c.tile); break; }
  }
  // 未亮出的非任意牌也按顺序约束：左侧牌数给出更松的界，这里只用已亮出的牌
  return all.filter((v) => {
    if (v === ND_JOKER) return true;
    const k = card.tile.color === 'b' ? v * 2 : v * 2 + 1;
    return k > lo && k < hi;
  });
}

export type NdHint = { index: number | null; value: number | null; reason: string };

export function hintDeduce(s: NdState, viewer: number = s.turn): NdHint {
  if (s.phase !== 'guess' && s.phase !== 'decide') return { index: null, value: null, reason: '轮到你猜的时候才能给建议。' };
  if (s.phase === 'decide') return { index: null, value: null, reason: '建议：如果对下一张把握不大，可以停手保住刚抽的牌。提示只建议，不会代操作。' };
  const opp = viewer === 0 ? 1 : 0;
  const hand = s.players[opp].hand;
  let best: { index: number; value: number; n: number } | null = null;
  hand.forEach((c, i) => {
    if (c.revealed) return;
    const pv = possibleValues(hand, i);
    if (pv.length === 0) return;
    if (!best || pv.length < best.n) {
      // 选可能值里居中的一个
      best = { index: i, value: pv[Math.floor(pv.length / 2)], n: pv.length };
    }
  });
  if (!best) return { index: null, value: null, reason: '对方没有可猜的牌。' };
  const b = best as { index: number; value: number; n: number };
  return {
    index: b.index, value: b.value,
    reason: '建议：猜对方第 ' + (b.index + 1) + ' 张（' + (hand[b.index].tile.color === 'b' ? '黑' : '白') + '）是 ' + (b.value === ND_JOKER ? '任意' : b.value) + '，按已亮出的牌和排序，这张有 ' + b.n + ' 种可能。提示只建议，不会代猜。',
  };
}

export type NdLevel = 'easy' | 'medium';

export function aiGuess(s: NdState, level: NdLevel, rand: () => number = Math.random): { index: number; value: number } | null {
  const opp = s.turn === 0 ? 1 : 0;
  const hand = s.players[opp].hand;
  const options: { index: number; values: number[] }[] = [];
  hand.forEach((c, i) => { if (!c.revealed) options.push({ index: i, values: possibleValues(hand, i) }); });
  if (options.length === 0) return null;
  if (level === 'easy') {
    const o = options[Math.floor(rand() * options.length)];
    return { index: o.index, value: o.values[Math.floor(rand() * o.values.length)] };
  }
  options.sort((a, b) => a.values.length - b.values.length);
  const o = options[0];
  // 排除自己手里和已亮出的同色牌
  const seen = new Set<string>();
  for (const p of s.players) {
    for (const c of p.hand) if (c.revealed || p === s.players[s.turn]) seen.add(c.tile.color + c.tile.value);
    if (p.drawn && p === s.players[s.turn]) seen.add(p.drawn.tile.color + p.drawn.tile.value);
  }
  const color = hand[o.index].tile.color;
  const filtered = o.values.filter((v) => !seen.has(color + v));
  const pool = filtered.length ? filtered : o.values;
  return { index: o.index, value: pool[Math.floor(rand() * pool.length)] };
}

export function aiShouldContinue(s: NdState): boolean {
  const opp = s.turn === 0 ? 1 : 0;
  const hand = s.players[opp].hand;
  let min = Infinity;
  hand.forEach((c, i) => { if (!c.revealed) min = Math.min(min, possibleValues(hand, i).length); });
  return min <= 2;
}
