/** 密信推理：情书思路的简化。数字牌带效果，先获得若干密信标记者胜。 */

export type SlMode = 'ai' | 'pass';
export type SlPhase = 'handoff' | 'turn' | 'chooseTarget' | 'guess' | 'over';

export type SlCard = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const SL_CARDS: Record<SlCard, { name: string; copies: number; desc: string }> = {
  1: { name: '侍卫', copies: 5, desc: '猜一名其他玩家手牌的点数（不能猜侍卫）。猜中则对方出局本轮。' },
  2: { name: '牧师', copies: 2, desc: '查看一名其他玩家的手牌。' },
  3: { name: '男爵', copies: 2, desc: '与一名其他玩家比手牌点数，小者出局本轮。' },
  4: { name: '侍女', copies: 2, desc: '直到你的下回合开始，你不受其他牌效果影响。' },
  5: { name: '王子', copies: 2, desc: '选择一名玩家（可含自己）弃掉手牌并重摸一张（若有牌可摸）。' },
  6: { name: '国王', copies: 1, desc: '与一名其他玩家交换手牌。' },
  7: { name: '伯爵', copies: 1, desc: '若你同时有国王或王子，则必须打出伯爵。无其他效果。' },
  8: { name: '公主', copies: 1, desc: '打出或弃掉公主则你出局本轮。' },
};

export type SlPlayer = {
  name: string;
  hand: SlCard[];
  alive: boolean;
  protected: boolean;
  tokens: number;
  ai: boolean;
};

export type SlState = {
  mode: SlMode;
  players: SlPlayer[];
  deck: SlCard[];
  discard: { card: SlCard; by: number }[];
  turn: number;
  phase: SlPhase;
  drawn: SlCard | null;
  pendingCard: SlCard | null;
  message: string;
  log: string[];
  seed: number;
  round: number;
  winner: number | null;
  tokensToWin: number;
  lastPeek: { viewer: number; target: number; card: SlCard } | null;
};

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
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return { arr: a, seed: s };
}

function buildDeck(): SlCard[] {
  const d: SlCard[] = [];
  (Object.keys(SL_CARDS) as unknown as SlCard[]).forEach((k) => {
    const id = Number(k) as SlCard;
    for (let i = 0; i < SL_CARDS[id].copies; i++) d.push(id);
  });
  return d;
}

export function createSecretLetter(mode: SlMode, humanCount: number, seed: number): SlState {
  const total = mode === 'ai' ? Math.max(2, Math.min(4, humanCount + 1)) : Math.max(2, Math.min(4, humanCount));
  const tokensToWin = total === 2 ? 7 : total === 3 ? 5 : 4;
  return startRound({
    mode,
    players: Array.from({ length: total }, (_, i) => ({
      name: mode === 'ai' && i === total - 1 ? '电脑' : (i + 1) + '号',
      hand: [],
      alive: true,
      protected: false,
      tokens: 0,
      ai: mode === 'ai' && i === total - 1,
    })),
    deck: [],
    discard: [],
    turn: 0,
    phase: 'handoff',
    drawn: null,
    pendingCard: null,
    message: '',
    log: ['先获得 ' + tokensToWin + ' 枚密信标记者胜。公主被打出或弃掉即出局。'],
    seed,
    round: 0,
    winner: null,
    tokensToWin,
    lastPeek: null,
  }, seed);
}

function startRound(base: SlState, seed: number): SlState {
  let s = seed;
  const sh = shuffle(buildDeck(), s);
  s = sh.seed;
  let deck = sh.arr;
  // 藏一张
  deck = deck.slice(1);
  const players = base.players.map((p) => ({ ...p, hand: [] as SlCard[], alive: true, protected: false }));
  for (let i = 0; i < players.length; i++) {
    players[i].hand = [deck[0]];
    deck = deck.slice(1);
  }
  const turn = base.round === 0 ? 0 : (base.turn + 1) % players.length;
  const modePass = base.mode === 'pass';
  return {
    ...base,
    players,
    deck,
    discard: [],
    turn,
    round: base.round + 1,
    phase: modePass ? 'handoff' : 'turn',
    drawn: null,
    pendingCard: null,
    lastPeek: null,
    seed: s,
    message: modePass
      ? '第 ' + (base.round + 1) + ' 轮。请把手机交给 ' + players[turn].name + '。'
      : '第 ' + (base.round + 1) + ' 轮，轮到 ' + players[turn].name + '。点「摸牌」开始。',
    log: [...base.log, '—— 第 ' + (base.round + 1) + ' 轮开始 ——'],
  };
}

export function beginTurn(s: SlState): SlState {
  if (s.phase === 'handoff') {
    return { ...s, phase: 'turn', message: s.players[s.turn].name + ' 请摸一张牌，再选择打出哪一张。' };
  }
  return s;
}

export function drawForTurn(s: SlState): SlState {
  if (s.phase !== 'turn' || s.drawn !== null || s.winner !== null) return s;
  const players = s.players.map((p) => ({ ...p, protected: p.protected && false })); // clear own protection at start via separate
  // 清除当前玩家的保护
  players[s.turn] = { ...players[s.turn], protected: false };
  if (s.deck.length === 0) return finishRoundByCompare({ ...s, players });
  const drawn = s.deck[0];
  const deck = s.deck.slice(1);
  return {
    ...s,
    players,
    deck,
    drawn,
    phase: 'turn',
    message: '摸到了「' + SL_CARDS[drawn].name + '」。选择打出摸到的牌或原手牌。',
  };
}

function handOptions(s: SlState): SlCard[] {
  const base = s.players[s.turn].hand[0];
  const cards = s.drawn === null ? [base] : [base, s.drawn];
  // 伯爵限制
  if (cards.includes(7) && (cards.includes(5) || cards.includes(6))) {
    return [7];
  }
  return cards;
}

export function playableCards(s: SlState): SlCard[] {
  if (s.drawn === null) return [];
  return handOptions(s);
}

function otherTargets(s: SlState, includeSelf: boolean): number[] {
  return s.players
    .map((p, i) => ({ p, i }))
    .filter(({ p, i }) => p.alive && (includeSelf || i !== s.turn) && (includeSelf || !p.protected))
    .map(({ i }) => i);
}

export function playCard(s: SlState, card: SlCard): SlState {
  if (s.phase !== 'turn' || s.drawn === null || s.winner !== null) return s;
  const opts = playableCards(s);
  if (!opts.includes(card)) return { ...s, message: '这张牌当前不能打出。' };
  const kept = s.players[s.turn].hand[0] === card ? s.drawn : s.players[s.turn].hand[0];
  let players = s.players.map((p, i) => (i === s.turn ? { ...p, hand: [kept!] } : p));
  const discard = [...s.discard, { card, by: s.turn }];
  let next: SlState = {
    ...s,
    players,
    drawn: null,
    discard,
    pendingCard: card,
    lastPeek: null,
  };

  if (card === 4) {
    players = players.map((p, i) => (i === s.turn ? { ...p, protected: true } : p));
    return endPlayerTurn({ ...next, players, message: players[s.turn].name + ' 打出侍女，获得保护。', log: [...s.log, players[s.turn].name + '：侍女'] });
  }
  if (card === 7) {
    return endPlayerTurn({ ...next, message: players[s.turn].name + ' 打出伯爵。', log: [...s.log, players[s.turn].name + '：伯爵'] });
  }
  if (card === 8) {
    players = players.map((p, i) => (i === s.turn ? { ...p, alive: false, hand: [] } : p));
    return afterKnockout({ ...next, players, message: players[s.turn].name + ' 打出公主，出局！', log: [...s.log, players[s.turn].name + ' 打出公主出局'] });
  }
  if (card === 1) {
    const ts = otherTargets(next, false);
    if (ts.length === 0) return endPlayerTurn({ ...next, message: '没有可猜的目标。', log: [...s.log, players[s.turn].name + '：侍卫（无目标）'] });
    return { ...next, phase: 'guess', message: '猜一名玩家的手牌点数（不能猜侍卫）。' };
  }
  if (card === 2 || card === 3 || card === 6) {
    const ts = otherTargets(next, false);
    if (ts.length === 0) return endPlayerTurn({ ...next, message: '没有可选目标。', log: [...s.log, players[s.turn].name + '：' + SL_CARDS[card].name + '（无目标）'] });
    return { ...next, phase: 'chooseTarget', message: '选择目标玩家。' };
  }
  if (card === 5) {
    const ts = otherTargets(next, true);
    return { ...next, phase: 'chooseTarget', message: '选择一名玩家弃牌重摸（可选自己）。' };
  }
  return next;
}

export function chooseGuess(s: SlState, target: number, value: SlCard): SlState {
  if (s.phase !== 'guess' || value === 1) return { ...s, message: '不能猜侍卫。' };
  const t = s.players[target];
  if (!t?.alive || t.protected || target === s.turn) return s;
  let players = s.players.slice();
  let msg: string;
  if (t.hand[0] === value) {
    players = players.map((p, i) => (i === target ? { ...p, alive: false, hand: [] } : p));
    msg = '猜中了！' + t.name + ' 出局。';
    return afterKnockout({
      ...s, players, phase: 'turn', pendingCard: null,
      message: msg, log: [...s.log, s.players[s.turn].name + ' 侍卫猜中 ' + t.name],
    });
  }
  msg = '没猜中。';
  return endPlayerTurn({ ...s, message: msg, pendingCard: null, log: [...s.log, s.players[s.turn].name + ' 侍卫未中'] });
}

export function chooseTarget(s: SlState, target: number): SlState {
  if (s.phase !== 'chooseTarget' || s.pendingCard === null) return s;
  const card = s.pendingCard;
  const t = s.players[target];
  if (!t?.alive) return s;
  if (card !== 5 && (target === s.turn || t.protected)) return { ...s, message: '目标无效。' };

  let players = s.players.map((p) => ({ ...p, hand: p.hand.slice() }));
  let deck = s.deck.slice();
  let discard = s.discard.slice();
  let lastPeek = s.lastPeek;
  let log = s.log.slice();

  if (card === 2) {
    lastPeek = { viewer: s.turn, target, card: t.hand[0] };
    log.push(players[s.turn].name + ' 查看了 ' + t.name + ' 的手牌');
    return endPlayerTurn({ ...s, players, lastPeek, pendingCard: null, message: '你看到了 ' + t.name + ' 的「' + SL_CARDS[t.hand[0]].name + '」。', log });
  }
  if (card === 3) {
    const a = players[s.turn].hand[0];
    const b = t.hand[0];
    if (a === b) {
      return endPlayerTurn({ ...s, pendingCard: null, message: '比拼相同，无人出局。', log: [...log, '男爵比拼平手'] });
    }
    const loser = a < b ? s.turn : target;
    players[loser] = { ...players[loser], alive: false, hand: [] };
    return afterKnockout({
      ...s, players, pendingCard: null,
      message: players[loser].name + ' 比拼失败出局。',
      log: [...log, '男爵：' + players[loser].name + ' 出局'],
    });
  }
  if (card === 5) {
    const dropped = players[target].hand[0];
    discard.push({ card: dropped, by: target });
    if (dropped === 8) {
      players[target] = { ...players[target], alive: false, hand: [] };
      return afterKnockout({
        ...s, players, deck, discard, pendingCard: null,
        message: players[target].name + ' 弃掉公主，出局！',
        log: [...log, players[target].name + ' 弃公主出局'],
      });
    }
    if (deck.length > 0) {
      players[target] = { ...players[target], hand: [deck[0]] };
      deck = deck.slice(1);
    } else {
      players[target] = { ...players[target], hand: [] };
    }
    return endPlayerTurn({
      ...s, players, deck, discard, pendingCard: null,
      message: players[target].name + ' 弃掉「' + SL_CARDS[dropped].name + '」并重摸。',
      log: [...log, players[target].name + ' 被王子弃牌'],
    });
  }
  if (card === 6) {
    const tmp = players[s.turn].hand[0];
    players[s.turn] = { ...players[s.turn], hand: [t.hand[0]] };
    players[target] = { ...players[target], hand: [tmp] };
    return endPlayerTurn({
      ...s, players, pendingCard: null,
      message: '与 ' + t.name + ' 交换了手牌。',
      log: [...log, players[s.turn].name + ' 与 ' + t.name + ' 换牌'],
    });
  }
  return s;
}

function alivePlayers(s: SlState): SlPlayer[] {
  return s.players.filter((p) => p.alive);
}

function afterKnockout(s: SlState): SlState {
  const alive = alivePlayers(s);
  if (alive.length === 1) {
    return awardRound(s, s.players.findIndex((p) => p.alive));
  }
  return endPlayerTurn(s);
}

function endPlayerTurn(s: SlState): SlState {
  if (s.deck.length === 0) return finishRoundByCompare(s);
  const n = s.players.length;
  let t = s.turn;
  for (let k = 1; k <= n; k++) {
    const i = (s.turn + k) % n;
    if (s.players[i].alive) { t = i; break; }
  }
  const modePass = s.mode === 'pass';
  return {
    ...s,
    turn: t,
    phase: modePass ? 'handoff' : 'turn',
    drawn: null,
    pendingCard: null,
    message: modePass
      ? '请把手机交给 ' + s.players[t].name + '。'
      : '轮到 ' + s.players[t].name + '。',
  };
}

function finishRoundByCompare(s: SlState): SlState {
  const alive = s.players.map((p, i) => ({ p, i })).filter(({ p }) => p.alive);
  alive.sort((a, b) => (b.p.hand[0] ?? 0) - (a.p.hand[0] ?? 0));
  const best = alive[0]?.i ?? s.turn;
  return awardRound({ ...s, message: '牌堆耗尽，手牌点数最高者获得密信。' }, best);
}

function awardRound(s: SlState, index: number): SlState {
  const players = s.players.map((p, i) => (i === index ? { ...p, tokens: p.tokens + 1 } : p));
  if (players[index].tokens >= s.tokensToWin) {
    return {
      ...s, players, phase: 'over', winner: index,
      message: players[index].name + ' 集齐 ' + s.tokensToWin + ' 枚密信，获胜！',
      log: [...s.log, players[index].name + ' 获得本轮密信并最终获胜'],
    };
  }
  return startRound({
    ...s, players, winner: null,
    log: [...s.log, players[index].name + ' 获得本轮密信（' + players[index].tokens + '/' + s.tokensToWin + '）'],
  }, s.seed + 17);
}

export function validTargets(s: SlState): number[] {
  if (s.pendingCard === 5) return otherTargets(s, true);
  return otherTargets(s, false);
}

export function aiPickCard(s: SlState): SlCard {
  const opts = playableCards(s);
  // 优先打低分，留高分
  return opts.slice().sort((a, b) => a - b)[0];
}

export function aiPickTarget(s: SlState): number {
  const ts = validTargets(s);
  return ts[0] ?? s.turn;
}
