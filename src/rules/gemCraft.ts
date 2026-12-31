/** 宝石工坊（璀璨宝石思路的轻量策略桌游）纯规则模块。 */

import { isArr, isBool, isInt, isObj, isStr, isStrArr, oneOf } from './matchSave';

export type GcMode = 'ai' | 'pass';
export type GcGem = 'red' | 'blue' | 'green' | 'white' | 'black';
export type GcToken = GcGem | 'gold';
export type GcTier = 1 | 2 | 3;
export type GcPhase = 'action' | 'discard' | 'over';

export const GC_GEMS: readonly GcGem[] = ['red', 'blue', 'green', 'white', 'black'];
export const GC_TOKENS: readonly GcToken[] = ['red', 'blue', 'green', 'white', 'black', 'gold'];

export const GC_GEM_INFO: Record<GcToken, { name: string; short: string; color: string; bg: string; text: string }> = {
  red: { name: '红宝石', short: '红', color: '#c93b2b', bg: '#fde8e6', text: '#8f1f14' },
  blue: { name: '蓝宝石', short: '蓝', color: '#2168b5', bg: '#e5f0fc', text: '#14447a' },
  green: { name: '祖母绿', short: '绿', color: '#25854e', bg: '#e4f6ec', text: '#145530' },
  white: { name: '白晶石', short: '白', color: '#6b7280', bg: '#f3f4f6', text: '#1f2937' },
  black: { name: '黑曜石', short: '黑', color: '#27272a', bg: '#e4e4e7', text: '#18181b' },
  gold: { name: '黄金', short: '金', color: '#b47b09', bg: '#fef3c7', text: '#784e03' },
};

export type GcGemMap = Record<GcGem, number>;
export type GcTokenMap = Record<GcToken, number>;

export type GcCard = {
  id: number;
  tier: GcTier;
  bonus: GcGem;
  points: number;
  cost: GcGemMap;
};

export type GcNoble = {
  id: number;
  name: string;
  points: number;
  req: GcGemMap;
};

export type GcPlayer = {
  id: number;
  name: string;
  ai: boolean;
  tokens: GcTokenMap;
  bonuses: GcGemMap;
  boughtCount: number;
  reserved: GcCard[];
  nobles: GcNoble[];
  points: number;
};

export type GcState = {
  mode: GcMode;
  targetPoints: number;
  players: GcPlayer[];
  bank: GcTokenMap;
  decks: Record<GcTier, GcCard[]>;
  market: Record<GcTier, GcCard[]>;
  nobles: GcNoble[];
  turn: number;
  round: number;
  phase: GcPhase;
  finalRound: boolean;
  winner: number | null;
  winReason: string;
  log: string[];
  rng: number;
};

export const GEM_CRAFT_SAVE_KEY = 'gem-craft-match';
export const GC_MAX_TOKENS = 10;
export const GC_MAX_RESERVED = 3;
export const GC_TARGET_POINTS = 15;

export function emptyGems(): GcGemMap {
  return { red: 0, blue: 0, green: 0, white: 0, black: 0 };
}

export function emptyTokens(): GcTokenMap {
  return { red: 0, blue: 0, green: 0, white: 0, black: 0, gold: 0 };
}

function makeCost(partial: Partial<GcGemMap>): GcGemMap {
  return { ...emptyGems(), ...partial };
}

function nextRng(seed: number): [number, number] {
  const s = (Math.imul(seed | 0, 1664525) + 1013904223) >>> 0;
  return [s, s / 4294967296];
}

function shuffle<T>(items: T[], seed: number): [T[], number] {
  const arr = [...items];
  let rng = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    const [next, r] = nextRng(rng);
    rng = next;
    const j = Math.floor(r * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return [arr, rng];
}

function pushLog(log: string[], msg: string): string[] {
  const next = [...log, msg];
  return next.length > 30 ? next.slice(next.length - 30) : next;
}

/** 生成原创均衡的三阶发展卡库（一阶 30 张、二阶 25 张、三阶 15 张）。 */
function buildCardPool(): Record<GcTier, GcCard[]> {
  let id = 1;
  const t1: GcCard[] = [];
  const t2: GcCard[] = [];
  const t3: GcCard[] = [];

  for (let i = 0; i < GC_GEMS.length; i++) {
    const b = GC_GEMS[i];
    const c1 = GC_GEMS[(i + 1) % 5];
    const c2 = GC_GEMS[(i + 2) % 5];
    const c3 = GC_GEMS[(i + 3) % 5];
    const c4 = GC_GEMS[(i + 4) % 5];

    // Tier 1: 6 cards per color = 30
    t1.push({ id: id++, tier: 1, bonus: b, points: 0, cost: makeCost({ [c1]: 3 }) });
    t1.push({ id: id++, tier: 1, bonus: b, points: 0, cost: makeCost({ [c1]: 2, [c2]: 1 }) });
    t1.push({ id: id++, tier: 1, bonus: b, points: 0, cost: makeCost({ [c2]: 2, [c3]: 2 }) });
    t1.push({ id: id++, tier: 1, bonus: b, points: 0, cost: makeCost({ [c1]: 1, [c2]: 1, [c3]: 1, [c4]: 1 }) });
    t1.push({ id: id++, tier: 1, bonus: b, points: 1, cost: makeCost({ [c3]: 4 }) });
    t1.push({ id: id++, tier: 1, bonus: b, points: 1, cost: makeCost({ [c1]: 2, [c3]: 1, [c4]: 2 }) });

    // Tier 2: 5 cards per color = 25
    t2.push({ id: id++, tier: 2, bonus: b, points: 1, cost: makeCost({ [c1]: 3, [c2]: 2, [c3]: 2 }) });
    t2.push({ id: id++, tier: 2, bonus: b, points: 2, cost: makeCost({ [c2]: 5 }) });
    t2.push({ id: id++, tier: 2, bonus: b, points: 2, cost: makeCost({ [c1]: 4, [c3]: 2 }) });
    t2.push({ id: id++, tier: 2, bonus: b, points: 2, cost: makeCost({ [b]: 2, [c2]: 3, [c4]: 3 }) });
    t2.push({ id: id++, tier: 2, bonus: b, points: 3, cost: makeCost({ [b]: 6 }) });

    // Tier 3: 3 cards per color = 15
    t3.push({ id: id++, tier: 3, bonus: b, points: 3, cost: makeCost({ [c1]: 3, [c2]: 3, [c3]: 3, [c4]: 5 }) });
    t3.push({ id: id++, tier: 3, bonus: b, points: 4, cost: makeCost({ [c1]: 7 }) });
    t3.push({ id: id++, tier: 3, bonus: b, points: 5, cost: makeCost({ [c1]: 7, [b]: 3 }) });
  }

  return { 1: t1, 2: t2, 3: t3 };
}

function buildNoblePool(): GcNoble[] {
  return [
    { id: 1, name: '星象学者', points: 3, req: makeCost({ red: 3, blue: 3, green: 3 }) },
    { id: 2, name: '钟表匠长', points: 3, req: makeCost({ white: 3, black: 3, red: 3 }) },
    { id: 3, name: '商船船东', points: 3, req: makeCost({ blue: 3, green: 3, white: 3 }) },
    { id: 4, name: '矿脉领主', points: 3, req: makeCost({ black: 3, green: 3, red: 3 }) },
    { id: 5, name: '瓷器鉴赏家', points: 3, req: makeCost({ white: 4, blue: 4 }) },
    { id: 6, name: '铸币总管', points: 3, req: makeCost({ red: 4, black: 4 }) },
    { id: 7, name: '温室园长', points: 3, req: makeCost({ green: 4, blue: 4 }) },
    { id: 8, name: '雕琢大师', points: 3, req: makeCost({ white: 4, black: 4 }) },
    { id: 9, name: '香料巨贾', points: 3, req: makeCost({ green: 4, red: 4 }) },
    { id: 10, name: '宝石执事', points: 3, req: makeCost({ blue: 3, white: 3, black: 3 }) },
  ];
}

export function totalTokens(map: GcTokenMap): number {
  return map.red + map.blue + map.green + map.white + map.black + map.gold;
}

export function createGemCraft(mode: GcMode = 'ai', playerCount = 3, seed = 20261231): GcState {
  const count = Math.max(2, Math.min(4, Math.floor(playerCount)));
  const gemSupply = count === 2 ? 4 : count === 3 ? 5 : 7;
  const bank: GcTokenMap = {
    red: gemSupply,
    blue: gemSupply,
    green: gemSupply,
    white: gemSupply,
    black: gemSupply,
    gold: 5,
  };

  let rng = (seed >>> 0) || 1;
  const pool = buildCardPool();
  const [d1, r1] = shuffle(pool[1], rng);
  const [d2, r2] = shuffle(pool[2], r1);
  const [d3, r3] = shuffle(pool[3], r2);
  const [noblesAll, r4] = shuffle(buildNoblePool(), r3);
  rng = r4;

  const players: GcPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const isAi = mode === 'ai' && i > 0;
    players.push({
      id: i,
      name: isAi ? `电脑 ${i}` : mode === 'ai' ? '你' : `玩家 ${i + 1}`,
      ai: isAi,
      tokens: emptyTokens(),
      bonuses: emptyGems(),
      boughtCount: 0,
      reserved: [],
      nobles: [],
      points: 0,
    });
  }

  return {
    mode,
    targetPoints: GC_TARGET_POINTS,
    players,
    bank,
    decks: { 1: d1.slice(4), 2: d2.slice(4), 3: d3.slice(4) },
    market: { 1: d1.slice(0, 4), 2: d2.slice(0, 4), 3: d3.slice(0, 4) },
    nobles: noblesAll.slice(0, count + 1),
    turn: 0,
    round: 1,
    phase: 'action',
    finalRound: false,
    winner: null,
    winReason: '',
    log: [`新局开始：${count} 人开局，率先达到 ${GC_TARGET_POINTS} 分触发终局结算。`],
    rng,
  };
}

export function canAffordCard(player: GcPlayer, card: GcCard): boolean {
  let goldNeeded = 0;
  for (const g of GC_GEMS) {
    const effective = Math.max(0, card.cost[g] - player.bonuses[g]);
    if (player.tokens[g] < effective) {
      goldNeeded += effective - player.tokens[g];
    }
  }
  return goldNeeded <= player.tokens.gold;
}

export function cardDeficit(player: GcPlayer, card: GcCard): number {
  let deficit = 0;
  for (const g of GC_GEMS) {
    const effective = Math.max(0, card.cost[g] - player.bonuses[g]);
    deficit += Math.max(0, effective - player.tokens[g]);
  }
  return Math.max(0, deficit - player.tokens.gold);
}

function meetsNoble(player: GcPlayer, noble: GcNoble): boolean {
  return GC_GEMS.every((g) => player.bonuses[g] >= noble.req[g]);
}

function finishTurn(state: GcState): GcState {
  let players = state.players.map((p) => ({
    ...p,
    tokens: { ...p.tokens },
    bonuses: { ...p.bonuses },
    reserved: [...p.reserved],
    nobles: [...p.nobles],
  }));
  let nobles = [...state.nobles];
  let log = [...state.log];
  const current = players[state.turn];

  // Check if player exceeds token limit
  if (totalTokens(current.tokens) > GC_MAX_TOKENS) {
    return {
      ...state,
      players,
      nobles,
      phase: 'discard',
      log,
    };
  }

  // Check noble visit (at most 1 per turn)
  const nobleIdx = nobles.findIndex((n) => meetsNoble(current, n));
  if (nobleIdx !== -1) {
    const visited = nobles[nobleIdx];
    nobles.splice(nobleIdx, 1);
    current.nobles.push(visited);
    current.points += visited.points;
    log = pushLog(log, `贵族「${visited.name}」造访 ${current.name}，获得 +${visited.points} 分！`);
  }

  const triggeredFinal = state.finalRound || current.points >= state.targetPoints;
  if (!state.finalRound && triggeredFinal) {
    log = pushLog(log, `${current.name} 达到 ${current.points} 分，进入最后一轮！`);
  }

  const nextTurn = (state.turn + 1) % players.length;
  const wrapped = nextTurn === 0;

  if (triggeredFinal && wrapped) {
    // Endgame tie-break: highest points, then fewest bought cards
    const ranked = [...players].sort((a, b) => b.points - a.points || a.boughtCount - b.boughtCount || a.id - b.id);
    const w = ranked[0];
    return {
      ...state,
      players,
      nobles,
      finalRound: true,
      phase: 'over',
      winner: w.id,
      winReason: `${w.name} 以 ${w.points} 分（购卡 ${w.boughtCount} 张）获胜！`,
      log: pushLog(log, `终局结算：${w.name} 以 ${w.points} 分赢得本局！`),
    };
  }

  return {
    ...state,
    players,
    nobles,
    turn: nextTurn,
    round: wrapped ? state.round + 1 : state.round,
    phase: 'action',
    finalRound: triggeredFinal,
    log,
  };
}

export function canTakeThreeDifferent(state: GcState, gems: GcGem[]): boolean {
  if (state.phase !== 'action' || state.winner !== null) return false;
  const unique = Array.from(new Set(gems));
  if (unique.length !== gems.length || unique.length === 0 || unique.length > 3) return false;
  const availableColors = GC_GEMS.filter((g) => state.bank[g] > 0).length;
  const required = Math.min(3, availableColors);
  if (unique.length !== required) return false;
  return unique.every((g) => state.bank[g] > 0);
}

export function takeThreeDifferent(state: GcState, gems: GcGem[]): GcState {
  if (!canTakeThreeDifferent(state, gems)) return state;
  const bank = { ...state.bank };
  const players = state.players.map((p, i) => {
    if (i !== state.turn) return p;
    const tokens = { ...p.tokens };
    for (const g of gems) {
      bank[g] -= 1;
      tokens[g] += 1;
    }
    return { ...p, tokens };
  });
  const names = gems.map((g) => GC_GEM_INFO[g].short).join('、');
  return finishTurn({
    ...state,
    bank,
    players,
    log: pushLog(state.log, `${state.players[state.turn].name} 拿取了 ${names} 筹码各 1 枚。`),
  });
}

export function canTakeTwoSame(state: GcState, gem: GcGem): boolean {
  if (state.phase !== 'action' || state.winner !== null) return false;
  return state.bank[gem] >= 4;
}

export function takeTwoSame(state: GcState, gem: GcGem): GcState {
  if (!canTakeTwoSame(state, gem)) return state;
  const bank = { ...state.bank, [gem]: state.bank[gem] - 2 };
  const players = state.players.map((p, i) =>
    i === state.turn ? { ...p, tokens: { ...p.tokens, [gem]: p.tokens[gem] + 2 } } : p,
  );
  return finishTurn({
    ...state,
    bank,
    players,
    log: pushLog(state.log, `${state.players[state.turn].name} 拿取了 2 枚${GC_GEM_INFO[gem].name}。`),
  });
}

export function buyCard(state: GcState, source: { from: 'market'; tier: GcTier; cardId: number } | { from: 'reserved'; cardId: number }): GcState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  const player = state.players[state.turn];
  let card: GcCard | undefined;
  if (source.from === 'market') {
    card = state.market[source.tier].find((c) => c.id === source.cardId);
  } else {
    card = player.reserved.find((c) => c.id === source.cardId);
  }
  if (!card || !canAffordCard(player, card)) return state;

  const bank = { ...state.bank };
  const tokens = { ...player.tokens };
  let goldPaid = 0;
  for (const g of GC_GEMS) {
    const effective = Math.max(0, card.cost[g] - player.bonuses[g]);
    const payColor = Math.min(tokens[g], effective);
    tokens[g] -= payColor;
    bank[g] += payColor;
    goldPaid += effective - payColor;
  }
  tokens.gold -= goldPaid;
  bank.gold += goldPaid;

  const bonuses = { ...player.bonuses, [card.bonus]: player.bonuses[card.bonus] + 1 };
  const reserved = source.from === 'reserved' ? player.reserved.filter((c) => c.id !== card!.id) : player.reserved;

  const players = state.players.map((p, i) =>
    i === state.turn
      ? {
          ...p,
          tokens,
          bonuses,
          reserved,
          boughtCount: p.boughtCount + 1,
          points: p.points + card!.points,
        }
      : p,
  );

  const decks: Record<GcTier, GcCard[]> = { 1: [...state.decks[1]], 2: [...state.decks[2]], 3: [...state.decks[3]] };
  const market: Record<GcTier, GcCard[]> = { 1: [...state.market[1]], 2: [...state.market[2]], 3: [...state.market[3]] };

  if (source.from === 'market') {
    const idx = market[source.tier].findIndex((c) => c.id === card!.id);
    if (idx !== -1) {
      market[source.tier].splice(idx, 1);
      const next = decks[source.tier].shift();
      if (next) market[source.tier].push(next);
    }
  }

  return finishTurn({
    ...state,
    bank,
    players,
    decks,
    market,
    log: pushLog(
      state.log,
      `${player.name} 购买了${card.tier}阶${GC_GEM_INFO[card.bonus].short}卡${card.points > 0 ? `（+${card.points}分）` : ''}。`,
    ),
  });
}

export function canReserveCard(state: GcState, tier: GcTier, cardId: number): boolean {
  if (state.phase !== 'action' || state.winner !== null) return false;
  const player = state.players[state.turn];
  if (player.reserved.length >= GC_MAX_RESERVED) return false;
  return state.market[tier].some((c) => c.id === cardId);
}

export function reserveCard(state: GcState, tier: GcTier, cardId: number): GcState {
  if (!canReserveCard(state, tier, cardId)) return state;
  const player = state.players[state.turn];
  const card = state.market[tier].find((c) => c.id === cardId)!;

  const bank = { ...state.bank };
  const tokens = { ...player.tokens };
  let gotGold = false;
  if (bank.gold > 0) {
    bank.gold -= 1;
    tokens.gold += 1;
    gotGold = true;
  }

  const players = state.players.map((p, i) =>
    i === state.turn ? { ...p, tokens, reserved: [...p.reserved, card] } : p,
  );

  const decks: Record<GcTier, GcCard[]> = { 1: [...state.decks[1]], 2: [...state.decks[2]], 3: [...state.decks[3]] };
  const market: Record<GcTier, GcCard[]> = { 1: [...state.market[1]], 2: [...state.market[2]], 3: [...state.market[3]] };
  const idx = market[tier].findIndex((c) => c.id === cardId);
  if (idx !== -1) {
    market[tier].splice(idx, 1);
    const next = decks[tier].shift();
    if (next) market[tier].push(next);
  }

  return finishTurn({
    ...state,
    bank,
    players,
    decks,
    market,
    log: pushLog(
      state.log,
      `${player.name} 保留了 1 张${tier}阶${GC_GEM_INFO[card.bonus].short}卡${gotGold ? '并获得 1 枚黄金' : ''}。`,
    ),
  });
}

export function discardToken(state: GcState, token: GcToken): GcState {
  if (state.phase !== 'discard' || state.winner !== null) return state;
  const player = state.players[state.turn];
  if (player.tokens[token] <= 0) return state;
  const bank = { ...state.bank, [token]: state.bank[token] + 1 };
  const players = state.players.map((p, i) =>
    i === state.turn ? { ...p, tokens: { ...p.tokens, [token]: p.tokens[token] - 1 } } : p,
  );
  const next = {
    ...state,
    bank,
    players,
    log: pushLog(state.log, `${player.name} 弃回 1 枚${GC_GEM_INFO[token].name}。`),
  };
  if (totalTokens(players[state.turn].tokens) <= GC_MAX_TOKENS) {
    return finishTurn(next);
  }
  return next;
}

function allMarketCards(state: GcState): GcCard[] {
  return [...state.market[3], ...state.market[2], ...state.market[1]];
}

export function aiStepGemCraft(state: GcState): GcState {
  if (state.winner !== null) return state;
  const p = state.players[state.turn];
  if (!p || !p.ai) return state;

  if (state.phase === 'discard') {
    // Discard non-gold token with highest count first
    const nonGold = [...GC_GEMS].filter((g) => p.tokens[g] > 0).sort((a, b) => p.tokens[b] - p.tokens[a]);
    const pick: GcToken = nonGold[0] ?? 'gold';
    return discardToken(state, pick);
  }

  // 1. Buy best affordable card (prefer higher points, then higher tier)
  const affordableReserved = p.reserved.filter((c) => canAffordCard(p, c));
  const affordableMarket = allMarketCards(state).filter((c) => canAffordCard(p, c));
  const candidates: Array<{ card: GcCard; from: 'reserved' | 'market' }> = [
    ...affordableReserved.map((card) => ({ card, from: 'reserved' as const })),
    ...affordableMarket.map((card) => ({ card, from: 'market' as const })),
  ].sort((a, b) => b.card.points - a.card.points || b.card.tier - a.card.tier);

  if (candidates.length > 0) {
    const best = candidates[0];
    if (best.from === 'reserved') {
      return buyCard(state, { from: 'reserved', cardId: best.card.id });
    }
    return buyCard(state, { from: 'market', tier: best.card.tier, cardId: best.card.id });
  }

  // 2. Find target card with lowest deficit (favoring Tier 1 early, Tier 2/3 later)
  const targets = [...p.reserved, ...state.market[1], ...state.market[2], ...state.market[3]].sort((a, b) => {
    const da = cardDeficit(p, a) - a.points * 0.4;
    const db = cardDeficit(p, b) - b.points * 0.4;
    return da - db;
  });

  const avail = GC_GEMS.filter((g) => state.bank[g] > 0);
  if (avail.length > 0) {
    const needed: GcGem[] = [];
    if (targets.length > 0) {
      const target = targets[0];
      for (const g of GC_GEMS) {
        const eff = Math.max(0, target.cost[g] - p.bonuses[g]);
        if (eff > p.tokens[g] && state.bank[g] > 0) {
          needed.push(g);
        }
      }
      // If a single color needs >= 2 and bank has >= 4, take 2 same
      const heavy = needed.find((g) => target.cost[g] - p.bonuses[g] - p.tokens[g] >= 2 && state.bank[g] >= 4);
      if (heavy && totalTokens(p.tokens) <= 8) {
        return takeTwoSame(state, heavy);
      }
    }
    const pickCount = Math.min(3, avail.length);
    const chosen = [...needed];
    for (const g of avail) {
      if (chosen.length >= pickCount) break;
      if (!chosen.includes(g)) chosen.push(g);
    }
    return takeThreeDifferent(state, chosen.slice(0, pickCount));
  }

  // 3. Fallback: reserve a card if possible
  if (p.reserved.length < GC_MAX_RESERVED) {
    const marketAll = allMarketCards(state);
    if (marketAll.length > 0) {
      return reserveCard(state, marketAll[0].tier, marketAll[0].id);
    }
  }

  // 4. Extreme fallback: skip turn if bank empty and no legal action
  return finishTurn(state);
}

export function getGemCraftHint(state: GcState): string {
  if (state.winner !== null) return state.winReason;
  const p = state.players[state.turn];
  if (state.phase === 'discard') {
    const excess = totalTokens(p.tokens) - GC_MAX_TOKENS;
    return `筹码超过上限 ${GC_MAX_TOKENS} 枚，请点选自己的筹码弃回 ${excess} 枚（优先保留黄金）。`;
  }
  const affordable = [
    ...p.reserved.filter((c) => canAffordCard(p, c)),
    ...allMarketCards(state).filter((c) => canAffordCard(p, c)),
  ].sort((a, b) => b.points - a.points || b.tier - a.tier);

  if (affordable.length > 0) {
    const top = affordable[0];
    return `建议直接购买${top.tier}阶${GC_GEM_INFO[top.bonus].short}卡${top.points > 0 ? `（+${top.points}分）` : '（攒永久减免）'}。`;
  }

  const closest = [...p.reserved, ...allMarketCards(state)].sort((a, b) => cardDeficit(p, a) - cardDeficit(p, b))[0];
  if (closest) {
    const missing = GC_GEMS.filter((g) => Math.max(0, closest.cost[g] - p.bonuses[g]) > p.tokens[g] && state.bank[g] > 0);
    if (missing.length > 0) {
      const names = missing.slice(0, 3).map((g) => GC_GEM_INFO[g].short).join('、');
      return `离${closest.tier}阶${GC_GEM_INFO[closest.bonus].short}卡还差 ${cardDeficit(p, closest)} 枚，建议优先拿取：${names}。`;
    }
  }
  return '建议拿取 3 枚不同色筹码，先从 1 阶低费卡攒起永久减免。';
}

function isGemMap(x: unknown): x is GcGemMap {
  if (!isObj(x)) return false;
  return GC_GEMS.every((g) => isInt(x[g], 0, 50));
}

function isTokenMap(x: unknown): x is GcTokenMap {
  if (!isObj(x)) return false;
  return GC_TOKENS.every((t) => isInt(x[t], 0, 50));
}

function isCard(x: unknown): x is GcCard {
  if (!isObj(x)) return false;
  return (
    isInt(x.id, 1, 1000) &&
    oneOf(x.tier, [1, 2, 3] as const) &&
    oneOf(x.bonus, GC_GEMS) &&
    isInt(x.points, 0, 10) &&
    isGemMap(x.cost)
  );
}

function isNoble(x: unknown): x is GcNoble {
  if (!isObj(x)) return false;
  return isInt(x.id, 1, 100) && isStr(x.name, 40) && isInt(x.points, 1, 10) && isGemMap(x.req);
}

export function validateGemCraftSave(data: unknown): GcState | null {
  if (!isObj(data)) return null;
  if (!oneOf(data.mode, ['ai', 'pass'] as const)) return null;
  if (!isInt(data.targetPoints, 5, 30)) return null;
  if (!isTokenMap(data.bank)) return null;
  if (!isInt(data.round, 1, 10000)) return null;
  if (!oneOf(data.phase, ['action', 'discard', 'over'] as const)) return null;
  if (!isBool(data.finalRound)) return null;
  if (!isStr(data.winReason, 300)) return null;
  if (!isStrArr(data.log, 60)) return null;
  if (!isInt(data.rng, 0, 0xffffffff)) return null;

  if (!isArr(data.players, (item) => {
    if (!isObj(item)) return false;
    return (
      isInt(item.id, 0, 3) &&
      isStr(item.name, 40) &&
      isBool(item.ai) &&
      isTokenMap(item.tokens) &&
      isGemMap(item.bonuses) &&
      isInt(item.boughtCount, 0, 100) &&
      isArr(item.reserved, isCard, 3, 0) &&
      isArr(item.nobles, isNoble, 10, 0) &&
      isInt(item.points, 0, 100)
    );
  }, 4, 2)) return null;

  const players = data.players as GcPlayer[];
  if (!isInt(data.turn, 0, players.length - 1)) return null;
  if (data.winner !== null && !isInt(data.winner, 0, players.length - 1)) return null;

  if (!isObj(data.decks) || !isObj(data.market)) return null;
  const decksObj = data.decks as Record<string, unknown>;
  const marketObj = data.market as Record<string, unknown>;
  for (const tier of [1, 2, 3] as const) {
    if (!isArr(decksObj[String(tier)], isCard, 50, 0)) return null;
    if (!isArr(marketObj[String(tier)], isCard, 4, 0)) return null;
  }
  if (!isArr(data.nobles, isNoble, 10, 0)) return null;

  return {
    mode: data.mode,
    targetPoints: data.targetPoints,
    players,
    bank: data.bank,
    decks: {
      1: decksObj['1'] as GcCard[],
      2: decksObj['2'] as GcCard[],
      3: decksObj['3'] as GcCard[],
    },
    market: {
      1: marketObj['1'] as GcCard[],
      2: marketObj['2'] as GcCard[],
      3: marketObj['3'] as GcCard[],
    },
    nobles: data.nobles as GcNoble[],
    turn: data.turn,
    round: data.round,
    phase: data.phase,
    finalRound: data.finalRound,
    winner: data.winner as number | null,
    winReason: data.winReason,
    log: data.log as string[],
    rng: data.rng,
  };
}
