export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14; // 14 = A

export interface ZjhCard {
  suit: Suit;
  rank: Rank;
}

export type ZjhCategory =
  | 'leopard'        // 豹子
  | 'straight-flush' // 顺金
  | 'flush'          // 金花
  | 'straight'       // 顺子
  | 'pair'           // 对子
  | 'high';          // 单张

export interface ZjhHandEval {
  category: ZjhCategory;
  categoryRank: number; // 6 down to 1
  tiebreakers: number[];
  label: string;
  isSpecial235: boolean; // 不同花 2-3-5
}

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_TEXT: Record<Rank, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

export function createDeck(): ZjhCard[] {
  const deck: ZjhCard[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

export function shuffleDeck<T>(items: T[], rng: () => number = Math.random): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function evaluateZjhHand(cards: readonly ZjhCard[]): ZjhHandEval {
  if (cards.length !== 3) {
    throw new Error('炸金花手牌必须为 3 张');
  }
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const [r1, r2, r3] = sorted.map((c) => c.rank);
  const sameSuit = sorted[0].suit === sorted[1].suit && sorted[1].suit === sorted[2].suit;

  // 豹子
  if (r1 === r2 && r2 === r3) {
    return {
      category: 'leopard',
      categoryRank: 6,
      tiebreakers: [r1],
      label: `豹子 ${RANK_TEXT[r1]}`,
      isSpecial235: false,
    };
  }

  // 顺子判定：A-K-Q 最大 (14,13,12)，A-2-3 最小 (记作 3,2,1)
  const isNormalStraight = r1 - 1 === r2 && r2 - 1 === r3;
  const isA23 = r1 === 14 && r2 === 3 && r3 === 2;
  const isStraight = isNormalStraight || isA23;
  const straightTop = isA23 ? 3 : r1;

  if (sameSuit && isStraight) {
    return {
      category: 'straight-flush',
      categoryRank: 5,
      tiebreakers: [straightTop],
      label: isA23 ? '顺金 A-2-3' : `顺金 ${RANK_TEXT[r1]}${RANK_TEXT[r2]}${RANK_TEXT[r3]}`,
      isSpecial235: false,
    };
  }

  if (sameSuit) {
    return {
      category: 'flush',
      categoryRank: 4,
      tiebreakers: [r1, r2, r3],
      label: `金花 ${RANK_TEXT[r1]}大`,
      isSpecial235: false,
    };
  }

  if (isStraight) {
    return {
      category: 'straight',
      categoryRank: 3,
      tiebreakers: [straightTop],
      label: isA23 ? '顺子 A-2-3' : `顺子 ${RANK_TEXT[r1]}${RANK_TEXT[r2]}${RANK_TEXT[r3]}`,
      isSpecial235: false,
    };
  }

  // 对子
  if (r1 === r2 || r2 === r3) {
    const pairRank = r1 === r2 ? r1 : r2;
    const kicker = r1 === r2 ? r3 : r1;
    return {
      category: 'pair',
      categoryRank: 2,
      tiebreakers: [pairRank, kicker],
      label: `对子 ${RANK_TEXT[pairRank]}`,
      isSpecial235: false,
    };
  }

  // 特殊 2-3-5 不同花
  const isSpecial235 = !sameSuit && r1 === 5 && r2 === 3 && r3 === 2;
  return {
    category: 'high',
    categoryRank: 1,
    tiebreakers: [r1, r2, r3],
    label: isSpecial235 ? '特殊 235' : `单张 ${RANK_TEXT[r1]}大`,
    isSpecial235,
  };
}

/**
 * 比较两手炸金花牌力：>0 表示 a 胜，<0 表示 b 胜，0 表示完全平手。
 * 规则：2-3-5 不同花可克制豹子；两家都是豹子或其余牌型按正常顺序比较。
 */
export function compareZjhHands(a: readonly ZjhCard[], b: readonly ZjhCard[]): number {
  const ea = evaluateZjhHand(a);
  const eb = evaluateZjhHand(b);

  if (ea.isSpecial235 && eb.category === 'leopard') return 1;
  if (eb.isSpecial235 && ea.category === 'leopard') return -1;

  if (ea.categoryRank !== eb.categoryRank) {
    return ea.categoryRank - eb.categoryRank;
  }
  const len = Math.max(ea.tiebreakers.length, eb.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const diff = (ea.tiebreakers[i] ?? 0) - (eb.tiebreakers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export interface ZjhPlayer {
  id: number;
  name: string;
  isHuman: boolean;
  chips: number;
  cards: ZjhCard[];
  seen: boolean;
  folded: boolean;
  out: boolean; // 比牌失败或筹码耗尽离场
  contributed: number;
  lastAction: string;
}

export interface ZjhState {
  players: ZjhPlayer[];
  pot: number;
  ante: number;
  unitBet: number;
  turn: number;
  dealer: number;
  round: number;
  maxRounds: number;
  phase: 'playing' | 'settled';
  winnerIds: number[];
  log: string[];
  handNo: number;
}

export const ZJH_STORAGE_KEY = 'zhajinhua-match';
export const ZJH_BET_TIERS = [20, 40, 80, 160];
export const ZJH_START_CHIPS = 2000;

export function callCostFor(player: ZjhPlayer, unitBet: number): number {
  return player.seen ? unitBet * 2 : unitBet;
}

export function compareCostFor(player: ZjhPlayer, unitBet: number): number {
  return callCostFor(player, unitBet) * 2;
}

export function activePlayers(players: readonly ZjhPlayer[]): ZjhPlayer[] {
  return players.filter((p) => !p.folded && !p.out);
}

export function nextActiveIndex(players: readonly ZjhPlayer[], from: number): number {
  const n = players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (from + step) % n;
    if (!players[idx].folded && !players[idx].out) return idx;
  }
  return from;
}

export function startZjhHand(
  prevChips?: number[],
  dealer = 0,
  handNo = 1,
  rng: () => number = Math.random,
): ZjhState {
  const names = ['你', '阿强', '阿珍', '阿豪'];
  const ante = 20;
  const deck = shuffleDeck(createDeck(), rng);
  let pot = 0;

  const players: ZjhPlayer[] = names.map((name, i) => {
    const baseChips = prevChips && prevChips[i] !== undefined ? prevChips[i] : ZJH_START_CHIPS;
    // 电脑筹码不足时自动补充，玩家保留实际筹码以便显示免费补满按钮
    const chips = i === 0 ? baseChips : (baseChips < ante ? ZJH_START_CHIPS : baseChips);
    const out = chips < ante;
    const paid = out ? 0 : ante;
    pot += paid;
    return {
      id: i,
      name,
      isHuman: i === 0,
      chips: chips - paid,
      cards: out ? [] : deck.slice(i * 3, i * 3 + 3),
      seen: false,
      folded: false,
      out,
      contributed: paid,
      lastAction: out ? '筹码不足' : `下底注 ${ante}`,
    };
  });

  const firstTurn = nextActiveIndex(players, dealer);
  return {
    players,
    pot,
    ante,
    unitBet: ante,
    turn: firstTurn,
    dealer,
    round: 1,
    maxRounds: 12,
    phase: activePlayers(players).length <= 1 ? 'settled' : 'playing',
    winnerIds: activePlayers(players).length === 1 ? [activePlayers(players)[0].id] : [],
    log: [`第 ${handNo} 局开牌，每人底注 ${ante}，底池 ${pot}。`, '闷牌跟注 1 倍，看牌后跟注与加注均为 2 倍。'],
    handNo,
  };
}

export function settleShowdown(state: ZjhState, reason: string): ZjhState {
  const alive = activePlayers(state.players);
  if (alive.length === 0) return { ...state, phase: 'settled', winnerIds: [] };

  let winners: ZjhPlayer[] = [alive[0]];
  for (let i = 1; i < alive.length; i++) {
    const cmp = compareZjhHands(alive[i].cards, winners[0].cards);
    if (cmp > 0) winners = [alive[i]];
    else if (cmp === 0) winners.push(alive[i]);
  }

  const share = Math.floor(state.pot / winners.length);
  const rem = state.pot - share * winners.length;
  const winSet = new Set(winners.map((w) => w.id));
  const players = state.players.map((p) => {
    if (!winSet.has(p.id)) return p;
    const bonus = p.id === winners[0].id ? rem : 0;
    return { ...p, chips: p.chips + share + bonus, seen: true };
  });

  const winnerNames = winners.map((w) => `${w.name}（${evaluateZjhHand(w.cards).label}）`).join('、');
  return {
    ...state,
    players,
    phase: 'settled',
    winnerIds: winners.map((w) => w.id),
    log: [`${reason} ${winnerNames} 赢得底池 ${state.pot}！`, ...state.log].slice(0, 12),
  };
}

function advanceTurn(state: ZjhState, actorId: number): ZjhState {
  const alive = activePlayers(state.players);
  if (alive.length <= 1) {
    return settleShowdown(state, '其余对手已离场，');
  }
  const next = nextActiveIndex(state.players, actorId);
  const wrapped = next <= actorId;
  const nextRound = wrapped ? state.round + 1 : state.round;
  if (nextRound > state.maxRounds) {
    return settleShowdown({ ...state, round: state.maxRounds }, `达到第 ${state.maxRounds} 轮上限，全体摊牌：`);
  }
  return { ...state, turn: next, round: nextRound };
}

export function lookAtCards(state: ZjhState, playerId: number): ZjhState {
  if (state.phase !== 'playing') return state;
  const p = state.players[playerId];
  if (!p || p.seen || p.folded || p.out) return state;
  const players = state.players.map((pl) =>
    pl.id === playerId ? { ...pl, seen: true, lastAction: '已看牌' } : pl,
  );
  return {
    ...state,
    players,
    log: [`${p.name} 选择了看牌。`, ...state.log].slice(0, 12),
  };
}

export function foldPlayer(state: ZjhState, playerId: number): ZjhState {
  if (state.phase !== 'playing' || state.turn !== playerId) return state;
  const p = state.players[playerId];
  const players = state.players.map((pl) =>
    pl.id === playerId ? { ...pl, folded: true, lastAction: '弃牌' } : pl,
  );
  const next: ZjhState = {
    ...state,
    players,
    log: [`${p.name} 弃牌。`, ...state.log].slice(0, 12),
  };
  return advanceTurn(next, playerId);
}

export function callBet(state: ZjhState, playerId: number): ZjhState {
  if (state.phase !== 'playing' || state.turn !== playerId) return state;
  const p = state.players[playerId];
  const cost = callCostFor(p, state.unitBet);
  if (p.chips < cost) {
    return allInShowdown(state, playerId);
  }
  const players = state.players.map((pl) =>
    pl.id === playerId
      ? {
          ...pl,
          chips: pl.chips - cost,
          contributed: pl.contributed + cost,
          lastAction: `${pl.seen ? '跟注' : '闷跟'} ${cost}`,
        }
      : pl,
  );
  const next: ZjhState = {
    ...state,
    players,
    pot: state.pot + cost,
    log: [`${p.name} ${p.seen ? '跟注' : '闷牌跟注'} ${cost}。`, ...state.log].slice(0, 12),
  };
  return advanceTurn(next, playerId);
}

export function raiseBet(state: ZjhState, playerId: number, newUnitBet: number): ZjhState {
  if (state.phase !== 'playing' || state.turn !== playerId) return state;
  if (newUnitBet <= state.unitBet) return callBet(state, playerId);
  const p = state.players[playerId];
  const cost = p.seen ? newUnitBet * 2 : newUnitBet;
  if (p.chips < cost) return callBet(state, playerId);

  const players = state.players.map((pl) =>
    pl.id === playerId
      ? {
          ...pl,
          chips: pl.chips - cost,
          contributed: pl.contributed + cost,
          lastAction: `加注至 ${newUnitBet}（出 ${cost}）`,
        }
      : pl,
  );
  const next: ZjhState = {
    ...state,
    players,
    unitBet: newUnitBet,
    pot: state.pot + cost,
    log: [`${p.name} 加注，单注升至 ${newUnitBet}（投入 ${cost}）。`, ...state.log].slice(0, 12),
  };
  return advanceTurn(next, playerId);
}

export function compareWithTarget(state: ZjhState, actorId: number, targetId: number): ZjhState {
  if (state.phase !== 'playing' || state.turn !== actorId || actorId === targetId) return state;
  const actor = state.players[actorId];
  const target = state.players[targetId];
  if (!actor || !target || target.folded || target.out) return state;

  const cost = Math.min(actor.chips, compareCostFor(actor, state.unitBet));
  const cmp = compareZjhHands(actor.cards, target.cards);
  // 主动发起比牌者平手算负（炸金花常见规则）
  const actorWins = cmp > 0;
  const loserId = actorWins ? targetId : actorId;

  const players = state.players.map((pl) => {
    if (pl.id === actorId) {
      return {
        ...pl,
        chips: pl.chips - cost,
        contributed: pl.contributed + cost,
        out: loserId === actorId ? true : pl.out,
        lastAction: actorWins ? `比牌胜 ${target.name}` : `比牌负于 ${target.name}`,
      };
    }
    if (pl.id === targetId) {
      return {
        ...pl,
        out: loserId === targetId ? true : pl.out,
        lastAction: actorWins ? `比牌负于 ${actor.name}` : `比牌胜 ${actor.name}`,
      };
    }
    return pl;
  });

  const next: ZjhState = {
    ...state,
    players,
    pot: state.pot + cost,
    log: [
      `${actor.name} 花费 ${cost} 与 ${target.name} 比牌，${actorWins ? actor.name : target.name} 胜出！`,
      ...state.log,
    ].slice(0, 12),
  };
  return advanceTurn(next, actorId);
}

export function allInShowdown(state: ZjhState, playerId: number): ZjhState {
  if (state.phase !== 'playing' || state.turn !== playerId) return state;
  const p = state.players[playerId];
  const put = Math.max(0, p.chips);
  const players = state.players.map((pl) =>
    pl.id === playerId
      ? { ...pl, chips: 0, contributed: pl.contributed + put, lastAction: `孤注一掷 ${put}` }
      : pl,
  );
  return settleShowdown(
    { ...state, players, pot: state.pot + put },
    `${p.name} 筹码不足，发动孤注一掷（投入 ${put}），全体比牌：`,
  );
}

export function stepAiZjh(state: ZjhState, rng: () => number = Math.random): ZjhState {
  if (state.phase !== 'playing') return state;
  const p = state.players[state.turn];
  if (!p || p.isHuman || p.folded || p.out) return state;

  let cur = state;
  const ev = evaluateZjhHand(p.cards);

  // 未看牌时，前两轮有一定概率闷牌跟注
  if (!p.seen) {
    if (cur.round <= 2 && rng() < 0.45 && p.chips >= callCostFor(p, cur.unitBet)) {
      return callBet(cur, p.id);
    }
    cur = lookAtCards(cur, p.id);
  }

  const me = cur.players[p.id];
  const alive = activePlayers(cur.players).filter((o) => o.id !== p.id);
  const callCost = callCostFor(me, cur.unitBet);
  const nextTier = ZJH_BET_TIERS.find((t) => t > cur.unitBet);

  // 强牌：对子以上或大对子，倾向加注或跟注
  if (ev.categoryRank >= 3 || (ev.categoryRank === 2 && ev.tiebreakers[0] >= 10)) {
    if (nextTier && me.chips >= nextTier * 2 && rng() < 0.45) {
      return raiseBet(cur, me.id, nextTier);
    }
    if (cur.round >= 4 && alive.length > 0 && me.chips >= compareCostFor(me, cur.unitBet) && rng() < 0.35) {
      const target = alive[Math.floor(rng() * alive.length)];
      return compareWithTarget(cur, me.id, target.id);
    }
    return callBet(cur, me.id);
  }

  // 中等牌：小对子或高单张 (Q/K/A)
  if (ev.categoryRank === 2 || (ev.categoryRank === 1 && ev.tiebreakers[0] >= 12)) {
    if (cur.round >= 3 && alive.length > 0 && me.chips >= compareCostFor(me, cur.unitBet) && rng() < 0.45) {
      const target = alive[Math.floor(rng() * alive.length)];
      return compareWithTarget(cur, me.id, target.id);
    }
    if (callCost <= 80 && me.chips >= callCost) {
      return callBet(cur, me.id);
    }
    return rng() < 0.4 ? callBet(cur, me.id) : foldPlayer(cur, me.id);
  }

  // 弱牌：偶尔诈唬或早早弃牌
  if (cur.round === 1 && callCost <= 40 && rng() < 0.35) {
    return callBet(cur, me.id);
  }
  if (alive.length === 1 && rng() < 0.2 && me.chips >= compareCostFor(me, cur.unitBet)) {
    return compareWithTarget(cur, me.id, alive[0].id);
  }
  return foldPlayer(cur, me.id);
}
