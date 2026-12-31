/** 环城地产（大富翁思路的紧凑 20 格原创桌游）纯规则模块。 */

import { isArr, isBool, isInt, isObj, isStr, isStrArr, oneOf } from './matchSave';

export type CtMode = 'ai' | 'pass';
export type CtPhase = 'jail' | 'roll' | 'decide' | 'auction' | 'trade' | 'over';
export type CtGroup = 'brown' | 'sky' | 'amber' | 'emerald' | 'rail' | 'util';

export type CtTileKind = 'start' | 'prop' | 'station' | 'utility' | 'chance' | 'tax' | 'jail';

export type CtTile = {
  index: number;
  name: string;
  kind: CtTileKind;
  group?: CtGroup;
  price?: number;
  buildCost?: number;
  rents?: number[]; // prop: [0级,1级,2级,3级]; station: [1站,2站]
  tax?: number;
};

export const CT_GROUP_COLOR: Record<CtGroup, string> = {
  brown: '#8d5b3e',
  sky: '#2b82b8',
  amber: '#d4891c',
  emerald: '#2d8a5b',
  rail: '#4b5563',
  util: '#6d59a8',
};

export const CT_START_SALARY = 200;
export const CT_JAIL_BAIL = 60;
export const CT_INIT_CASH = 1000;
export const CT_DEFAULT_TARGET = 2400;

export const CT_TILES: readonly CtTile[] = [
  { index: 0, name: '起点', kind: 'start' },
  { index: 1, name: '榕树巷', kind: 'prop', group: 'brown', price: 60, buildCost: 50, rents: [12, 38, 95, 170] },
  { index: 2, name: '机会', kind: 'chance' },
  { index: 3, name: '青石街', kind: 'prop', group: 'brown', price: 80, buildCost: 50, rents: [16, 48, 115, 200] },
  { index: 4, name: '市政税', kind: 'tax', tax: 100 },
  { index: 5, name: '东站枢纽', kind: 'station', group: 'rail', price: 150, rents: [35, 80] },
  { index: 6, name: '樱花路', kind: 'prop', group: 'sky', price: 100, buildCost: 60, rents: [20, 60, 140, 230] },
  { index: 7, name: '湖畔道', kind: 'prop', group: 'sky', price: 120, buildCost: 60, rents: [24, 70, 160, 260] },
  { index: 8, name: '机会', kind: 'chance' },
  { index: 9, name: '云杉园', kind: 'prop', group: 'sky', price: 130, buildCost: 60, rents: [26, 76, 170, 280] },
  { index: 10, name: '禁足亭', kind: 'jail' },
  { index: 11, name: '琥珀坊', kind: 'prop', group: 'amber', price: 150, buildCost: 80, rents: [30, 90, 200, 330] },
  { index: 12, name: '供水公司', kind: 'utility', group: 'util', price: 140 },
  { index: 13, name: '银杏苑', kind: 'prop', group: 'amber', price: 170, buildCost: 80, rents: [34, 100, 220, 360] },
  { index: 14, name: '机会', kind: 'chance' },
  { index: 15, name: '西站枢纽', kind: 'station', group: 'rail', price: 150, rents: [35, 80] },
  { index: 16, name: '翠微台', kind: 'prop', group: 'emerald', price: 200, buildCost: 100, rents: [42, 120, 260, 420] },
  { index: 17, name: '奢华税', kind: 'tax', tax: 150 },
  { index: 18, name: '机会', kind: 'chance' },
  { index: 19, name: '星海湾', kind: 'prop', group: 'emerald', price: 240, buildCost: 100, rents: [52, 145, 310, 490] },
];

export const CT_PLAYER_COLORS = ['#c93b2b', '#1d6fa5', '#2a8a4b', '#a855f7'] as const;

export type CtPlayer = {
  id: number;
  name: string;
  ai: boolean;
  color: string;
  pos: number;
  cash: number;
  bankrupt: boolean;
  jailTurns: number;
};

export type CtPropertyState = {
  owner: number | null;
  houses: number; // 0..3 for prop; 0 for station/utility
  mortgaged?: boolean;
};

export type CtPendingDecision =
  | { type: 'buy'; tileIndex: number; price: number }
  | { type: 'upgrade'; tileIndex: number; cost: number };

export type CtAuction = {
  tileIndex: number;
  bids: Record<number, number>;
  turn: number;
  highest: number;
  highestBidder: number | null;
};

export type CtTradeOffer = {
  from: number;
  to: number;
  cash: number;
  giveTiles: number[];
  wantTiles: number[];
};

export type CtState = {
  mode: CtMode;
  targetWealth: number; // 0 表示纯淘汰制
  players: CtPlayer[];
  properties: Record<number, CtPropertyState>;
  turn: number;
  round: number;
  phase: CtPhase;
  lastDice: [number, number] | null;
  pending: CtPendingDecision | null;
  auction: CtAuction | null;
  trade: CtTradeOffer | null;
  winner: number | null;
  winReason: string;
  log: string[];
  rng: number;
};

type ChanceCard = {
  text: string;
  kind: 'cash' | 'moveStart' | 'moveBack' | 'jail' | 'repair';
  value: number;
};

const CHANCE_CARDS: readonly ChanceCard[] = [
  { text: '城建补贴发放，获得 ¥140', kind: 'cash', value: 140 },
  { text: '街区商铺分红，获得 ¥100', kind: 'cash', value: 100 },
  { text: '年度物业检修，支付 ¥80', kind: 'cash', value: -80 },
  { text: '交通违停罚单，支付 ¥60', kind: 'cash', value: -60 },
  { text: '直达起点，领取薪水 ¥200', kind: 'moveStart', value: 0 },
  { text: '路况绕行，后退 2 格', kind: 'moveBack', value: 2 },
  { text: '临时检查，移步禁足亭停 1 轮', kind: 'jail', value: 1 },
  { text: '建筑维护费，每级建筑付 ¥30', kind: 'repair', value: 30 },
  { text: '城市文旅大奖，获得 ¥160', kind: 'cash', value: 160 },
  { text: '环保改造分摊，支付 ¥70', kind: 'cash', value: -70 },
];

export const CITY_TYCOON_SAVE_KEY = 'city-tycoon-match';

function nextRng(seed: number): [number, number] {
  const s = (Math.imul(seed | 0, 1664525) + 1013904223) >>> 0;
  return [s, s / 4294967296];
}

function pushLog(log: string[], msg: string): string[] {
  const next = [...log, msg];
  return next.length > 30 ? next.slice(next.length - 30) : next;
}

export function isPurchasable(tile: CtTile): boolean {
  return tile.kind === 'prop' || tile.kind === 'station' || tile.kind === 'utility';
}

export function createCityTycoon(
  mode: CtMode = 'ai',
  playerCount = 3,
  targetWealth = CT_DEFAULT_TARGET,
  seed = 20261231,
): CtState {
  const count = Math.max(2, Math.min(4, Math.floor(playerCount)));
  const players: CtPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const isAi = mode === 'ai' && i > 0;
    players.push({
      id: i,
      name: isAi ? `电脑 ${i}` : mode === 'ai' ? '你' : `玩家 ${i + 1}`,
      ai: isAi,
      color: CT_PLAYER_COLORS[i],
      pos: 0,
      cash: CT_INIT_CASH,
      bankrupt: false,
      jailTurns: 0,
    });
  }
  const properties: Record<number, CtPropertyState> = {};
  for (const t of CT_TILES) {
    if (isPurchasable(t)) {
      properties[t.index] = { owner: null, houses: 0 };
    }
  }
  return {
    mode,
    targetWealth: Math.max(0, Math.floor(targetWealth)),
    players,
    properties,
    turn: 0,
    round: 1,
    phase: 'roll',
    lastDice: null,
    pending: null,
    auction: null,
    trade: null,
    winner: null,
    winReason: '',
    log: [`新局开始：${count} 人开局，初始资金 ¥${CT_INIT_CASH}${targetWealth > 0 ? `，目标资产 ¥${targetWealth}` : '，淘汰制'}。`],
    rng: (seed >>> 0) || 1,
  };
}

export function playerNetWorth(state: CtState, playerId: number): number {
  const p = state.players[playerId];
  if (!p || p.bankrupt) return 0;
  let total = p.cash;
  for (const t of CT_TILES) {
    const prop = state.properties[t.index];
    if (prop && prop.owner === playerId) {
      total += t.price ?? 0;
      total += prop.houses * (t.buildCost ?? 0);
    }
  }
  return total;
}

export function ownsFullGroup(state: CtState, playerId: number, group: CtGroup): boolean {
  const groupTiles = CT_TILES.filter((t) => t.group === group);
  return groupTiles.length > 0 && groupTiles.every((t) => state.properties[t.index]?.owner === playerId);
}

export function calculateRent(state: CtState, tileIndex: number, diceSum: number): number {
  const prop0 = state.properties[tileIndex];
  if (prop0?.mortgaged) return 0;
  const tile = CT_TILES[tileIndex];
  const prop = state.properties[tileIndex];
  if (!tile || !prop || prop.owner === null) return 0;
  if (tile.kind === 'prop' && tile.rents) {
    const base = tile.rents[Math.min(prop.houses, tile.rents.length - 1)];
    if (tile.group && ownsFullGroup(state, prop.owner, tile.group)) {
      return Math.round(base * 1.25);
    }
    return base;
  }
  if (tile.kind === 'station' && tile.rents) {
    const count = CT_TILES.filter((t) => t.kind === 'station' && state.properties[t.index]?.owner === prop.owner).length;
    return tile.rents[Math.min(Math.max(0, count - 1), tile.rents.length - 1)];
  }
  if (tile.kind === 'utility') {
    return Math.max(10, diceSum * 10);
  }
  return 0;
}

function advanceTurn(state: CtState): CtState {
  const alive = state.players.filter((p) => !p.bankrupt);
  if (alive.length <= 1) {
    const w = alive[0]?.id ?? 0;
    return {
      ...state,
      phase: 'over',
      pending: null,
      winner: w,
      winReason: `${state.players[w].name} 成为最后幸存者获胜！`,
      log: pushLog(state.log, `${state.players[w].name} 获胜（其他对手全部破产）。`),
    };
  }
  if (state.targetWealth > 0) {
    for (const p of alive) {
      const nw = playerNetWorth(state, p.id);
      if (nw >= state.targetWealth) {
        return {
          ...state,
          phase: 'over',
          pending: null,
          winner: p.id,
          winReason: `${p.name} 总资产达到 ¥${nw}（目标 ¥${state.targetWealth}）获胜！`,
          log: pushLog(state.log, `${p.name} 总资产达到 ¥${nw}，赢得本局！`),
        };
      }
    }
  }
  const n = state.players.length;
  let nextTurn = (state.turn + 1) % n;
  let wrapped = nextTurn <= state.turn;
  let guard = 0;
  while (state.players[nextTurn].bankrupt && guard < n) {
    const prev = nextTurn;
    nextTurn = (nextTurn + 1) % n;
    if (nextTurn <= prev) wrapped = true;
    guard++;
  }
  const nextPlayer = state.players[nextTurn];
  return {
    ...state,
    turn: nextTurn,
    round: wrapped ? state.round + 1 : state.round,
    phase: nextPlayer.jailTurns > 0 ? 'jail' : 'roll',
    pending: null,
  };
}

function chargePlayer(
  state: CtState,
  payerId: number,
  amount: number,
  creditorId: number | null,
  reason: string,
): CtState {
  if (amount <= 0) return state;
  const players = state.players.map((p) => ({ ...p }));
  const properties: Record<number, CtPropertyState> = {};
  for (const [k, v] of Object.entries(state.properties)) {
    properties[Number(k)] = { ...v };
  }
  let log = [...state.log];
  const payer = players[payerId];

  // Auto-liquidate if cash is insufficient
  while (payer.cash < amount) {
    // First sell highest-level house
    let sold = false;
    for (const t of CT_TILES) {
      const prop = properties[t.index];
      if (prop && prop.owner === payerId && prop.houses > 0) {
        const refund = Math.floor((t.buildCost ?? 50) / 2);
        prop.houses -= 1;
        payer.cash += refund;
        log = pushLog(log, `${payer.name} 变卖 ${t.name} 1 级建筑，收回 ¥${refund}。`);
        sold = true;
        break;
      }
    }
    if (sold) continue;
    // Then sell lowest-price property back to bank
    const owned = CT_TILES.filter((t) => properties[t.index]?.owner === payerId).sort(
      (a, b) => (a.price ?? 0) - (b.price ?? 0),
    );
    if (owned.length > 0) {
      const t = owned[0];
      const refund = Math.floor((t.price ?? 60) / 2);
      properties[t.index] = { owner: null, houses: 0 };
      payer.cash += refund;
      log = pushLog(log, `${payer.name} 变卖 ${t.name}，收回 ¥${refund}。`);
      continue;
    }
    break;
  }

  if (payer.cash >= amount) {
    payer.cash -= amount;
    if (creditorId !== null && !players[creditorId].bankrupt) {
      players[creditorId].cash += amount;
      log = pushLog(log, `${payer.name} 因${reason}向 ${players[creditorId].name} 支付 ¥${amount}。`);
    } else {
      log = pushLog(log, `${payer.name} 支付${reason} ¥${amount}。`);
    }
  } else {
    const paid = Math.max(0, payer.cash);
    payer.cash = 0;
    payer.bankrupt = true;
    payer.jailTurns = 0;
    if (creditorId !== null && !players[creditorId].bankrupt && paid > 0) {
      players[creditorId].cash += paid;
    }
    for (const key of Object.keys(properties)) {
      const idx = Number(key);
      if (properties[idx].owner === payerId) {
        properties[idx] = { owner: null, houses: 0 };
      }
    }
    log = pushLog(log, `${payer.name} 无力支付${reason} ¥${amount}，宣告破产！`);
  }

  return { ...state, players, properties, log };
}

function resolveLanding(state: CtState, diceSum: number): CtState {
  const player = state.players[state.turn];
  if (player.bankrupt) return advanceTurn(state);
  const tile = CT_TILES[player.pos];

  if (tile.kind === 'start') {
    return advanceTurn(state);
  }

  if (tile.kind === 'jail') {
    const players = state.players.map((p, i) => (i === state.turn ? { ...p, jailTurns: 1 } : p));
    const next = {
      ...state,
      players,
      log: pushLog(state.log, `${player.name} 落入禁足亭，下回合需休息 1 轮或交 ¥${CT_JAIL_BAIL} 保释。`),
    };
    return advanceTurn(next);
  }

  if (tile.kind === 'tax') {
    const charged = chargePlayer(state, state.turn, tile.tax ?? 100, null, tile.name);
    return advanceTurn(charged);
  }

  if (tile.kind === 'chance') {
    const [rng1, r1] = nextRng(state.rng);
    const card = CHANCE_CARDS[Math.floor(r1 * CHANCE_CARDS.length)];
    let next: CtState = {
      ...state,
      rng: rng1,
      log: pushLog(state.log, `${player.name} 抽到机会卡：${card.text}。`),
    };
    if (card.kind === 'cash') {
      if (card.value >= 0) {
        next = {
          ...next,
          players: next.players.map((p, i) => (i === next.turn ? { ...p, cash: p.cash + card.value } : p)),
        };
      } else {
        next = chargePlayer(next, next.turn, -card.value, null, '机会卡扣费');
      }
      return advanceTurn(next);
    }
    if (card.kind === 'moveStart') {
      next = {
        ...next,
        players: next.players.map((p, i) => (i === next.turn ? { ...p, pos: 0, cash: p.cash + CT_START_SALARY } : p)),
      };
      return advanceTurn(next);
    }
    if (card.kind === 'jail') {
      next = {
        ...next,
        players: next.players.map((p, i) => (i === next.turn ? { ...p, pos: 10, jailTurns: 1 } : p)),
      };
      return advanceTurn(next);
    }
    if (card.kind === 'repair') {
      let houses = 0;
      for (const prop of Object.values(next.properties)) {
        if (prop.owner === next.turn) houses += prop.houses;
      }
      if (houses > 0) {
        next = chargePlayer(next, next.turn, houses * card.value, null, `${houses} 级建筑维护`);
      }
      return advanceTurn(next);
    }
    if (card.kind === 'moveBack') {
      const newPos = (player.pos - card.value + CT_TILES.length) % CT_TILES.length;
      next = {
        ...next,
        players: next.players.map((p, i) => (i === next.turn ? { ...p, pos: newPos } : p)),
      };
      return resolveLanding(next, diceSum);
    }
    return advanceTurn(next);
  }

  // Purchasable tile: prop / station / utility
  const prop = state.properties[tile.index];
  if (!prop) return advanceTurn(state);

  if (prop.owner === null) {
    const price = tile.price ?? 100;
    if (player.cash >= price) {
      return {
        ...state,
        phase: 'decide',
        pending: { type: 'buy', tileIndex: tile.index, price },
      };
    }
    return advanceTurn({
      ...state,
      log: pushLog(state.log, `${player.name} 资金不足，无法购买 ${tile.name}（¥${price}）。`),
    });
  }

  if (prop.owner === state.turn) {
    if (tile.kind === 'prop' && prop.houses < 3 && tile.buildCost && player.cash >= tile.buildCost) {
      return {
        ...state,
        phase: 'decide',
        pending: { type: 'upgrade', tileIndex: tile.index, cost: tile.buildCost },
      };
    }
    return advanceTurn(state);
  }

  // Opponent's tile -> pay rent
  const rent = calculateRent(state, tile.index, diceSum);
  const charged = chargePlayer(state, state.turn, rent, prop.owner, `${tile.name}租金`);
  return advanceTurn(charged);
}

export function resolveJailChoice(state: CtState, payBail: boolean): CtState {
  if (state.phase !== 'jail' || state.winner !== null) return state;
  const p = state.players[state.turn];
  if (payBail && p.cash >= CT_JAIL_BAIL) {
    const players = state.players.map((pl, i) =>
      i === state.turn ? { ...pl, cash: pl.cash - CT_JAIL_BAIL, jailTurns: 0 } : pl,
    );
    const unlocked: CtState = {
      ...state,
      players,
      phase: 'roll',
      log: pushLog(state.log, `${p.name} 支付保释金 ¥${CT_JAIL_BAIL}，立即恢复行动。`),
    };
    return rollAndMove(unlocked);
  }
  const players = state.players.map((pl, i) =>
    i === state.turn ? { ...pl, jailTurns: Math.max(0, pl.jailTurns - 1) } : pl,
  );
  return advanceTurn({
    ...state,
    players,
    log: pushLog(state.log, `${p.name} 在禁足亭休息一轮，下回合恢复自由。`),
  });
}

export function rollAndMove(state: CtState): CtState {
  if (state.phase !== 'roll' || state.winner !== null) return state;
  const p = state.players[state.turn];
  if (!p || p.bankrupt) return advanceTurn(state);

  const [rng1, r1] = nextRng(state.rng);
  const [rng2, r2] = nextRng(rng1);
  const d1 = Math.floor(r1 * 6) + 1;
  const d2 = Math.floor(r2 * 6) + 1;
  const sum = d1 + d2;
  const rawPos = p.pos + sum;
  const passedStart = rawPos >= CT_TILES.length;
  const newPos = rawPos % CT_TILES.length;

  const players = state.players.map((pl, i) =>
    i === state.turn
      ? { ...pl, pos: newPos, cash: pl.cash + (passedStart ? CT_START_SALARY : 0) }
      : pl,
  );
  const tile = CT_TILES[newPos];
  let log = pushLog(
    state.log,
    `${p.name} 掷出 ${d1}+${d2}=${sum}，抵达「${tile.name}」${passedStart ? `（经过起点领薪 ¥${CT_START_SALARY}）` : ''}。`,
  );

  return resolveLanding(
    {
      ...state,
      players,
      lastDice: [d1, d2],
      rng: rng2,
      log,
    },
    sum,
  );
}

export function resolveDecision(state: CtState, accept: boolean): CtState {
  if (state.phase !== 'decide' || !state.pending || state.winner !== null) return state;
  const p = state.players[state.turn];
  const pending = state.pending;
  const tile = CT_TILES[pending.tileIndex];

  if (!accept) {
    if (pending.type === 'buy') {
      const alive = state.players.map((pl, i) => ({ pl, i })).filter((x) => !x.pl.bankrupt);
      const auction: CtAuction = {
        tileIndex: pending.tileIndex,
        bids: Object.fromEntries(alive.map((x) => [x.i, -1])),
        turn: alive.find((x) => x.i !== state.turn)?.i ?? state.turn,
        highest: 0,
        highestBidder: null,
      };
      return {
        ...state,
        phase: 'auction',
        pending: null,
        auction,
        log: pushLog(state.log, p.name + ' 放弃购买「' + tile.name + '」，进入拍卖。'),
      };
    }
    return advanceTurn({
      ...state,
      pending: null,
      log: pushLog(state.log, p.name + ' 选择放弃加盖 ' + tile.name + '。'),
    });
  }

  if (pending.type === 'buy') {
    if (p.cash < pending.price) return advanceTurn({ ...state, pending: null });
    const players = state.players.map((pl, i) =>
      i === state.turn ? { ...pl, cash: pl.cash - pending.price } : pl,
    );
    const properties = {
      ...state.properties,
      [pending.tileIndex]: { owner: state.turn, houses: 0 },
    };
    return advanceTurn({
      ...state,
      players,
      properties,
      pending: null,
      log: pushLog(state.log, `${p.name} 花费 ¥${pending.price} 买下「${tile.name}」。`),
    });
  }

  // upgrade
  if (p.cash < pending.cost) return advanceTurn({ ...state, pending: null });
  const prevProp = state.properties[pending.tileIndex];
  const nextHouses = Math.min(3, (prevProp?.houses ?? 0) + 1);
  const players = state.players.map((pl, i) =>
    i === state.turn ? { ...pl, cash: pl.cash - pending.cost } : pl,
  );
  const properties = {
    ...state.properties,
    [pending.tileIndex]: { owner: state.turn, houses: nextHouses },
  };
  return advanceTurn({
    ...state,
    players,
    properties,
    pending: null,
    log: pushLog(state.log, `${p.name} 花费 ¥${pending.cost} 将「${tile.name}」升级到 ${nextHouses} 级建筑。`),
  });
}

export function aiStepCityTycoon(state: CtState): CtState {
  if (state.winner !== null) return state;
  const p = state.players[state.turn];
  if (!p || !p.ai) return state;
  if (state.phase === 'jail') {
    return resolveJailChoice(state, p.cash >= CT_JAIL_BAIL + 160);
  }
  if (state.phase === 'roll') {
    return rollAndMove(state);
  }
  if (state.phase === 'decide' && state.pending) {
    const cost = state.pending.type === 'buy' ? state.pending.price : state.pending.cost;
    const reserve = state.pending.type === 'buy' ? 120 : 180;
    const accept = p.cash - cost >= reserve || (state.pending.type === 'buy' && p.cash >= cost && state.round <= 4);
    return resolveDecision(state, accept);
  }
  if (state.phase === 'auction' && state.auction && state.players[state.auction.turn]?.ai) {
    const a = state.auction;
    const bid = Math.min(state.players[a.turn].cash, a.highest + 20);
    const should = bid > a.highest && state.players[a.turn].cash - bid >= 80;
    return bidAuction(state, should ? bid : 0);
  }
  if (state.phase === 'trade' && state.trade && state.players[state.trade.to]?.ai) {
    return resolveTrade(state, state.trade.cash <= 80);
  }
  return state;
}

export function getCityTycoonHint(state: CtState): string {
  if (state.winner !== null) return state.winReason;
  const p = state.players[state.turn];
  if (state.phase === 'jail') {
    return p.cash >= CT_JAIL_BAIL + 180
      ? `建议交 ¥${CT_JAIL_BAIL} 保释金提前脱困，趁早抢占空地。`
      : '现金偏紧，建议选择休息一轮省下保释金。';
  }
  if (state.phase === 'roll') {
    return `轮到 ${p.name} 掷骰前进；注意保留至少 ¥150 现金以应对高额租金或税费。`;
  }
  if (state.phase === 'decide' && state.pending) {
    const tile = CT_TILES[state.pending.tileIndex];
    if (state.pending.type === 'buy') {
      const left = p.cash - state.pending.price;
      const completesGroup =
        tile.group !== undefined &&
        CT_TILES.filter((t) => t.group === tile.group && t.index !== tile.index).every(
          (t) => state.properties[t.index]?.owner === state.turn,
        );
      if (completesGroup && left >= 60) {
        return `强烈建议买下「${tile.name}」，集齐同色组可让整组租金提高 25%！`;
      }
      return left >= 120
        ? `建议买下「${tile.name}」，购后仍留有 ¥${left} 流动资金。`
        : `买下「${tile.name}」后现金只剩 ¥${left}，风险较高，建议慎重或放弃。`;
    }
    const left = p.cash - state.pending.cost;
    return left >= 180
      ? `建议给「${tile.name}」加盖建筑，租金增幅显著且现金充足（剩 ¥${left}）。`
      : `加盖后只剩 ¥${left}，建议先留现金防踩对手高租格。`;
  }
  return '继续推进回合，扩大地产覆盖面。';
}

export function mortgageProperty(state: CtState, tileIndex: number): CtState {
  if (state.winner !== null) return state;
  const p = state.players[state.turn];
  if (!p || state.phase === 'over') return state;
  const prop = state.properties[tileIndex];
  const tile = CT_TILES[tileIndex];
  if (!prop || prop.owner !== state.turn || prop.mortgaged || (prop.houses ?? 0) > 0) return state;
  if (!isPurchasable(tile)) return state;
  const loan = Math.floor((tile.price ?? 0) / 2);
  const players = state.players.map((pl, i) => (i === state.turn ? { ...pl, cash: pl.cash + loan } : pl));
  const properties = { ...state.properties, [tileIndex]: { ...prop, mortgaged: true } };
  return { ...state, players, properties, log: pushLog(state.log, p.name + ' 抵押「' + tile.name + '」获得 ¥' + loan + '。') };
}

export function unmortgageProperty(state: CtState, tileIndex: number): CtState {
  if (state.winner !== null) return state;
  const p = state.players[state.turn];
  if (!p || state.phase === 'over') return state;
  const prop = state.properties[tileIndex];
  const tile = CT_TILES[tileIndex];
  if (!prop || prop.owner !== state.turn || !prop.mortgaged) return state;
  const cost = Math.ceil(((tile.price ?? 0) / 2) * 1.1);
  if (p.cash < cost) return state;
  const players = state.players.map((pl, i) => (i === state.turn ? { ...pl, cash: pl.cash - cost } : pl));
  const properties = { ...state.properties, [tileIndex]: { ...prop, mortgaged: false } };
  return { ...state, players, properties, log: pushLog(state.log, p.name + ' 花费 ¥' + cost + ' 赎回「' + tile.name + '」。') };
}

export function bidAuction(state: CtState, amount: number): CtState {
  if (state.phase !== 'auction' || !state.auction || state.winner !== null) return state;
  const a = state.auction;
  const bidder = state.players[a.turn];
  if (!bidder || bidder.bankrupt) return state;
  const bids = { ...a.bids };
  let highest = a.highest;
  let highestBidder = a.highestBidder;
  if (amount <= 0) bids[a.turn] = 0;
  else {
    const bid = Math.floor(amount);
    if (bid <= highest || bid > bidder.cash) return state;
    bids[a.turn] = bid; highest = bid; highestBidder = a.turn;
  }
  const order = state.players.map((_, i) => i).filter((i) => !state.players[i].bankrupt);
  const idx = order.indexOf(a.turn);
  const nextTurn = order[(idx + 1) % order.length];
  const allActed = order.every((i) => bids[i] !== -1);
  const onlyHighestLeft = highestBidder !== null && order.every((i) => i === highestBidder || bids[i] === 0);
  if (allActed && (highestBidder === null || onlyHighestLeft)) {
    const tile = CT_TILES[a.tileIndex];
    if (highestBidder === null || highest <= 0) {
      return advanceTurn({ ...state, phase: 'roll', auction: null, log: pushLog(state.log, '「' + tile.name + '」流拍，暂无买家。') });
    }
    const players = state.players.map((pl, i) => (i === highestBidder ? { ...pl, cash: pl.cash - highest } : pl));
    const properties = { ...state.properties, [a.tileIndex]: { owner: highestBidder, houses: 0, mortgaged: false } };
    return advanceTurn({ ...state, phase: 'roll', auction: null, players, properties, log: pushLog(state.log, players[highestBidder].name + ' 以 ¥' + highest + ' 竞得「' + tile.name + '」。') });
  }
  return { ...state, auction: { ...a, bids, turn: nextTurn, highest, highestBidder } };
}

export function proposeTrade(state: CtState, offer: CtTradeOffer): CtState {
  if (state.winner !== null || state.phase === 'over' || state.phase === 'auction') return state;
  if (offer.from !== state.turn) return state;
  if (offer.to < 0 || offer.to >= state.players.length || offer.to === offer.from) return state;
  if (state.players[offer.to]?.bankrupt || state.players[offer.from]?.bankrupt) return state;
  return {
    ...state,
    phase: 'trade',
    trade: { from: offer.from, to: offer.to, cash: Math.max(0, Math.floor(offer.cash)), giveTiles: [...offer.giveTiles], wantTiles: [...offer.wantTiles] },
    log: pushLog(state.log, state.players[offer.from].name + ' 向 ' + state.players[offer.to].name + ' 发起交易。'),
  };
}

export function resolveTrade(state: CtState, accept: boolean): CtState {
  if (state.phase !== 'trade' || !state.trade) return state;
  const offer = state.trade;
  if (!accept) {
    return { ...state, phase: state.players[state.turn].jailTurns > 0 ? 'jail' : 'roll', trade: null, log: pushLog(state.log, state.players[offer.to].name + ' 拒绝了交易。') };
  }
  const from = state.players[offer.from];
  if (from.cash < offer.cash) return { ...state, phase: 'roll', trade: null };
  for (const t of offer.giveTiles) { if (state.properties[t]?.owner !== offer.from || (state.properties[t]?.houses ?? 0) > 0) return state; }
  for (const t of offer.wantTiles) { if (state.properties[t]?.owner !== offer.to || (state.properties[t]?.houses ?? 0) > 0) return state; }
  const players = state.players.map((pl, i) => i === offer.from ? { ...pl, cash: pl.cash - offer.cash } : i === offer.to ? { ...pl, cash: pl.cash + offer.cash } : pl);
  const properties = { ...state.properties };
  for (const t of offer.giveTiles) properties[t] = { ...properties[t], owner: offer.to };
  for (const t of offer.wantTiles) properties[t] = { ...properties[t], owner: offer.from };
  return { ...state, players, properties, phase: players[state.turn].jailTurns > 0 ? 'jail' : 'roll', trade: null, log: pushLog(state.log, '交易达成：' + from.name + ' 支付 ¥' + offer.cash + ' 并交换地产。') };
}
export function validateCityTycoonSave(data: unknown): CtState | null {
  if (!isObj(data)) return null;
  if (!oneOf(data.mode, ['ai', 'pass'] as const)) return null;
  if (!isInt(data.targetWealth, 0, 100000)) return null;
  if (!isInt(data.round, 1, 100000)) return null;
  if (!oneOf(data.phase, ['jail', 'roll', 'decide', 'auction', 'trade', 'over'] as const)) return null;
  if (!isStr(data.winReason, 300)) return null;
  if (!isStrArr(data.log, 60)) return null;
  if (!isInt(data.rng, 0, 0xffffffff)) return null;

  if (!isArr(data.players, (item) => {
    if (!isObj(item)) return false;
    return (
      isInt(item.id, 0, 3) &&
      isStr(item.name, 40) &&
      isBool(item.ai) &&
      isStr(item.color, 30) &&
      isInt(item.pos, 0, CT_TILES.length - 1) &&
      isInt(item.cash, 0, 1000000) &&
      isBool(item.bankrupt) &&
      isInt(item.jailTurns, 0, 5)
    );
  }, 4, 2)) return null;

  const players = data.players as CtPlayer[];
  if (!isInt(data.turn, 0, players.length - 1)) return null;
  if (data.winner !== null && !isInt(data.winner, 0, players.length - 1)) return null;

  if (data.lastDice !== null) {
    if (!isArr(data.lastDice, (d) => isInt(d, 1, 6), 2, 2)) return null;
  }

  if (!isObj(data.properties)) return null;
  const propsObj = data.properties as Record<string, unknown>;
  const properties: Record<number, CtPropertyState> = {};
  for (const t of CT_TILES) {
    if (!isPurchasable(t)) continue;
    const entry = propsObj[String(t.index)];
    if (!isObj(entry)) return null;
    if (entry.owner !== null && !isInt(entry.owner, 0, players.length - 1)) return null;
    if (!isInt(entry.houses, 0, 3)) return null;
    if (entry.mortgaged != null && typeof entry.mortgaged !== 'boolean') return null;
    properties[t.index] = {
      owner: entry.owner as number | null,
      houses: entry.houses as number,
      ...(entry.mortgaged === true ? { mortgaged: true } : {}),
    };
  }

  let pending: CtPendingDecision | null = null;
  if (data.pending !== null) {
    if (!isObj(data.pending)) return null;
    if (data.pending.type === 'buy') {
      if (!isInt(data.pending.tileIndex, 0, CT_TILES.length - 1) || !isInt(data.pending.price, 1, 10000)) return null;
      pending = { type: 'buy', tileIndex: data.pending.tileIndex, price: data.pending.price };
    } else if (data.pending.type === 'upgrade') {
      if (!isInt(data.pending.tileIndex, 0, CT_TILES.length - 1) || !isInt(data.pending.cost, 1, 10000)) return null;
      pending = { type: 'upgrade', tileIndex: data.pending.tileIndex, cost: data.pending.cost };
    } else {
      return null;
    }
  }
  if (data.phase === 'decide' && pending === null) return null;

  return {
    mode: data.mode,
    targetWealth: data.targetWealth,
    players,
    properties,
    turn: data.turn,
    round: data.round,
    phase: data.phase,
    lastDice: data.lastDice as [number, number] | null,
    pending,
    auction: null,
    trade: null,
    winner: data.winner as number | null,
    winReason: data.winReason,
    log: data.log as string[],
    rng: data.rng,
  };
}
