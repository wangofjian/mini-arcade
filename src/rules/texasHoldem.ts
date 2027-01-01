export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14; // 14 = A

export interface PokerCard {
  suit: Suit;
  rank: Rank;
}

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_LABEL: Record<Rank, string> = {
  2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K', 14: 'A',
};

export interface PokerHandEval {
  rank: number;        // 9 皇家同花顺 .. 0 高牌
  tiebreakers: number[];
  label: string;
  bestFive: PokerCard[];
}

export function createPokerDeck(): PokerCard[] {
  const deck: PokerCard[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

export function shufflePokerDeck(deck: PokerCard[], rng: () => number = Math.random): PokerCard[] {
  const a = deck.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function evaluateFiveCards(cards: readonly PokerCard[]): PokerHandEval {
  if (cards.length !== 5) throw new Error('必须提供 5 张牌');
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);
  const isFlush = sorted.every((c) => c.suit === sorted[0].suit);

  const uniqueRanks = Array.from(new Set(ranks));
  let isStraight = false;
  let straightHigh = 0;
  if (uniqueRanks.length === 5) {
    if (uniqueRanks[0] - uniqueRanks[4] === 4) {
      isStraight = true;
      straightHigh = uniqueRanks[0];
    } else if (
      uniqueRanks[0] === 14 &&
      uniqueRanks[1] === 5 &&
      uniqueRanks[2] === 4 &&
      uniqueRanks[3] === 3 &&
      uniqueRanks[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      return { rank: 9, tiebreakers: [14], label: '皇家同花顺', bestFive: sorted };
    }
    return { rank: 8, tiebreakers: [straightHigh], label: '同花顺', bestFive: sorted };
  }
  if (groups[0][1] === 4) {
    return { rank: 7, tiebreakers: [groups[0][0], groups[1][0]], label: '四条', bestFive: sorted };
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return { rank: 6, tiebreakers: [groups[0][0], groups[1][0]], label: '葫芦', bestFive: sorted };
  }
  if (isFlush) {
    return { rank: 5, tiebreakers: ranks, label: '同花', bestFive: sorted };
  }
  if (isStraight) {
    return { rank: 4, tiebreakers: [straightHigh], label: '顺子', bestFive: sorted };
  }
  if (groups[0][1] === 3) {
    return {
      rank: 3,
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
      label: '三条',
      bestFive: sorted,
    };
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return {
      rank: 2,
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0]],
      label: '两对',
      bestFive: sorted,
    };
  }
  if (groups[0][1] === 2) {
    return {
      rank: 1,
      tiebreakers: [groups[0][0], groups[1][0], groups[2][0], groups[3][0]],
      label: '一对',
      bestFive: sorted,
    };
  }
  return { rank: 0, tiebreakers: ranks, label: '高牌', bestFive: sorted };
}

export function compareHandEvals(a: PokerHandEval, b: PokerHandEval): number {
  if (a.rank !== b.rank) return a.rank - b.rank;
  const len = Math.max(a.tiebreakers.length, b.tiebreakers.length);
  for (let i = 0; i < len; i++) {
    const diff = (a.tiebreakers[i] ?? 0) - (b.tiebreakers[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** 从 5~7 张牌中选出最佳 5 张牌型 */
export function evaluateBestHand(cards: readonly PokerCard[]): PokerHandEval {
  if (cards.length < 5) throw new Error('至少需要 5 张牌才能评估最佳牌型');
  if (cards.length === 5) return evaluateFiveCards(cards);
  let best: PokerHandEval | null = null;
  const n = cards.length;
  for (let i = 0; i < n - 4; i++) {
    for (let j = i + 1; j < n - 3; j++) {
      for (let k = j + 1; k < n - 2; k++) {
        for (let l = k + 1; l < n - 1; l++) {
          for (let m = l + 1; m < n; m++) {
            const ev = evaluateFiveCards([cards[i], cards[j], cards[k], cards[l], cards[m]]);
            if (!best || compareHandEvals(ev, best) > 0) best = ev;
          }
        }
      }
    }
  }
  return best!;
}

export type HoldemStreet = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export interface HoldemPlayer {
  id: number;
  name: string;
  isHuman: boolean;
  chips: number;
  hole: PokerCard[];
  bet: number;       // 本轮已下注
  totalBet: number;  // 本手总投入（用于边池结算）
  folded: boolean;
  allIn: boolean;
  acted: boolean;
  lastAction: string;
}

export interface HoldemState {
  players: HoldemPlayer[];
  deck: PokerCard[];
  community: PokerCard[];
  street: HoldemStreet;
  dealer: number;
  turn: number;
  currentBet: number;
  minRaise: number;
  smallBlind: number;
  bigBlind: number;
  pot: number;
  handNo: number;
  winnerIds: number[];
  log: string[];
}

export const HOLDEM_STORAGE_KEY = 'texas-holdem-match';
export const HOLDEM_START_CHIPS = 2000;

function postBlind(p: HoldemPlayer, amount: number, label: string): { player: HoldemPlayer; paid: number } {
  const paid = Math.min(p.chips, amount);
  return {
    paid,
    player: {
      ...p,
      chips: p.chips - paid,
      bet: p.bet + paid,
      totalBet: p.totalBet + paid,
      allIn: p.chips - paid === 0,
      lastAction: `${label} ${paid}`,
    },
  };
}

function nextToAct(players: readonly HoldemPlayer[], from: number): number {
  const n = players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (from + step) % n;
    const p = players[idx];
    if (!p.folded && !p.allIn && !p.acted) return idx;
  }
  return -1;
}

export function startHoldemHand(
  prevChips?: number[],
  dealer = 0,
  handNo = 1,
  rng: () => number = Math.random,
): HoldemState {
  const names = ['你', '林风', '苏晴', '周磊'];
  const smallBlind = 10;
  const bigBlind = 20;
  const deck = shufflePokerDeck(createPokerDeck(), rng);
  let cursor = 0;

  const players: HoldemPlayer[] = names.map((name, i) => {
    const raw = prevChips && prevChips[i] !== undefined ? prevChips[i] : HOLDEM_START_CHIPS;
    const chips = i === 0 ? raw : (raw < bigBlind ? HOLDEM_START_CHIPS : raw);
    const hole = [deck[cursor++], deck[cursor++]];
    return {
      id: i,
      name,
      isHuman: i === 0,
      chips,
      hole,
      bet: 0,
      totalBet: 0,
      folded: chips <= 0,
      allIn: false,
      acted: chips <= 0,
      lastAction: chips <= 0 ? '筹码耗尽' : '等待',
    };
  });

  const sbIdx = (dealer + 1) % 4;
  const bbIdx = (dealer + 2) % 4;
  const sb = postBlind(players[sbIdx], smallBlind, '小盲');
  players[sbIdx] = sb.player;
  const bb = postBlind(players[bbIdx], bigBlind, '大盲');
  players[bbIdx] = bb.player;

  const pot = sb.paid + bb.paid;
  const firstTurn = nextToAct(players, bbIdx);

  return {
    players,
    deck: deck.slice(cursor),
    community: [],
    street: firstTurn === -1 ? 'showdown' : 'preflop',
    dealer,
    turn: firstTurn,
    currentBet: bigBlind,
    minRaise: bigBlind,
    smallBlind,
    bigBlind,
    pot,
    handNo,
    winnerIds: [],
    log: [`第 ${handNo} 手发牌，庄家 ${names[dealer]}，盲注 ${smallBlind}/${bigBlind}。`, '翻牌前下注开始。'],
  };
}

/** 按边池规则结算底池（支持全押边池与平分底池） */
export function settleHoldemPot(state: HoldemState): HoldemState {
  // 补齐 5 张公共牌（若因全押提前摊牌）
  let deck = state.deck.slice();
  const community = state.community.slice();
  const active = state.players.filter((p) => !p.folded);

  if (active.length === 1) {
    const sole = active[0];
    const players = state.players.map((p) =>
      p.id === sole.id ? { ...p, chips: p.chips + state.pot } : p,
    );
    return {
      ...state,
      players,
      street: 'showdown',
      turn: -1,
      winnerIds: [sole.id],
      log: [`其余对手弃牌，${sole.name} 直接收下底池 ${state.pot}！`, ...state.log].slice(0, 14),
    };
  }

  while (community.length < 5 && deck.length > 0) {
    community.push(deck.shift()!);
  }

  const evals = new Map<number, PokerHandEval>();
  for (const p of active) {
    evals.set(p.id, evaluateBestHand([...p.hole, ...community]));
  }

  // 构建边池层级
  const levels = Array.from(new Set(state.players.map((p) => p.totalBet).filter((b) => b > 0))).sort((a, b) => a - b);
  const payouts = new Map<number, number>();
  let prevLevel = 0;

  for (const level of levels) {
    const slice = level - prevLevel;
    let sidePot = 0;
    for (const p of state.players) {
      if (p.totalBet > prevLevel) {
        sidePot += Math.min(slice, p.totalBet - prevLevel);
      }
    }
    const eligible = active.filter((p) => p.totalBet >= level);
    if (eligible.length > 0 && sidePot > 0) {
      let winners = [eligible[0]];
      for (let i = 1; i < eligible.length; i++) {
        const cmp = compareHandEvals(evals.get(eligible[i].id)!, evals.get(winners[0].id)!);
        if (cmp > 0) winners = [eligible[i]];
        else if (cmp === 0) winners.push(eligible[i]);
      }
      const share = Math.floor(sidePot / winners.length);
      const rem = sidePot - share * winners.length;
      winners.forEach((w, idx) => {
        payouts.set(w.id, (payouts.get(w.id) ?? 0) + share + (idx === 0 ? rem : 0));
      });
    }
    prevLevel = level;
  }

  const players = state.players.map((p) => ({
    ...p,
    chips: p.chips + (payouts.get(p.id) ?? 0),
  }));
  const winnerIds = Array.from(payouts.entries())
    .filter(([, amt]) => amt > 0)
    .map(([id]) => id);

  const summary = winnerIds
    .map((id) => `${players[id].name}（${evals.get(id)?.label ?? ''}，+${payouts.get(id)}）`)
    .join('、');

  return {
    ...state,
    players,
    deck,
    community,
    street: 'showdown',
    turn: -1,
    winnerIds,
    log: [`摊牌结算：${summary}。`, ...state.log].slice(0, 14),
  };
}

function advanceHoldemStreet(state: HoldemState): HoldemState {
  const active = state.players.filter((p) => !p.folded);
  if (active.length <= 1) return settleHoldemPot(state);

  const canActCount = active.filter((p) => !p.allIn).length;
  if (state.street === 'river' || canActCount <= 1) {
    return settleHoldemPot(state);
  }

  const deck = state.deck.slice();
  const community = state.community.slice();
  let nextStreet: HoldemStreet = 'flop';
  let streetTitle = '翻牌';

  if (state.street === 'preflop') {
    community.push(deck.shift()!, deck.shift()!, deck.shift()!);
    nextStreet = 'flop';
    streetTitle = '翻牌圈（Flop）';
  } else if (state.street === 'flop') {
    community.push(deck.shift()!);
    nextStreet = 'turn';
    streetTitle = '转牌圈（Turn）';
  } else if (state.street === 'turn') {
    community.push(deck.shift()!);
    nextStreet = 'river';
    streetTitle = '河牌圈（River）';
  }

  const players = state.players.map((p) => ({
    ...p,
    bet: 0,
    acted: p.folded || p.allIn,
    lastAction: p.folded ? '弃牌' : p.allIn ? '全押' : '等待',
  }));
  const firstTurn = nextToAct(players, state.dealer);
  if (firstTurn === -1) return settleHoldemPot({ ...state, players, deck, community });

  return {
    ...state,
    players,
    deck,
    community,
    street: nextStreet,
    turn: firstTurn,
    currentBet: 0,
    minRaise: state.bigBlind,
    log: [`进入${streetTitle}。`, ...state.log].slice(0, 14),
  };
}

export type HoldemActionType = 'fold' | 'check' | 'call' | 'raise' | 'allin';

export function applyHoldemAction(
  state: HoldemState,
  playerId: number,
  action: HoldemActionType,
  raiseTo?: number,
): HoldemState {
  if (state.street === 'showdown' || state.turn !== playerId) return state;
  const p = state.players[playerId];
  if (!p || p.folded || p.allIn) return state;

  const toCall = Math.max(0, state.currentBet - p.bet);
  let pot = state.pot;
  let currentBet = state.currentBet;
  let minRaise = state.minRaise;
  let reopened = false;
  let actionText = '';

  let updatedPlayer: HoldemPlayer = { ...p, acted: true };

  if (action === 'fold') {
    updatedPlayer = { ...updatedPlayer, folded: true, lastAction: '弃牌' };
    actionText = `${p.name} 弃牌。`;
  } else if (action === 'check' && toCall === 0) {
    updatedPlayer = { ...updatedPlayer, lastAction: '过牌' };
    actionText = `${p.name} 过牌。`;
  } else if (action === 'call' || (action === 'check' && toCall > 0)) {
    const paid = Math.min(p.chips, toCall);
    pot += paid;
    updatedPlayer = {
      ...updatedPlayer,
      chips: p.chips - paid,
      bet: p.bet + paid,
      totalBet: p.totalBet + paid,
      allIn: p.chips - paid === 0,
      lastAction: p.chips - paid === 0 ? `全押 ${paid}` : paid === 0 ? '过牌' : `跟注 ${paid}`,
    };
    actionText = `${p.name} ${updatedPlayer.lastAction}。`;
  } else if (action === 'raise' || action === 'allin') {
    const target = action === 'allin'
      ? p.bet + p.chips
      : Math.max(state.currentBet + state.minRaise, raiseTo ?? state.currentBet + state.minRaise);
    const maxReach = p.bet + p.chips;
    const finalBet = Math.min(target, maxReach);
    const paid = Math.max(0, finalBet - p.bet);
    pot += paid;
    if (finalBet > currentBet) {
      const diff = finalBet - currentBet;
      if (diff >= minRaise) minRaise = diff;
      currentBet = finalBet;
      reopened = true;
    }
    const isAllIn = p.chips - paid === 0;
    updatedPlayer = {
      ...updatedPlayer,
      chips: p.chips - paid,
      bet: finalBet,
      totalBet: p.totalBet + paid,
      allIn: isAllIn,
      lastAction: isAllIn ? `全押 ${finalBet}` : `加注至 ${finalBet}`,
    };
    actionText = `${p.name} ${updatedPlayer.lastAction}。`;
  }

  const players = state.players.map((pl) => {
    if (pl.id === playerId) return updatedPlayer;
    if (reopened && !pl.folded && !pl.allIn) return { ...pl, acted: false };
    return pl;
  });

  const nextState: HoldemState = {
    ...state,
    players,
    pot,
    currentBet,
    minRaise,
    log: [actionText, ...state.log].slice(0, 14),
  };

  const active = players.filter((pl) => !pl.folded);
  if (active.length <= 1) return settleHoldemPot(nextState);

  const next = nextToAct(players, playerId);
  if (next === -1) return advanceHoldemStreet(nextState);
  return { ...nextState, turn: next };
}

export function stepAiHoldem(state: HoldemState, rng: () => number = Math.random): HoldemState {
  if (state.street === 'showdown' || state.turn < 0) return state;
  const p = state.players[state.turn];
  if (!p || p.isHuman) return state;

  const toCall = Math.max(0, state.currentBet - p.bet);
  let strength = 0.35;

  if (state.community.length === 0) {
    const [a, b] = p.hole;
    const hi = Math.max(a.rank, b.rank);
    const lo = Math.min(a.rank, b.rank);
    const suited = a.suit === b.suit;
    const pair = a.rank === b.rank;
    strength = pair
      ? 0.62 + (hi / 14) * 0.35
      : ((hi + lo) / 28) * 0.55 + (suited ? 0.08 : 0) + (hi - lo <= 2 ? 0.06 : 0);
  } else {
    const ev = evaluateBestHand([...p.hole, ...state.community]);
    strength = Math.min(0.98, 0.25 + ev.rank * 0.14 + (ev.tiebreakers[0] ?? 7) * 0.012);
  }

  if (toCall === 0) {
    if (strength > 0.7 && p.chips > state.bigBlind * 2 && rng() < 0.65) {
      return applyHoldemAction(state, p.id, 'raise', state.currentBet + Math.max(state.minRaise, Math.round(state.pot * 0.5)));
    }
    return applyHoldemAction(state, p.id, 'check');
  }

  const potOdds = toCall / Math.max(1, state.pot + toCall);
  if (strength > 0.78 && p.chips > toCall + state.minRaise && rng() < 0.45) {
    return applyHoldemAction(state, p.id, 'raise', state.currentBet + state.minRaise);
  }
  if (strength + 0.12 >= potOdds || toCall <= state.bigBlind) {
    return applyHoldemAction(state, p.id, 'call');
  }
  return applyHoldemAction(state, p.id, 'fold');
}
