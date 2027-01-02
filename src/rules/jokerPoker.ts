export type JpSuit = 'S' | 'H' | 'C' | 'D';
export type JpHandType =
  | 'high_card'
  | 'pair'
  | 'two_pair'
  | 'three_kind'
  | 'straight'
  | 'flush'
  | 'full_house'
  | 'four_kind'
  | 'straight_flush';

export interface JpCard {
  id: number;
  suit: JpSuit;
  rank: number; // 2..14 (14=A)
}

export interface JpCharmDef {
  id: string;
  name: string;
  price: number;
  rarity: 'common' | 'uncommon' | 'rare';
  desc: string;
}

export interface JpStageSpec {
  stage: number;
  name: string;
  target: number;
  rewardGold: number;
  constraint?: 'no_spade_chips' | 'max_four_cards' | 'fewer_hands';
  constraintDesc?: string;
}

export interface JpHandLevel {
  level: number;
  chips: number;
  mult: number;
}

export interface JpScoreBreakdown {
  handType: JpHandType;
  handName: string;
  chips: number;
  mult: number;
  total: number;
  notes: string[];
}

export interface JpShopItem {
  kind: 'charm' | 'scroll';
  id: string; // charm id or handType
  name: string;
  desc: string;
  price: number;
  sold: boolean;
}

export interface JpState {
  stage: number; // 1..8
  phase: 'play' | 'shop' | 'victory' | 'defeat';
  score: number;
  gold: number;
  handsLeft: number;
  discardsLeft: number;
  deck: JpCard[];
  hand: JpCard[];
  discard: JpCard[];
  charms: string[]; // max 5
  handLevels: Record<JpHandType, JpHandLevel>;
  shopItems: JpShopItem[];
  rerollCost: number;
  lastBreakdown: JpScoreBreakdown | null;
  log: string[];
}

export const JP_STORAGE_KEY = 'joker-poker-match';

export const JP_STAGES: JpStageSpec[] = [
  { stage: 1, name: '初试小盲', target: 280, rewardGold: 5 },
  { stage: 2, name: '双倍中盲', target: 520, rewardGold: 6 },
  { stage: 3, name: '鎏金大盲', target: 900, rewardGold: 7 },
  {
    stage: 4,
    name: '玄铁考验',
    target: 1450,
    rewardGold: 9,
    constraint: 'no_spade_chips',
    constraintDesc: '关底限制：黑桃牌不计入牌面筹码。',
  },
  { stage: 5, name: '赤焰进阶', target: 2300, rewardGold: 8 },
  {
    stage: 6,
    name: '窄手考验',
    target: 3400,
    rewardGold: 10,
    constraint: 'max_four_cards',
    constraintDesc: '关底限制：每次最多选择 4 张牌打出。',
  },
  { stage: 7, name: '紫霄高盲', target: 5000, rewardGold: 10 },
  {
    stage: 8,
    name: '终局金殿',
    target: 7500,
    rewardGold: 15,
    constraint: 'fewer_hands',
    constraintDesc: '终局限制：本关出牌次数 -1（共 3 次出牌）。',
  },
];

export const JP_HAND_NAMES: Record<JpHandType, string> = {
  high_card: '高牌',
  pair: '一对',
  two_pair: '两对',
  three_kind: '三条',
  straight: '顺子',
  flush: '同花',
  full_house: '葫芦',
  four_kind: '四条',
  straight_flush: '同花顺',
};

export const JP_BASE_HANDS: Record<JpHandType, { chips: number; mult: number; addChips: number; addMult: number }> = {
  high_card: { chips: 10, mult: 1, addChips: 15, addMult: 1 },
  pair: { chips: 20, mult: 2, addChips: 20, addMult: 1 },
  two_pair: { chips: 35, mult: 3, addChips: 25, addMult: 2 },
  three_kind: { chips: 45, mult: 3, addChips: 30, addMult: 2 },
  straight: { chips: 50, mult: 4, addChips: 35, addMult: 3 },
  flush: { chips: 55, mult: 4, addChips: 35, addMult: 3 },
  full_house: { chips: 65, mult: 5, addChips: 40, addMult: 3 },
  four_kind: { chips: 85, mult: 7, addChips: 45, addMult: 4 },
  straight_flush: { chips: 120, mult: 9, addChips: 60, addMult: 5 },
};

export const JP_CHARMS: JpCharmDef[] = [
  { id: 'copper-abacus', name: '铜算盘', price: 4, rarity: 'common', desc: '每次出牌 +40 筹码。' },
  { id: 'crimson-fan', name: '绯红折扇', price: 5, rarity: 'common', desc: '每张红桃/方块计分牌 +3 倍率。' },
  { id: 'ink-fan', name: '玄墨折扇', price: 5, rarity: 'common', desc: '每张黑桃/梅花计分牌 +3 倍率。' },
  { id: 'pair-bell', name: '双响铃', price: 5, rarity: 'common', desc: '牌型含对子/两对/葫芦时，+8 倍率。' },
  { id: 'straight-scroll', name: '连珠图', price: 6, rarity: 'uncommon', desc: '打出顺子或同花顺时，+12 倍率。' },
  { id: 'flush-jade', name: '一色玉', price: 6, rarity: 'uncommon', desc: '打出同花或同花顺时，+12 倍率。' },
  { id: 'royal-seal', name: '王爵印', price: 6, rarity: 'uncommon', desc: '每张 J/Q/K/A 计分牌 +25 筹码且 +2 倍率。' },
  { id: 'frugal-pouch', name: '节俭锦囊', price: 5, rarity: 'common', desc: '每剩余 1 次弃牌机会，+4 倍率。' },
  { id: 'last-stand', name: '背水一掷', price: 7, rarity: 'uncommon', desc: '最后一次出牌时，总倍率 ×2。' },
  { id: 'prism-lens', name: '棱镜奇牌', price: 8, rarity: 'rare', desc: '每次出牌总倍率 ×1.5（向下取整）。' },
  { id: 'twin-mirror', name: '双生铜镜', price: 9, rarity: 'rare', desc: '打出 5 张牌时，总倍率 ×1.8。' },
  { id: 'gold-scale', name: '金秤砣', price: 7, rarity: 'uncommon', desc: '每持有 5 金币，+15 筹码且 +1 倍率。' },
  { id: 'even-drum', name: '偶律鼓', price: 5, rarity: 'common', desc: '每张偶数牌（2/4/6/8/10）+20 筹码。' },
  { id: 'triple-crown', name: '三联冕', price: 8, rarity: 'rare', desc: '打出三条/葫芦/四条时，总倍率 ×2。' },
];

export const JP_CHARM_MAP: Record<string, JpCharmDef> = Object.fromEntries(
  JP_CHARMS.map((c) => [c.id, c]),
);

export function rankLabel(rank: number): string {
  if (rank === 14) return 'A';
  if (rank === 13) return 'K';
  if (rank === 12) return 'Q';
  if (rank === 11) return 'J';
  return String(rank);
}

export function suitLabel(suit: JpSuit): string {
  return suit === 'S' ? '♠' : suit === 'H' ? '♥' : suit === 'C' ? '♣' : '♦';
}

export function cardChipValue(rank: number): number {
  if (rank === 14) return 11;
  if (rank >= 11) return 10;
  return rank;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildJpDeck(rng: () => number = Math.random): JpCard[] {
  const suits: JpSuit[] = ['S', 'H', 'C', 'D'];
  const cards: JpCard[] = [];
  let id = 1;
  for (const suit of suits) {
    for (let rank = 2; rank <= 14; rank++) {
      cards.push({ id: id++, suit, rank });
    }
  }
  return shuffle(cards, rng);
}

export function classifyPokerHand(cards: JpCard[]): JpHandType {
  if (cards.length === 0) return 'high_card';
  const counts = new Map<number, number>();
  for (const c of cards) {
    counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
  }
  const freqs = [...counts.values()].sort((a, b) => b - a);
  const isFlush = cards.length === 5 && cards.every((c) => c.suit === cards[0].suit);
  let isStraight = false;
  if (cards.length === 5 && counts.size === 5) {
    const sorted = cards.map((c) => c.rank).sort((a, b) => a - b);
    if (sorted[4] - sorted[0] === 4) isStraight = true;
    if (sorted.join(',') === '2,3,4,5,14') isStraight = true;
  }
  if (isFlush && isStraight) return 'straight_flush';
  if (freqs[0] === 4) return 'four_kind';
  if (freqs[0] === 3 && freqs[1] === 2) return 'full_house';
  if (isFlush) return 'flush';
  if (isStraight) return 'straight';
  if (freqs[0] === 3) return 'three_kind';
  if (freqs[0] === 2 && freqs[1] === 2) return 'two_pair';
  if (freqs[0] === 2) return 'pair';
  return 'high_card';
}

export function evaluateJpPlay(state: JpState, selected: JpCard[]): JpScoreBreakdown {
  const handType = classifyPokerHand(selected);
  const lv = state.handLevels[handType];
  const spec = JP_STAGES[state.stage - 1];
  let chips = lv.chips;
  let mult = lv.mult;
  const notes: string[] = [`${JP_HAND_NAMES[handType]} Lv.${lv.level}（${lv.chips}×${lv.mult}）`];

  for (const c of selected) {
    if (spec?.constraint === 'no_spade_chips' && c.suit === 'S') {
      continue;
    }
    chips += cardChipValue(c.rank);
  }

  for (const cid of state.charms) {
    if (cid === 'copper-abacus') {
      chips += 40;
      notes.push('铜算盘 +40筹');
    } else if (cid === 'crimson-fan') {
      const n = selected.filter((c) => c.suit === 'H' || c.suit === 'D').length;
      if (n > 0) {
        mult += n * 3;
        notes.push(`绯红折扇 +${n * 3}倍`);
      }
    } else if (cid === 'ink-fan') {
      const n = selected.filter((c) => c.suit === 'S' || c.suit === 'C').length;
      if (n > 0) {
        mult += n * 3;
        notes.push(`玄墨折扇 +${n * 3}倍`);
      }
    } else if (cid === 'pair-bell' && (handType === 'pair' || handType === 'two_pair' || handType === 'full_house')) {
      mult += 8;
      notes.push('双响铃 +8倍');
    } else if (cid === 'straight-scroll' && (handType === 'straight' || handType === 'straight_flush')) {
      mult += 12;
      notes.push('连珠图 +12倍');
    } else if (cid === 'flush-jade' && (handType === 'flush' || handType === 'straight_flush')) {
      mult += 12;
      notes.push('一色玉 +12倍');
    } else if (cid === 'royal-seal') {
      const n = selected.filter((c) => c.rank >= 11).length;
      if (n > 0) {
        chips += n * 25;
        mult += n * 2;
        notes.push(`王爵印 +${n * 25}筹 +${n * 2}倍`);
      }
    } else if (cid === 'frugal-pouch' && state.discardsLeft > 0) {
      mult += state.discardsLeft * 4;
      notes.push(`节俭锦囊 +${state.discardsLeft * 4}倍`);
    } else if (cid === 'gold-scale' && state.gold >= 5) {
      const steps = Math.floor(state.gold / 5);
      chips += steps * 15;
      mult += steps;
      notes.push(`金秤砣 +${steps * 15}筹 +${steps}倍`);
    } else if (cid === 'even-drum') {
      const n = selected.filter((c) => c.rank <= 10 && c.rank % 2 === 0).length;
      if (n > 0) {
        chips += n * 20;
        notes.push(`偶律鼓 +${n * 20}筹`);
      }
    } else if (cid === 'last-stand' && state.handsLeft === 1) {
      mult = Math.floor(mult * 2);
      notes.push('背水一掷 ×2倍');
    } else if (cid === 'prism-lens') {
      mult = Math.max(mult + 1, Math.floor(mult * 1.5));
      notes.push('棱镜奇牌 ×1.5倍');
    } else if (cid === 'twin-mirror' && selected.length === 5) {
      mult = Math.max(mult + 1, Math.floor(mult * 1.8));
      notes.push('双生铜镜 ×1.8倍');
    } else if (cid === 'triple-crown' && (handType === 'three_kind' || handType === 'full_house' || handType === 'four_kind')) {
      mult = Math.floor(mult * 2);
      notes.push('三联冕 ×2倍');
    }
  }

  return {
    handType,
    handName: JP_HAND_NAMES[handType],
    chips,
    mult,
    total: chips * mult,
    notes,
  };
}

function drawUpToEight(state: JpState) {
  while (state.hand.length < 8 && state.deck.length > 0) {
    state.hand.push(state.deck.pop()!);
  }
  state.hand.sort((a, b) => b.rank - a.rank || a.suit.localeCompare(b.suit));
}

function buildShopItems(charmsOwned: string[], rng: () => number): JpShopItem[] {
  const owned = new Set(charmsOwned);
  const availCharms = shuffle(
    JP_CHARMS.filter((c) => !owned.has(c.id)),
    rng,
  ).slice(0, 3);
  const scrollTypes = shuffle(Object.keys(JP_HAND_NAMES) as JpHandType[], rng).slice(0, 2);
  return [
    ...availCharms.map((c) => ({
      kind: 'charm' as const,
      id: c.id,
      name: c.name,
      desc: c.desc,
      price: c.price,
      sold: false,
    })),
    ...scrollTypes.map((ht) => ({
      kind: 'scroll' as const,
      id: ht,
      name: `${JP_HAND_NAMES[ht]}秘卷`,
      desc: `永久提升【${JP_HAND_NAMES[ht]}】基础筹码 +${JP_BASE_HANDS[ht].addChips}、倍率 +${JP_BASE_HANDS[ht].addMult}。`,
      price: 4,
      sold: false,
    })),
  ];
}

function startJpStage(state: JpState, stage: number, rng: () => number) {
  const spec = JP_STAGES[stage - 1];
  state.stage = stage;
  state.phase = 'play';
  state.score = 0;
  state.handsLeft = spec.constraint === 'fewer_hands' ? 3 : 4;
  state.discardsLeft = 3;
  state.deck = buildJpDeck(rng);
  state.hand = [];
  state.discard = [];
  state.lastBreakdown = null;
  drawUpToEight(state);
  state.log = [`第 ${stage} 关【${spec.name}】开始，目标分 ${spec.target}。`, ...state.log].slice(0, 30);
}

export function createJpRun(rng: () => number = Math.random): JpState {
  const handLevels = {} as Record<JpHandType, JpHandLevel>;
  for (const ht of Object.keys(JP_BASE_HANDS) as JpHandType[]) {
    handLevels[ht] = { level: 1, chips: JP_BASE_HANDS[ht].chips, mult: JP_BASE_HANDS[ht].mult };
  }
  const state: JpState = {
    stage: 1,
    phase: 'play',
    score: 0,
    gold: 4,
    handsLeft: 4,
    discardsLeft: 3,
    deck: [],
    hand: [],
    discard: [],
    charms: [],
    handLevels,
    shopItems: [],
    rerollCost: 3,
    lastBreakdown: null,
    log: [],
  };
  startJpStage(state, 1, rng);
  return state;
}

export function playJpCards(
  prev: JpState,
  cardIds: number[],
  rng: () => number = Math.random,
): JpState {
  if (prev.phase !== 'play' || prev.handsLeft <= 0) return prev;
  const spec = JP_STAGES[prev.stage - 1];
  const maxSel = spec.constraint === 'max_four_cards' ? 4 : 5;
  if (cardIds.length < 1 || cardIds.length > maxSel) return prev;

  const state: JpState = structuredClone(prev);
  const selected = state.hand.filter((c) => cardIds.includes(c.id));
  if (selected.length !== cardIds.length) return prev;

  const breakdown = evaluateJpPlay(state, selected);
  state.score += breakdown.total;
  state.handsLeft -= 1;
  state.lastBreakdown = breakdown;
  state.hand = state.hand.filter((c) => !cardIds.includes(c.id));
  state.discard.push(...selected);
  state.log = [
    `打出【${breakdown.handName}】：${breakdown.chips} × ${breakdown.mult} = ${breakdown.total} 分。`,
    ...state.log,
  ].slice(0, 30);

  if (state.score >= spec.target) {
    if (state.stage >= JP_STAGES.length) {
      state.phase = 'victory';
      state.log = ['八关全破！倍率构筑大捷！', ...state.log].slice(0, 30);
      return state;
    }
    const interest = Math.min(5, Math.floor(state.gold / 5));
    const bonus = spec.rewardGold + state.handsLeft + interest;
    state.gold += bonus;
    state.phase = 'shop';
    state.rerollCost = 3;
    state.shopItems = buildShopItems(state.charms, rng);
    state.log = [
      `通过第 ${state.stage} 关！获得 ${bonus} 金币（基础 ${spec.rewardGold} + 余手 ${state.handsLeft} + 利息 ${interest}）。`,
      ...state.log,
    ].slice(0, 30);
    return state;
  }

  if (state.handsLeft <= 0) {
    state.phase = 'defeat';
    state.log = [`未达目标分 ${spec.target}，本局止步第 ${state.stage} 关。`, ...state.log].slice(0, 30);
    return state;
  }

  drawUpToEight(state);
  return state;
}

export function discardJpCards(prev: JpState, cardIds: number[]): JpState {
  if (prev.phase !== 'play' || prev.discardsLeft <= 0 || cardIds.length < 1 || cardIds.length > 5) {
    return prev;
  }
  const state: JpState = structuredClone(prev);
  const dropped = state.hand.filter((c) => cardIds.includes(c.id));
  if (dropped.length === 0) return prev;
  state.hand = state.hand.filter((c) => !cardIds.includes(c.id));
  state.discard.push(...dropped);
  state.discardsLeft -= 1;
  drawUpToEight(state);
  state.log = [`弃掉 ${dropped.length} 张牌并补满手牌。`, ...state.log].slice(0, 30);
  return state;
}

export function buyJpShopItem(prev: JpState, index: number): JpState {
  if (prev.phase !== 'shop') return prev;
  const item = prev.shopItems[index];
  if (!item || item.sold || prev.gold < item.price) return prev;
  if (item.kind === 'charm' && prev.charms.length >= 5) return prev;
  const state: JpState = structuredClone(prev);
  state.gold -= item.price;
  state.shopItems[index].sold = true;
  if (item.kind === 'charm') {
    state.charms.push(item.id);
    state.log = [`购入奇牌【${item.name}】。`, ...state.log].slice(0, 30);
  } else {
    const ht = item.id as JpHandType;
    const lv = state.handLevels[ht];
    lv.level += 1;
    lv.chips += JP_BASE_HANDS[ht].addChips;
    lv.mult += JP_BASE_HANDS[ht].addMult;
    state.log = [`研读【${item.name}】，升级至 Lv.${lv.level}。`, ...state.log].slice(0, 30);
  }
  return state;
}

export function sellJpCharm(prev: JpState, charmIndex: number): JpState {
  if (charmIndex < 0 || charmIndex >= prev.charms.length) return prev;
  const state: JpState = structuredClone(prev);
  const [cid] = state.charms.splice(charmIndex, 1);
  const def = JP_CHARM_MAP[cid];
  const refund = Math.max(2, Math.floor((def?.price ?? 4) / 2));
  state.gold += refund;
  state.log = [`出售奇牌【${def?.name ?? cid}】，收回 ${refund} 金币。`, ...state.log].slice(0, 30);
  return state;
}

export function rerollJpShop(prev: JpState, rng: () => number = Math.random): JpState {
  if (prev.phase !== 'shop' || prev.gold < prev.rerollCost) return prev;
  const state: JpState = structuredClone(prev);
  state.gold -= state.rerollCost;
  state.rerollCost += 1;
  state.shopItems = buildShopItems(state.charms, rng);
  return state;
}

export function nextJpStage(prev: JpState, rng: () => number = Math.random): JpState {
  if (prev.phase !== 'shop') return prev;
  const state: JpState = structuredClone(prev);
  startJpStage(state, state.stage + 1, rng);
  return state;
}

export function saveJpState(state: JpState): void {
  try {
    localStorage.setItem(JP_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadJpState(): JpState | null {
  try {
    const raw = localStorage.getItem(JP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as JpState;
    if (!parsed || typeof parsed.stage !== 'number' || !Array.isArray(parsed.hand)) return null;
    return parsed;
  } catch {
    return null;
  }
}
