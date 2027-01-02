export type RbCardKind = 'treasure' | 'victory' | 'action';

export interface RbCardDef {
  id: string;
  name: string;
  kind: RbCardKind;
  cost: number;
  coins?: number;
  vp?: number;
  plusCards?: number;
  plusActions?: number;
  plusBuys?: number;
  plusCoins?: number;
  special?: 'workshop' | 'chapel' | 'militia';
  desc: string;
}

export interface RbPlayer {
  name: string;
  isHuman: boolean;
  drawPile: string[];
  hand: string[];
  inPlay: string[];
  discardPile: string[];
}

export interface RbState {
  players: [RbPlayer, RbPlayer]; // 0 = human, 1 = ai
  supply: Record<string, number>;
  turn: 0 | 1;
  round: number;
  actions: number;
  buys: number;
  coins: number;
  pending: null | { type: 'workshop' } | { type: 'chapel'; left: number };
  phase: 'play' | 'over';
  winner: 0 | 1 | 'draw' | null;
  log: string[];
}

export const RB_STORAGE_KEY = 'realm-builder-match';

export const RB_CARDS: Record<string, RbCardDef> = {
  copper: { id: 'copper', name: '铜币', kind: 'treasure', cost: 0, coins: 1, desc: '提供 1 金币。' },
  silver: { id: 'silver', name: '银币', kind: 'treasure', cost: 3, coins: 2, desc: '提供 2 金币。' },
  gold: { id: 'gold', name: '金币', kind: 'treasure', cost: 6, coins: 3, desc: '提供 3 金币。' },
  estate: { id: 'estate', name: '庄园', kind: 'victory', cost: 2, vp: 1, desc: '终局提供 1 分。' },
  duchy: { id: 'duchy', name: '公国', kind: 'victory', cost: 5, vp: 3, desc: '终局提供 3 分。' },
  crown: { id: 'crown', name: '王冠', kind: 'victory', cost: 8, vp: 6, desc: '终局提供 6 分。' },
  village: { id: 'village', name: '村庄', kind: 'action', cost: 3, plusCards: 1, plusActions: 2, desc: '+1 牌，+2 行动。' },
  smithy: { id: 'smithy', name: '铁匠铺', kind: 'action', cost: 4, plusCards: 3, desc: '+3 牌。' },
  market: { id: 'market', name: '集市', kind: 'action', cost: 5, plusCards: 1, plusActions: 1, plusBuys: 1, plusCoins: 1, desc: '+1 牌，+1 行动，+1 购买，+1 币。' },
  workshop: { id: 'workshop', name: '作坊', kind: 'action', cost: 3, special: 'workshop', desc: '免费获得 1 张费用 ≤4 的供应牌。' },
  chapel: { id: 'chapel', name: '礼拜堂', kind: 'action', cost: 2, special: 'chapel', desc: '移除手中最多 4 张牌，精简牌库。' },
  militia: { id: 'militia', name: '民兵', kind: 'action', cost: 4, plusCoins: 2, special: 'militia', desc: '+2 币，令对手弃手牌至 3 张。' },
  laboratory: { id: 'laboratory', name: '实验室', kind: 'action', cost: 5, plusCards: 2, plusActions: 1, desc: '+2 牌，+1 行动。' },
  festival: { id: 'festival', name: '节庆', kind: 'action', cost: 5, plusActions: 2, plusBuys: 1, plusCoins: 2, desc: '+2 行动，+1 购买，+2 币。' },
};

export const RB_SUPPLY_ORDER: string[] = [
  'copper', 'silver', 'gold',
  'estate', 'duchy', 'crown',
  'chapel', 'village', 'workshop', 'smithy', 'militia', 'market', 'laboratory', 'festival',
];

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function drawRb(player: RbPlayer, count: number, rng: () => number) {
  for (let i = 0; i < count; i++) {
    if (player.drawPile.length === 0) {
      if (player.discardPile.length === 0) break;
      player.drawPile = shuffle(player.discardPile, rng);
      player.discardPile = [];
    }
    const card = player.drawPile.pop();
    if (card) player.hand.push(card);
  }
}

export function countPlayerVp(player: RbPlayer): number {
  const all = [...player.drawPile, ...player.hand, ...player.inPlay, ...player.discardPile];
  return all.reduce((sum, id) => sum + (RB_CARDS[id]?.vp ?? 0), 0);
}

export function countEmptyPiles(supply: Record<string, number>): number {
  return Object.values(supply).filter((v) => v <= 0).length;
}

export function isRbGameOver(supply: Record<string, number>): boolean {
  return (supply.crown ?? 0) <= 0 || countEmptyPiles(supply) >= 3;
}

export function createRbMatch(rng: () => number = Math.random): RbState {
  const starter = (): string[] => [
    'copper', 'copper', 'copper', 'copper', 'copper', 'copper', 'copper',
    'estate', 'estate', 'estate',
  ];

  const human: RbPlayer = {
    name: '你',
    isHuman: true,
    drawPile: shuffle(starter(), rng),
    hand: [],
    inPlay: [],
    discardPile: [],
  };
  const ai: RbPlayer = {
    name: '电脑领主',
    isHuman: false,
    drawPile: shuffle(starter(), rng),
    hand: [],
    inPlay: [],
    discardPile: [],
  };

  drawRb(human, 5, rng);
  drawRb(ai, 5, rng);

  return {
    players: [human, ai],
    supply: {
      copper: 30,
      silver: 20,
      gold: 16,
      estate: 8,
      duchy: 8,
      crown: 8,
      chapel: 8,
      village: 8,
      workshop: 8,
      smithy: 8,
      militia: 8,
      market: 8,
      laboratory: 8,
      festival: 8,
    },
    turn: 0,
    round: 1,
    actions: 1,
    buys: 1,
    coins: 0,
    pending: null,
    phase: 'play',
    winner: null,
    log: ['皇舆争霸开局！初始 7 铜币 + 3 庄园，抢购王冠或扩充引擎。'],
  };
}

function finalizeIfOver(state: RbState) {
  if (!isRbGameOver(state.supply)) return;
  state.phase = 'over';
  const myVp = countPlayerVp(state.players[0]);
  const aiVp = countPlayerVp(state.players[1]);
  state.winner = myVp > aiVp ? 0 : aiVp > myVp ? 1 : 'draw';
  state.log = [`供应区触发终局！最终得分：你 ${myVp} 分 vs 电脑 ${aiVp} 分。`, ...state.log].slice(0, 35);
}

export function playAllTreasures(prev: RbState): RbState {
  if (prev.phase !== 'play' || prev.pending) return prev;
  const state: RbState = structuredClone(prev);
  const p = state.players[state.turn];
  let gained = 0;
  const keep: string[] = [];
  for (const id of p.hand) {
    const def = RB_CARDS[id];
    if (def?.kind === 'treasure') {
      p.inPlay.push(id);
      gained += def.coins ?? 0;
    } else {
      keep.push(id);
    }
  }
  if (gained === 0) return prev;
  p.hand = keep;
  state.coins += gained;
  state.log = [`${p.name}打出全部财宝，获得 +${gained} 金币。`, ...state.log].slice(0, 35);
  return state;
}

export function playRbCard(
  prev: RbState,
  handIndex: number,
  rng: () => number = Math.random,
): RbState {
  if (prev.phase !== 'play' || prev.pending) return prev;
  const cur = prev.players[prev.turn];
  const cardId = cur.hand[handIndex];
  const def = cardId ? RB_CARDS[cardId] : undefined;
  if (!def) return prev;

  const state: RbState = structuredClone(prev);
  const p = state.players[state.turn];
  const opp = state.players[state.turn === 0 ? 1 : 0];

  if (def.kind === 'treasure') {
    p.hand.splice(handIndex, 1);
    p.inPlay.push(cardId);
    state.coins += def.coins ?? 0;
    return state;
  }

  if (def.kind !== 'action' || state.actions <= 0) return prev;

  p.hand.splice(handIndex, 1);
  p.inPlay.push(cardId);
  state.actions -= 1;

  if (def.plusCards) drawRb(p, def.plusCards, rng);
  if (def.plusActions) state.actions += def.plusActions;
  if (def.plusBuys) state.buys += def.plusBuys;
  if (def.plusCoins) state.coins += def.plusCoins;

  state.log = [`${p.name}打出【${def.name}】。`, ...state.log].slice(0, 35);

  if (def.special === 'militia') {
    while (opp.hand.length > 3) {
      // 优先弃分数牌，再弃铜币
      const vi = opp.hand.findIndex((id) => RB_CARDS[id].kind === 'victory');
      const ci = opp.hand.findIndex((id) => id === 'copper');
      const dropIdx = vi !== -1 ? vi : ci !== -1 ? ci : opp.hand.length - 1;
      const [dropped] = opp.hand.splice(dropIdx, 1);
      opp.discardPile.push(dropped);
    }
    state.log = [`【民兵】迫使${opp.name}弃牌至 ${opp.hand.length} 张。`, ...state.log].slice(0, 35);
  } else if (def.special === 'workshop') {
    if (p.isHuman) {
      state.pending = { type: 'workshop' };
    } else {
      const target = ['smithy', 'militia', 'silver', 'village', 'estate'].find(
        (id) => (state.supply[id] ?? 0) > 0,
      );
      if (target) {
        state.supply[target] -= 1;
        p.discardPile.push(target);
        state.log = [`电脑通过【作坊】免费获得【${RB_CARDS[target].name}】。`, ...state.log].slice(0, 35);
      }
    }
  } else if (def.special === 'chapel') {
    if (p.isHuman) {
      state.pending = { type: 'chapel', left: 4 };
    } else {
      let trashed = 0;
      for (let i = p.hand.length - 1; i >= 0 && trashed < 4; i--) {
        if (p.hand[i] === 'estate' || p.hand[i] === 'copper') {
          p.hand.splice(i, 1);
          trashed++;
        }
      }
    }
  }

  return state;
}

export function resolveWorkshopGain(prev: RbState, cardId: string): RbState {
  if (prev.pending?.type !== 'workshop') return prev;
  const def = RB_CARDS[cardId];
  if (!def || def.cost > 4 || (prev.supply[cardId] ?? 0) <= 0) return prev;
  const state: RbState = structuredClone(prev);
  state.supply[cardId] -= 1;
  state.players[state.turn].discardPile.push(cardId);
  state.pending = null;
  state.log = [`通过【作坊】免费获得【${def.name}】。`, ...state.log].slice(0, 35);
  finalizeIfOver(state);
  return state;
}

export function resolveChapelTrash(prev: RbState, handIndex: number | null): RbState {
  if (prev.pending?.type !== 'chapel') return prev;
  const state: RbState = structuredClone(prev);
  if (handIndex === null) {
    state.pending = null;
    return state;
  }
  const p = state.players[state.turn];
  if (handIndex < 0 || handIndex >= p.hand.length) return prev;
  const [trashed] = p.hand.splice(handIndex, 1);
  state.log = [`在【礼拜堂】移除了【${RB_CARDS[trashed].name}】。`, ...state.log].slice(0, 35);
  const left = prev.pending.left - 1;
  state.pending = left > 0 && p.hand.length > 0 ? { type: 'chapel', left } : null;
  return state;
}

export function buyRbCard(prev: RbState, cardId: string): RbState {
  if (prev.phase !== 'play' || prev.pending) return prev;
  const def = RB_CARDS[cardId];
  if (!def || prev.buys <= 0 || prev.coins < def.cost || (prev.supply[cardId] ?? 0) <= 0) {
    return prev;
  }
  const state: RbState = structuredClone(prev);
  state.coins -= def.cost;
  state.buys -= 1;
  state.supply[cardId] -= 1;
  const p = state.players[state.turn];
  p.discardPile.push(cardId);
  state.log = [`${p.name}花费 ${def.cost} 币购买了【${def.name}】。`, ...state.log].slice(0, 35);
  finalizeIfOver(state);
  return state;
}

export function endRbTurn(prev: RbState, rng: () => number = Math.random): RbState {
  if (prev.phase !== 'play') return prev;
  const state: RbState = structuredClone(prev);
  state.pending = null;
  const p = state.players[state.turn];
  p.discardPile.push(...p.hand, ...p.inPlay);
  p.hand = [];
  p.inPlay = [];
  drawRb(p, 5, rng);

  finalizeIfOver(state);
  if (state.phase === 'over') return state;

  state.turn = state.turn === 0 ? 1 : 0;
  if (state.turn === 0) state.round += 1;
  state.actions = 1;
  state.buys = 1;
  state.coins = 0;
  return state;
}

export function runAiRbTurn(prev: RbState, rng: () => number = Math.random): RbState {
  if (prev.phase !== 'play' || prev.turn !== 1) return prev;
  let state = prev;

  // 1. 行动阶段
  let guard = 0;
  while (state.actions > 0 && guard < 8) {
    guard++;
    const ai = state.players[1];
    const actIdx = ai.hand.findIndex((id) => RB_CARDS[id].kind === 'action');
    if (actIdx === -1) break;
    state = playRbCard(state, actIdx, rng);
  }

  // 2. 打出全部财宝
  state = playAllTreasures(state);

  // 3. 购买策略
  while (state.buys > 0 && state.phase === 'play') {
    const c = state.coins;
    const crownLow = (state.supply.crown ?? 0) <= 4;
    const wishlist =
      c >= 8
        ? ['crown', 'gold']
        : c >= 6
          ? ['gold', 'duchy', 'laboratory', 'market']
          : c >= 5
            ? crownLow
              ? ['duchy', 'laboratory', 'market', 'festival']
              : ['laboratory', 'market', 'festival', 'duchy']
            : c >= 4
              ? ['smithy', 'militia', 'silver']
              : c >= 3
                ? ['silver', 'village', 'workshop']
                : c >= 2 && crownLow
                  ? ['estate']
                  : [];
    const pick = wishlist.find((id) => (state.supply[id] ?? 0) > 0 && RB_CARDS[id].cost <= c);
    if (!pick) break;
    state = buyRbCard(state, pick);
  }

  return endRbTurn(state, rng);
}

export function saveRbState(state: RbState): void {
  try {
    localStorage.setItem(RB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadRbState(): RbState | null {
  try {
    const raw = localStorage.getItem(RB_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RbState;
    if (!parsed || !Array.isArray(parsed.players) || !parsed.supply) return null;
    return parsed;
  } catch {
    return null;
  }
}
