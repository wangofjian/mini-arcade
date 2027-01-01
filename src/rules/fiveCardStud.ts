import {
  createPokerDeck,
  shufflePokerDeck,
  evaluateFiveCards,
  compareHandEvals,
  type PokerCard,
  type PokerHandEval,
} from './texasHoldem';

export type { PokerCard, PokerHandEval };

export interface StudPlayer {
  id: number;
  name: string;
  isHuman: boolean;
  chips: number;
  holeCard: PokerCard | null; // 第 1 张暗牌
  upCards: PokerCard[];       // 第 2~5 张明牌
  bet: number;
  totalBet: number;
  folded: boolean;
  allIn: boolean;
  acted: boolean;
  lastAction: string;
}

export interface StudState {
  players: StudPlayer[];
  deck: PokerCard[];
  street: number;      // 2, 3, 4, 5（每人已发张数）
  phase: 'playing' | 'showdown';
  turn: number;
  currentBet: number;
  minBet: number;
  ante: number;
  pot: number;
  handNo: number;
  winnerIds: number[];
  log: string[];
}

export const STUD_STORAGE_KEY = 'five-card-stud-match';
export const STUD_START_CHIPS = 2000;

/** 比较明牌大小（1~4 张），用于决定每轮谁先说话 */
export function scoreUpCards(cards: readonly PokerCard[]): number[] {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  if (groups[0]?.[1] === 4) return [7, groups[0][0]];
  if (groups[0]?.[1] === 3) return [3, groups[0][0], ...(groups.slice(1).map((g) => g[0]))];
  if (groups[0]?.[1] === 2 && groups[1]?.[1] === 2) return [2, groups[0][0], groups[1][0], groups[2]?.[0] ?? 0];
  if (groups[0]?.[1] === 2) return [1, groups[0][0], ...(groups.slice(1).map((g) => g[0]))];
  return [0, ...ranks];
}

export function compareScoreArrays(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function findHighUpPlayer(players: readonly StudPlayer[]): number {
  let bestIdx = -1;
  let bestScore: number[] = [];
  for (let i = 0; i < players.length; i++) {
    const p = players[i];
    if (p.folded || p.allIn) continue;
    const sc = scoreUpCards(p.upCards);
    if (bestIdx === -1 || compareScoreArrays(sc, bestScore) > 0) {
      bestIdx = i;
      bestScore = sc;
    }
  }
  return bestIdx;
}

function nextStudTurn(players: readonly StudPlayer[], from: number): number {
  const n = players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (from + step) % n;
    const p = players[idx];
    if (!p.folded && !p.allIn && !p.acted) return idx;
  }
  return -1;
}

export function startStudHand(
  prevChips?: number[],
  handNo = 1,
  rng: () => number = Math.random,
): StudState {
  const names = ['你', '陆川', '沈眉'];
  const ante = 10;
  const minBet = 20;
  const deck = shufflePokerDeck(createPokerDeck(), rng);
  let cursor = 0;
  let pot = 0;

  const players: StudPlayer[] = names.map((name, i) => {
    const raw = prevChips && prevChips[i] !== undefined ? prevChips[i] : STUD_START_CHIPS;
    const chips = i === 0 ? raw : (raw < ante + minBet ? STUD_START_CHIPS : raw);
    const paid = Math.min(chips, ante);
    pot += paid;
    const broke = chips <= 0;
    return {
      id: i,
      name,
      isHuman: i === 0,
      chips: chips - paid,
      holeCard: broke ? null : deck[cursor++],
      upCards: broke ? [] : [deck[cursor++]],
      bet: 0,
      totalBet: paid,
      folded: broke,
      allIn: !broke && chips - paid === 0,
      acted: broke || chips - paid === 0,
      lastAction: broke ? '筹码耗尽' : `下底注 ${paid}`,
    };
  });

  const starter = findHighUpPlayer(players);
  return {
    players,
    deck: deck.slice(cursor),
    street: 2,
    phase: starter === -1 ? 'showdown' : 'playing',
    turn: starter,
    currentBet: 0,
    minBet,
    ante,
    pot,
    handNo,
    winnerIds: [],
    log: [
      `第 ${handNo} 局（标准 52 张牌）发一暗一明，底注 ${ante}。`,
      starter >= 0 ? `${players[starter].name} 明牌最大，先说话。` : '直接摊牌。',
    ],
  };
}

export function settleStudHand(state: StudState): StudState {
  let deck = state.deck.slice();
  const active = state.players.filter((p) => !p.folded);

  if (active.length === 1) {
    const sole = active[0];
    const players = state.players.map((p) =>
      p.id === sole.id ? { ...p, chips: p.chips + state.pot } : p,
    );
    return {
      ...state,
      players,
      phase: 'showdown',
      turn: -1,
      winnerIds: [sole.id],
      log: [`对手全部弃牌，${sole.name} 赢得底池 ${state.pot}！`, ...state.log].slice(0, 14),
    };
  }

  // 若提前全押，补发剩余明牌至 5 张
  const playersFilled = state.players.map((p) => {
    if (p.folded) return p;
    const up = p.upCards.slice();
    while (up.length < 4 && deck.length > 0) {
      up.push(deck.shift()!);
    }
    return { ...p, upCards: up };
  });

  const evals = new Map<number, PokerHandEval>();
  for (const p of playersFilled) {
    if (!p.folded && p.holeCard && p.upCards.length === 4) {
      evals.set(p.id, evaluateFiveCards([p.holeCard, ...p.upCards]));
    }
  }

  const levels = Array.from(new Set(playersFilled.map((p) => p.totalBet).filter((b) => b > 0))).sort((a, b) => a - b);
  const payouts = new Map<number, number>();
  let prev = 0;

  for (const level of levels) {
    const slice = level - prev;
    let sidePot = 0;
    for (const p of playersFilled) {
      if (p.totalBet > prev) sidePot += Math.min(slice, p.totalBet - prev);
    }
    const eligible = playersFilled.filter((p) => !p.folded && p.totalBet >= level && evals.has(p.id));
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
    prev = level;
  }

  const players = playersFilled.map((p) => ({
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
    street: 5,
    phase: 'showdown',
    turn: -1,
    winnerIds,
    log: [`亮底牌结算：${summary}。`, ...state.log].slice(0, 14),
  };
}

function advanceStudStreet(state: StudState): StudState {
  const active = state.players.filter((p) => !p.folded);
  if (active.length <= 1) return settleStudHand(state);
  const canAct = active.filter((p) => !p.allIn).length;
  if (state.street >= 5 || canAct <= 1) return settleStudHand(state);

  const deck = state.deck.slice();
  const nextStreet = state.street + 1;
  const players = state.players.map((p) => {
    if (p.folded) return p;
    const card = deck.shift()!;
    return {
      ...p,
      upCards: [...p.upCards, card],
      bet: 0,
      acted: p.allIn,
      lastAction: p.allIn ? '全押' : '等待',
    };
  });

  const starter = findHighUpPlayer(players);
  if (starter === -1) return settleStudHand({ ...state, players, deck, street: nextStreet });

  return {
    ...state,
    players,
    deck,
    street: nextStreet,
    turn: starter,
    currentBet: 0,
    minBet: nextStreet >= 4 ? 40 : 20,
    log: [`发第 ${nextStreet} 张牌，${players[starter].name} 明牌最大先说话。`, ...state.log].slice(0, 14),
  };
}

export type StudAction = 'fold' | 'check' | 'bet' | 'call' | 'raise' | 'allin';

export function applyStudAction(
  state: StudState,
  playerId: number,
  action: StudAction,
  amount?: number,
): StudState {
  if (state.phase !== 'playing' || state.turn !== playerId) return state;
  const p = state.players[playerId];
  if (!p || p.folded || p.allIn) return state;

  const toCall = Math.max(0, state.currentBet - p.bet);
  let pot = state.pot;
  let currentBet = state.currentBet;
  let reopened = false;
  let updated: StudPlayer = { ...p, acted: true };

  if (action === 'fold') {
    updated = { ...updated, folded: true, lastAction: '弃牌' };
  } else if (action === 'check' && toCall === 0) {
    updated = { ...updated, lastAction: '过牌' };
  } else if (action === 'call' || (action === 'check' && toCall > 0)) {
    const paid = Math.min(p.chips, toCall);
    pot += paid;
    updated = {
      ...updated,
      chips: p.chips - paid,
      bet: p.bet + paid,
      totalBet: p.totalBet + paid,
      allIn: p.chips - paid === 0,
      lastAction: p.chips - paid === 0 ? `全押 ${paid}` : paid === 0 ? '过牌' : `跟注 ${paid}`,
    };
  } else if (action === 'bet' || action === 'raise' || action === 'allin') {
    const target = action === 'allin'
      ? p.bet + p.chips
      : Math.max(currentBet + state.minBet, amount ?? currentBet + state.minBet);
    const finalBet = Math.min(target, p.bet + p.chips);
    const paid = Math.max(0, finalBet - p.bet);
    pot += paid;
    if (finalBet > currentBet) {
      currentBet = finalBet;
      reopened = true;
    }
    const isAllIn = p.chips - paid === 0;
    updated = {
      ...updated,
      chips: p.chips - paid,
      bet: finalBet,
      totalBet: p.totalBet + paid,
      allIn: isAllIn,
      lastAction: isAllIn ? `全押 ${finalBet}` : action === 'bet' ? `下注 ${finalBet}` : `加注至 ${finalBet}`,
    };
  }

  const players = state.players.map((pl) => {
    if (pl.id === playerId) return updated;
    if (reopened && !pl.folded && !pl.allIn) return { ...pl, acted: false };
    return pl;
  });

  const nextState: StudState = {
    ...state,
    players,
    pot,
    currentBet,
    log: [`${p.name} ${updated.lastAction}。`, ...state.log].slice(0, 14),
  };

  if (players.filter((pl) => !pl.folded).length <= 1) return settleStudHand(nextState);
  const next = nextStudTurn(players, playerId);
  if (next === -1) return advanceStudStreet(nextState);
  return { ...nextState, turn: next };
}

export function stepAiStud(state: StudState, rng: () => number = Math.random): StudState {
  if (state.phase !== 'playing' || state.turn < 0) return state;
  const p = state.players[state.turn];
  if (!p || p.isHuman) return state;

  const toCall = Math.max(0, state.currentBet - p.bet);
  const allMine = p.holeCard ? [p.holeCard, ...p.upCards] : p.upCards;
  const sc = scoreUpCards(allMine);
  const strength = sc[0] >= 2 ? 0.85 : sc[0] === 1 ? 0.62 + (sc[1] / 14) * 0.15 : 0.25 + ((sc[1] ?? 7) / 14) * 0.25;

  if (toCall === 0) {
    if (strength > 0.65 && p.chips >= state.minBet && rng() < 0.6) {
      return applyStudAction(state, p.id, 'bet', state.minBet);
    }
    return applyStudAction(state, p.id, 'check');
  }
  if (strength > 0.8 && p.chips > toCall + state.minBet && rng() < 0.4) {
    return applyStudAction(state, p.id, 'raise', state.currentBet + state.minBet);
  }
  if (strength >= 0.4 || toCall <= state.minBet) {
    return applyStudAction(state, p.id, 'call');
  }
  return applyStudAction(state, p.id, 'fold');
}
