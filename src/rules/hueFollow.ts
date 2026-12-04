/** 花色出牌：跟色或跟点，简化跳过 / 转向 / 加摸。人机或同机双人。文案不用商标名。 */

export type Hue = 'red' | 'amber' | 'teal' | 'violet';
export type Kind = 'num' | 'skip' | 'reverse' | 'draw' | 'wild';

export type HueCard = {
  id: number;
  hue: Hue | null;
  kind: Kind;
  n?: number;
};

export type HueFollowState = {
  hands: [HueCard[], HueCard[]];
  deck: HueCard[];
  discard: HueCard[];
  currentHue: Hue;
  turn: 0 | 1;
  winner: 0 | 1 | null;
  pendingWild: boolean;
  drewThisTurn: boolean;
  message: string;
};

export const HUES: Hue[] = ['red', 'amber', 'teal', 'violet'];
export const HUE_LABEL: Record<Hue, string> = {
  red: '朱红',
  amber: '杏黄',
  teal: '青碧',
  violet: '靛紫',
};
export const KIND_LABEL: Record<Kind, string> = {
  num: '点数',
  skip: '跳过',
  reverse: '转向',
  draw: '加摸',
  wild: '换色',
};

export function mulberry32(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cardLabel(c: HueCard): string {
  if (c.kind === 'wild') return '换色';
  const hue = c.hue ? HUE_LABEL[c.hue] : '';
  if (c.kind === 'num') return hue + (c.n ?? '');
  return hue + KIND_LABEL[c.kind];
}

export function buildDeck(): HueCard[] {
  const cards: HueCard[] = [];
  let id = 1;
  for (const hue of HUES) {
    for (let n = 1; n <= 9; n++) {
      for (let copy = 0; copy < 2; copy++) cards.push({ id: id++, hue, kind: 'num', n });
    }
    cards.push({ id: id++, hue, kind: 'skip' });
    cards.push({ id: id++, hue, kind: 'reverse' });
    cards.push({ id: id++, hue, kind: 'draw' });
  }
  for (let i = 0; i < 4; i++) cards.push({ id: id++, hue: null, kind: 'wild' });
  return cards;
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

function topCard(s: HueFollowState): HueCard {
  return s.discard[s.discard.length - 1];
}

export function isLegal(s: HueFollowState, card: HueCard): boolean {
  if (s.winner !== null || s.pendingWild) return false;
  if (card.kind === 'wild') return true;
  const top = topCard(s);
  if (card.hue && card.hue === s.currentHue) return true;
  if (card.kind === 'num' && top.kind === 'num' && card.n === top.n) return true;
  if (card.kind !== 'num' && card.kind === top.kind) return true;
  return false;
}

export function legalCards(s: HueFollowState, seat: 0 | 1): HueCard[] {
  if (s.turn !== seat || s.winner !== null || s.pendingWild) return [];
  return s.hands[seat].filter((c) => isLegal(s, c));
}

function recycle(s: HueFollowState): void {
  if (s.deck.length > 0) return;
  if (s.discard.length <= 1) return;
  const keep = s.discard.pop()!;
  s.deck = shuffle(s.discard, mulberry32(keep.id * 997 + s.deck.length + 13));
  s.discard = [keep];
}

function drawTo(s: HueFollowState, seat: 0 | 1, n: number): HueCard[] {
  const got: HueCard[] = [];
  for (let i = 0; i < n; i++) {
    recycle(s);
    const c = s.deck.pop();
    if (!c) break;
    s.hands[seat].push(c);
    got.push(c);
  }
  return got;
}

function other(seat: 0 | 1): 0 | 1 {
  return seat === 0 ? 1 : 0;
}

function passTurn(s: HueFollowState, skipNext = false): void {
  s.turn = skipNext ? s.turn : other(s.turn);
  s.drewThisTurn = false;
}

export function dealHue(seed = 1): HueFollowState {
  const rand = mulberry32(seed >>> 0);
  let deck = shuffle(buildDeck(), rand);
  const hands: [HueCard[], HueCard[]] = [[], []];
  for (let i = 0; i < 7; i++) {
    const a = deck.pop();
    const b = deck.pop();
    if (a) hands[0].push(a);
    if (b) hands[1].push(b);
  }
  let start: HueCard | undefined;
  const parked: HueCard[] = [];
  while (deck.length) {
    const c = deck.pop()!;
    if (c.kind === 'num' && c.hue) {
      start = c;
      break;
    }
    parked.push(c);
  }
  if (!start) {
    start = { id: 0, hue: 'red', kind: 'num', n: 1 };
  }
  deck = parked.concat(deck);
  return {
    hands,
    deck,
    discard: [start],
    currentHue: start.hue ?? 'red',
    turn: 0,
    winner: null,
    pendingWild: false,
    drewThisTurn: false,
    message: '跟朱红、杏黄、青碧或靛紫，或跟点数 / 同类特殊牌。无法出牌就摸一张。',
  };
}

function clone(s: HueFollowState): HueFollowState {
  return {
    ...s,
    hands: [s.hands[0].slice(), s.hands[1].slice()],
    deck: s.deck.slice(),
    discard: s.discard.slice(),
  };
}

export function playCard(s: HueFollowState, cardId: number): HueFollowState {
  const next = clone(s);
  if (next.winner !== null || next.pendingWild) return next;
  const hand = next.hands[next.turn];
  const idx = hand.findIndex((c) => c.id === cardId);
  if (idx < 0) return next;
  const card = hand[idx];
  if (!isLegal(next, card)) {
    next.message = '这张牌跟不上当前花色或点数。';
    return next;
  }
  hand.splice(idx, 1);
  next.discard.push(card);
  if (card.kind !== 'wild' && card.hue) next.currentHue = card.hue;
  next.drewThisTurn = false;
  if (hand.length === 0) {
    next.winner = next.turn;
    next.message = next.turn === 0 ? '玩家一出完了。' : '玩家二出完了。';
    return next;
  }
  if (card.kind === 'wild') {
    next.pendingWild = true;
    next.message = '请选择下一手要跟的花色。';
    return next;
  }
  const skip = card.kind === 'skip' || card.kind === 'reverse';
  if (card.kind === 'draw') {
    const victim = other(next.turn);
    drawTo(next, victim, 2);
    next.message = '对手加摸两张，并跳过其回合。两人局里转向也视为跳过。';
    passTurn(next, true);
    return next;
  }
  if (skip) {
    next.message = card.kind === 'reverse' ? '两人局里转向视为跳过对手。' : '对手被跳过，你继续出。';
    passTurn(next, true);
    return next;
  }
  next.message = '已出' + cardLabel(card) + '。';
  passTurn(next, false);
  return next;
}

export function chooseHue(s: HueFollowState, hue: Hue): HueFollowState {
  const next = clone(s);
  if (!next.pendingWild || next.winner !== null) return next;
  next.currentHue = hue;
  next.pendingWild = false;
  next.message = '花色换成' + HUE_LABEL[hue] + '。';
  passTurn(next, false);
  return next;
}

export function drawCard(s: HueFollowState): HueFollowState {
  const next = clone(s);
  if (next.winner !== null || next.pendingWild || next.drewThisTurn) return next;
  if (legalCards(next, next.turn).length > 0) {
    next.message = '还有能出的牌，不必摸牌。';
    return next;
  }
  const got = drawTo(next, next.turn, 1);
  next.drewThisTurn = true;
  if (!got.length) {
    next.message = '牌堆空了，无法再摸。';
    return next;
  }
  if (isLegal(next, got[0])) {
    next.message = '摸到' + cardLabel(got[0]) + '，可以打出或结束本手。';
  } else {
    next.message = '摸到' + cardLabel(got[0]) + '，仍跟不上，回合结束。';
    passTurn(next, false);
  }
  return next;
}

export function endTurnAfterDraw(s: HueFollowState): HueFollowState {
  const next = clone(s);
  if (!next.drewThisTurn || next.pendingWild || next.winner !== null) return next;
  next.message = '选择不打刚摸的牌，回合结束。';
  passTurn(next, false);
  return next;
}

function countHues(hand: HueCard[]): Record<Hue, number> {
  const c: Record<Hue, number> = { red: 0, amber: 0, teal: 0, violet: 0 };
  for (const card of hand) if (card.hue) c[card.hue]++;
  return c;
}

export function hintHue(s: HueFollowState, seat: 0 | 1): { card: HueCard | null; hue?: Hue; reason: string } {
  if (s.pendingWild && s.turn === seat) {
    const counts = countHues(s.hands[seat]);
    const hue = HUES.slice().sort((a, b) => counts[b] - counts[a] || HUES.indexOf(a) - HUES.indexOf(b))[0];
    return { card: null, hue, reason: '换色后可指定手牌较多的花色；这只是入门建议，不会代选。' };
  }
  const legal = legalCards(s, seat);
  if (!legal.length) return { card: null, reason: '当前没有能出的牌，可以摸一张；提示不会代出。' };
  const special = legal.find((c) => c.kind === 'draw' || c.kind === 'skip' || c.kind === 'reverse');
  const num = legal.find((c) => c.kind === 'num');
  const card = special ?? num ?? legal[0];
  return { card, reason: '可考虑出' + cardLabel(card) + '；提示只给入门建议，不会代出。' };
}

export function aiPlay(s: HueFollowState): HueFollowState {
  let next = clone(s);
  if (next.winner !== null || next.turn !== 1) return next;
  if (next.pendingWild) {
    const hint = hintHue(next, 1);
    return chooseHue(next, hint.hue ?? 'red');
  }
  const hint = hintHue(next, 1);
  if (hint.card) {
    next = playCard(next, hint.card.id);
    if (next.pendingWild) {
      const h2 = hintHue(next, 1);
      next = chooseHue(next, h2.hue ?? 'red');
    }
    return next;
  }
  next = drawCard(next);
  if (next.turn === 1 && next.drewThisTurn) {
    const after = hintHue(next, 1);
    if (after.card) {
      next = playCard(next, after.card.id);
      if (next.pendingWild) next = chooseHue(next, hintHue(next, 1).hue ?? 'red');
    } else {
      next = endTurnAfterDraw(next);
    }
  }
  return next;
}
