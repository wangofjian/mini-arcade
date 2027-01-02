export type LfCardEffect =
  | 'none'
  | 'reveal_boost_other'
  | 'reveal_weaken_enemy'
  | 'reveal_boost_allies'
  | 'ongoing_per_ally'
  | 'ongoing_double_lane'
  | 'ongoing_armor_plus'
  | 'reveal_draw1'
  | 'reveal_bonus_if_ahead'
  | 'ongoing_other_lanes_plus1';

export interface LfCardDef {
  id: string;
  name: string;
  cost: number;
  power: number;
  kind: 'reveal' | 'ongoing' | 'vanilla';
  effect: LfCardEffect;
  desc: string;
}

export interface LfTerrainDef {
  id: string;
  name: string;
  desc: string;
}

export interface LfPlacedCard {
  uid: number;
  defId: string;
  name: string;
  basePower: number;
  bonusPower: number;
  kind: 'reveal' | 'ongoing' | 'vanilla';
  effect: LfCardEffect;
}

export interface LfLane {
  index: number;
  terrain: LfTerrainDef;
  revealed: boolean;
  playerCards: LfPlacedCard[];
  aiCards: LfPlacedCard[];
}

export interface LfState {
  turn: number; // 1..6
  maxTurns: number;
  energy: number;
  maxEnergy: number;
  phase: 'play' | 'over';
  lanes: [LfLane, LfLane, LfLane];
  playerDeck: string[];
  playerHand: Array<{ uid: number; defId: string }>;
  aiDeck: string[];
  aiHand: Array<{ uid: number; defId: string }>;
  winner: 'player' | 'ai' | 'draw' | null;
  nextUid: number;
  log: string[];
}

export const LF_STORAGE_KEY = 'lane-front-match';

export const LF_TERRAINS: LfTerrainDef[] = [
  { id: 'vanguard_hill', name: '锋锐高地', desc: '此战线每张卡牌战力 +2。' },
  { id: 'mirror_citadel', name: '镜光要塞', desc: '此战线双方总战力翻倍。' },
  { id: 'sealed_gate', name: '封禁关隘', desc: '第 4 回合后不可向此战线放牌。' },
  { id: 'mana_spring', name: '灵脉泉眼', desc: '揭示时双方本回合及后续最大能量 +1。' },
  { id: 'echo_shrine', name: '回响祭坛', desc: '在此战线打出【揭示】卡额外 +3 战力。' },
  { id: 'wind_bridge', name: '轻风栈道', desc: '此战线己方若放满 4 张牌，额外 +5 总战力。' },
  { id: 'iron_valley', name: '沉铁峡谷', desc: '此战线【持续】类卡牌额外 +2 战力。' },
  { id: 'frost_marsh', name: '霜寒沼泽', desc: '此战线每张卡牌战力 -1（最低 0）。' },
  { id: 'banner_camp', name: '号令营盘', desc: '首次在此战线放牌时额外抽 1 张牌。' },
  { id: 'duel_arena', name: '角力演武场', desc: '每张高费卡（≥4费）在此战线额外 +3 战力。' },
];

export const LF_CARDS: Record<string, LfCardDef> = {
  scout: { id: 'scout', name: '轻骑斥候', cost: 1, power: 2, kind: 'reveal', effect: 'reveal_draw1', desc: '揭示：抽 1 张牌。' },
  sentry: { id: 'sentry', name: '铁盾哨兵', cost: 1, power: 3, kind: 'vanilla', effect: 'none', desc: '扎实的 1 费前锋。' },
  bannerman: { id: 'bannerman', name: '传令旗手', cost: 2, power: 2, kind: 'reveal', effect: 'reveal_boost_allies', desc: '揭示：本战线其余己方牌 +1 战力。' },
  frostMage: { id: 'frostMage', name: '寒霜术士', cost: 2, power: 2, kind: 'reveal', effect: 'reveal_weaken_enemy', desc: '揭示：本战线所有敌方牌 -1 战力。' },
  vanguard: { id: 'vanguard', name: '重装先锋', cost: 2, power: 4, kind: 'vanilla', effect: 'none', desc: '高性价比 2 费战力。' },
  tactician: { id: 'tactician', name: '军阵参谋', cost: 3, power: 3, kind: 'ongoing', effect: 'ongoing_per_ally', desc: '持续：本战线每有 1 张其他己方牌 +2 战力。' },
  flanker: { id: 'flanker', name: '侧翼增援', cost: 3, power: 3, kind: 'reveal', effect: 'reveal_boost_other', desc: '揭示：相邻战线己方牌各 +2 战力。' },
  duelist: { id: 'duelist', name: '破阵剑豪', cost: 3, power: 4, kind: 'reveal', effect: 'reveal_bonus_if_ahead', desc: '揭示：若此战线己方当前领先，自身 +3 战力。' },
  bastion: { id: 'bastion', name: '光环统帅', cost: 4, power: 4, kind: 'ongoing', effect: 'ongoing_other_lanes_plus1', desc: '持续：另外两条战线己方所有牌 +1 战力。' },
  shieldBear: { id: 'shieldBear', name: '玄甲巨熊', cost: 4, power: 6, kind: 'ongoing', effect: 'ongoing_armor_plus', desc: '持续：若敌方在此战线 ≥2 张牌，自身 +2 战力。' },
  warlord: { id: 'warlord', name: '铁血主将', cost: 5, power: 8, kind: 'vanilla', effect: 'none', desc: '纯粹的 5 费高战力压制。' },
  sovereign: { id: 'sovereign', name: '镜域统御者', cost: 6, power: 6, kind: 'ongoing', effect: 'ongoing_double_lane', desc: '持续：本战线其他己方牌战力各 +2。' },
};

export const LF_DECK_LIST = Object.keys(LF_CARDS);

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function canPlaceInLane(state: LfState, laneIdx: number, side: 'player' | 'ai'): boolean {
  const lane = state.lanes[laneIdx];
  if (!lane) return false;
  const list = side === 'player' ? lane.playerCards : lane.aiCards;
  if (list.length >= 4) return false;
  if (lane.revealed && lane.terrain.id === 'sealed_gate' && state.turn > 4) return false;
  return true;
}

export function computeLanePower(state: LfState, laneIdx: number, side: 'player' | 'ai'): number {
  const lane = state.lanes[laneIdx];
  const mine = side === 'player' ? lane.playerCards : lane.aiCards;
  const opp = side === 'player' ? lane.aiCards : lane.playerCards;

  // 来自其他战线的 ongoing_other_lanes_plus1 光环
  let externalPlus = 0;
  for (let i = 0; i < 3; i++) {
    if (i === laneIdx) continue;
    const otherMine = side === 'player' ? state.lanes[i].playerCards : state.lanes[i].aiCards;
    externalPlus += otherMine.filter((c) => c.effect === 'ongoing_other_lanes_plus1').length;
  }

  const sovereignCount = mine.filter((c) => c.effect === 'ongoing_double_lane').length;
  let sum = 0;

  for (const c of mine) {
    let p = c.basePower + c.bonusPower + externalPlus;
    if (c.effect === 'ongoing_per_ally') {
      p += Math.max(0, mine.length - 1) * 2;
    }
    if (c.effect === 'ongoing_armor_plus' && opp.length >= 2) {
      p += 2;
    }
    if (c.effect !== 'ongoing_double_lane' && sovereignCount > 0) {
      p += sovereignCount * 2;
    }
    if (lane.revealed) {
      if (lane.terrain.id === 'vanguard_hill') p += 2;
      if (lane.terrain.id === 'iron_valley' && c.kind === 'ongoing') p += 2;
      if (lane.terrain.id === 'frost_marsh') p = Math.max(0, p - 1);
      if (lane.terrain.id === 'duel_arena' && LF_CARDS[c.defId].cost >= 4) p += 3;
    }
    sum += Math.max(0, p);
  }

  if (lane.revealed && lane.terrain.id === 'wind_bridge' && mine.length === 4) {
    sum += 5;
  }
  if (lane.revealed && lane.terrain.id === 'mirror_citadel') {
    sum *= 2;
  }
  return sum;
}

function drawLf(deck: string[], hand: Array<{ uid: number; defId: string }>, state: LfState, n = 1) {
  for (let i = 0; i < n; i++) {
    if (deck.length === 0 || hand.length >= 7) break;
    hand.push({ uid: state.nextUid++, defId: deck.pop()! });
  }
}

export function createLfMatch(rng: () => number = Math.random): LfState {
  const terrains = shuffle(LF_TERRAINS, rng).slice(0, 3);
  const pDeck = shuffle(LF_DECK_LIST, rng);
  const aDeck = shuffle(LF_DECK_LIST, rng);

  const state: LfState = {
    turn: 1,
    maxTurns: 6,
    energy: 1,
    maxEnergy: 1,
    phase: 'play',
    lanes: [
      { index: 0, terrain: terrains[0], revealed: true, playerCards: [], aiCards: [] },
      { index: 1, terrain: terrains[1], revealed: false, playerCards: [], aiCards: [] },
      { index: 2, terrain: terrains[2], revealed: false, playerCards: [], aiCards: [] },
    ],
    playerDeck: pDeck,
    playerHand: [],
    aiDeck: aDeck,
    aiHand: [],
    winner: null,
    nextUid: 1,
    log: [`第 1 回合开始！左侧战线揭示为【${terrains[0].name}】。`],
  };

  if (terrains[0].id === 'mana_spring') {
    state.maxEnergy += 1;
    state.energy += 1;
  }

  drawLf(state.playerDeck, state.playerHand, state, 4);
  drawLf(state.aiDeck, state.aiHand, state, 4);
  return state;
}

function applyRevealEffect(
  state: LfState,
  laneIdx: number,
  side: 'player' | 'ai',
  placed: LfPlacedCard,
) {
  const lane = state.lanes[laneIdx];
  const mine = side === 'player' ? lane.playerCards : lane.aiCards;
  const opp = side === 'player' ? lane.aiCards : lane.playerCards;

  if (lane.revealed && lane.terrain.id === 'echo_shrine' && placed.kind === 'reveal') {
    placed.bonusPower += 3;
  }
  if (lane.revealed && lane.terrain.id === 'banner_camp' && mine.length === 1) {
    if (side === 'player') drawLf(state.playerDeck, state.playerHand, state, 1);
    else drawLf(state.aiDeck, state.aiHand, state, 1);
  }

  if (placed.effect === 'reveal_draw1') {
    if (side === 'player') drawLf(state.playerDeck, state.playerHand, state, 1);
    else drawLf(state.aiDeck, state.aiHand, state, 1);
  } else if (placed.effect === 'reveal_boost_allies') {
    for (const c of mine) {
      if (c.uid !== placed.uid) c.bonusPower += 1;
    }
  } else if (placed.effect === 'reveal_weaken_enemy') {
    for (const c of opp) {
      c.bonusPower -= 1;
    }
  } else if (placed.effect === 'reveal_boost_other') {
    for (const adj of [laneIdx - 1, laneIdx + 1]) {
      if (adj >= 0 && adj <= 2) {
        const adjMine = side === 'player' ? state.lanes[adj].playerCards : state.lanes[adj].aiCards;
        for (const c of adjMine) c.bonusPower += 2;
      }
    }
  } else if (placed.effect === 'reveal_bonus_if_ahead') {
    const myP = computeLanePower(state, laneIdx, side);
    const opP = computeLanePower(state, laneIdx, side === 'player' ? 'ai' : 'player');
    if (myP > opP) placed.bonusPower += 3;
  }
}

export function playLfCard(prev: LfState, cardUid: number, laneIdx: number): LfState {
  if (prev.phase !== 'play') return prev;
  if (!canPlaceInLane(prev, laneIdx, 'player')) return prev;
  const idx = prev.playerHand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return prev;
  const def = LF_CARDS[prev.playerHand[idx].defId];
  if (!def || def.cost > prev.energy) return prev;

  const state: LfState = structuredClone(prev);
  const [inst] = state.playerHand.splice(idx, 1);
  state.energy -= def.cost;
  const placed: LfPlacedCard = {
    uid: inst.uid,
    defId: def.id,
    name: def.name,
    basePower: def.power,
    bonusPower: 0,
    kind: def.kind,
    effect: def.effect,
  };
  state.lanes[laneIdx].playerCards.push(placed);
  applyRevealEffect(state, laneIdx, 'player', placed);
  state.log = [`你在第 ${laneIdx + 1} 战线部署【${def.name}】（战力 ${def.power}）。`, ...state.log].slice(0, 30);
  return state;
}

export function endLfTurn(prev: LfState, rng: () => number = Math.random): LfState {
  if (prev.phase !== 'play') return prev;
  const state: LfState = structuredClone(prev);

  // 电脑按能量部署卡牌，优先争夺可赢的战线
  let aiEnergy = state.maxEnergy;
  const sorted = [...state.aiHand]
    .map((c) => ({ c, def: LF_CARDS[c.defId] }))
    .sort((a, b) => b.def.cost - a.def.cost);

  for (const { c, def } of sorted) {
    if (def.cost > aiEnergy) continue;
    const validLanes = [0, 1, 2].filter((li) => canPlaceInLane(state, li, 'ai'));
    if (validLanes.length === 0) break;
    validLanes.sort((a, b) => {
      const diffA = computeLanePower(state, a, 'player') - computeLanePower(state, a, 'ai');
      const diffB = computeLanePower(state, b, 'player') - computeLanePower(state, b, 'ai');
      return Math.abs(diffA) - Math.abs(diffB);
    });
    const pick = validLanes[Math.floor(rng() * Math.min(2, validLanes.length))];
    const hi = state.aiHand.findIndex((h) => h.uid === c.uid);
    if (hi === -1) continue;
    state.aiHand.splice(hi, 1);
    aiEnergy -= def.cost;
    const placed: LfPlacedCard = {
      uid: c.uid,
      defId: def.id,
      name: def.name,
      basePower: def.power,
      bonusPower: 0,
      kind: def.kind,
      effect: def.effect,
    };
    state.lanes[pick].aiCards.push(placed);
    applyRevealEffect(state, pick, 'ai', placed);
    state.log = [`对手在第 ${pick + 1} 战线部署【${def.name}】。`, ...state.log].slice(0, 30);
  }

  if (state.turn >= state.maxTurns) {
    state.phase = 'over';
    let pWins = 0;
    let aWins = 0;
    let pTotal = 0;
    let aTotal = 0;
    for (let i = 0; i < 3; i++) {
      const pp = computeLanePower(state, i, 'player');
      const ap = computeLanePower(state, i, 'ai');
      pTotal += pp;
      aTotal += ap;
      if (pp > ap) pWins++;
      else if (ap > pp) aWins++;
    }
    if (pWins > aWins) state.winner = 'player';
    else if (aWins > pWins) state.winner = 'ai';
    else if (pTotal > aTotal) state.winner = 'player';
    else if (aTotal > pTotal) state.winner = 'ai';
    else state.winner = 'draw';
    state.log = [
      `六回合终局！胜线 ${pWins}:${aWins}（总战力 ${pTotal}:${aTotal}）。`,
      ...state.log,
    ].slice(0, 30);
    return state;
  }

  state.turn += 1;
  const hasSpring = state.lanes.some((l) => l.revealed && l.terrain.id === 'mana_spring');
  if (state.turn === 2 && !state.lanes[1].revealed) {
    state.lanes[1].revealed = true;
    state.log = [`中路战线揭示为【${state.lanes[1].terrain.name}】。`, ...state.log].slice(0, 30);
  } else if (state.turn === 3 && !state.lanes[2].revealed) {
    state.lanes[2].revealed = true;
    state.log = [`右路战线揭示为【${state.lanes[2].terrain.name}】。`, ...state.log].slice(0, 30);
  }
  const hasSpringNow = hasSpring || state.lanes.some((l) => l.revealed && l.terrain.id === 'mana_spring');
  state.maxEnergy = state.turn + (hasSpringNow ? 1 : 0);
  state.energy = state.maxEnergy;

  drawLf(state.playerDeck, state.playerHand, state, 1);
  drawLf(state.aiDeck, state.aiHand, state, 1);
  return state;
}

export function saveLfState(state: LfState): void {
  try {
    localStorage.setItem(LF_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadLfState(): LfState | null {
  try {
    const raw = localStorage.getItem(LF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LfState;
    if (!parsed || !Array.isArray(parsed.lanes) || parsed.lanes.length !== 3) return null;
    return parsed;
  } catch {
    return null;
  }
}
