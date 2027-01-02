export type SpireClassId = 'ironclad' | 'blade';
export type SpireNodeType = 'monster' | 'elite' | 'camp' | 'shop' | 'boss';
export type SpireCardType = 'attack' | 'skill' | 'power';

export interface SpireCardDef {
  id: string;
  name: string;
  classId: SpireClassId | 'neutral';
  type: SpireCardType;
  cost: number;
  damage?: number;
  hits?: number;
  block?: number;
  draw?: number;
  poison?: number;
  vulnerable?: number;
  weak?: number;
  strength?: number;
  energyGain?: number;
  exhaust?: boolean;
  upgraded?: boolean;
  desc: string;
}

export interface SpireCardInstance {
  uid: number;
  defId: string;
  upgraded: boolean;
}

export interface SpireRelic {
  id: string;
  name: string;
  desc: string;
}

export interface SpireIntent {
  type: 'attack' | 'block' | 'buff' | 'debuff' | 'attack_debuff';
  damage?: number;
  hits?: number;
  block?: number;
  strength?: number;
  vulnerable?: number;
  weak?: number;
  label: string;
}

export interface SpireEnemy {
  id: string;
  name: string;
  maxHp: number;
  hp: number;
  block: number;
  strength: number;
  vulnerable: number;
  weak: number;
  poison: number;
  intentIndex: number;
  intents: SpireIntent[];
  isBoss?: boolean;
  isElite?: boolean;
}

export interface SpireShopOffer {
  defId: string;
  price: number;
  sold: boolean;
}

export interface SpireState {
  classId: SpireClassId;
  floor: number; // 1..10
  maxFloor: number;
  phase: 'combat' | 'reward' | 'camp' | 'shop' | 'victory' | 'defeat';
  hp: number;
  maxHp: number;
  gold: number;
  energy: number;
  maxEnergy: number;
  block: number;
  strength: number;
  vulnerable: number;
  weak: number;
  relics: SpireRelic[];
  deck: SpireCardInstance[];
  drawPile: SpireCardInstance[];
  hand: SpireCardInstance[];
  discardPile: SpireCardInstance[];
  exhaustPile: SpireCardInstance[];
  enemy: SpireEnemy | null;
  turn: number;
  rewardChoices: string[];
  rewardRelic: SpireRelic | null;
  shopOffers: SpireShopOffer[];
  shopRemoveUsed: boolean;
  campUsed: boolean;
  nextUid: number;
  log: string[];
}

export const SPIRE_STORAGE_KEY = 'spire-deck-match';

export const SPIRE_FLOOR_PLAN: SpireNodeType[] = [
  'monster', // 1
  'monster', // 2
  'camp',    // 3
  'elite',   // 4
  'shop',    // 5
  'monster', // 6
  'camp',    // 7
  'elite',   // 8
  'shop',    // 9
  'boss',    // 10
];

export const SPIRE_NODE_LABEL: Record<SpireNodeType, string> = {
  monster: '守卫遭遇',
  elite: '精英试炼',
  camp: '高塔营地',
  shop: '行商驿站',
  boss: '塔顶首领',
};

export const SPIRE_CLASSES: Record<
  SpireClassId,
  { name: string; title: string; maxHp: number; desc: string; starterRelic: SpireRelic }
> = {
  ironclad: {
    name: '铁卫',
    title: '重甲破阵',
    maxHp: 75,
    desc: '稳健叠盾与高额重击，容错高。',
    starterRelic: { id: 'iron-bracer', name: '玄铁护腕', desc: '每场战斗首回合获得 4 点护盾。' },
  },
  blade: {
    name: '灵刃',
    title: '疾影淬毒',
    maxHp: 65,
    desc: '低费多段连击、过牌与持续淬毒。',
    starterRelic: { id: 'jade-sheath', name: '翠羽匕鞘', desc: '每场战斗首回合额外抽 1 张牌。' },
  },
};

export const SPIRE_RELIC_POOL: SpireRelic[] = [
  { id: 'amber-heart', name: '琥珀之心', desc: '每场战斗胜利后回复 6 点生命。' },
  { id: 'war-drum', name: '赤铜战鼓', desc: '每场战斗首回合获得 1 点力量。' },
  { id: 'wind-lantern', name: '青风提灯', desc: '每场战斗首回合额外获得 1 点能量。' },
  { id: 'stone-badge', name: '磐石徽记', desc: '每回合结束若护盾为 0，获得 3 点护盾。' },
];

export const SPIRE_CARDS: Record<string, SpireCardDef> = {
  strike: { id: 'strike', name: '挥斩', classId: 'neutral', type: 'attack', cost: 1, damage: 6, desc: '造成 6 点伤害。' },
  defend: { id: 'defend', name: '格挡', classId: 'neutral', type: 'skill', cost: 1, block: 5, desc: '获得 5 点护盾。' },
  bash: { id: 'bash', name: '重槌', classId: 'ironclad', type: 'attack', cost: 2, damage: 8, vulnerable: 2, desc: '造成 8 点伤害，施加 2 层易伤。' },
  ironWave: { id: 'ironWave', name: '铁浪', classId: 'ironclad', type: 'attack', cost: 1, damage: 5, block: 5, desc: '造成 5 点伤害，获得 5 点护盾。' },
  shrug: { id: 'shrug', name: '耸肩迎击', classId: 'ironclad', type: 'skill', cost: 1, block: 8, draw: 1, desc: '获得 8 点护盾，抽 1 张牌。' },
  cleave: { id: 'cleave', name: '裂空斩', classId: 'ironclad', type: 'attack', cost: 1, damage: 9, desc: '造成 9 点伤害。' },
  fortify: { id: 'fortify', name: '铁壁姿态', classId: 'ironclad', type: 'skill', cost: 2, block: 14, desc: '获得 14 点护盾。' },
  battleCry: { id: 'battleCry', name: '战吼鼓舞', classId: 'ironclad', type: 'power', cost: 1, strength: 2, exhaust: true, desc: '获得 2 点力量（消耗）。' },
  pommel: { id: 'pommel', name: '柄击', classId: 'ironclad', type: 'attack', cost: 1, damage: 9, draw: 1, desc: '造成 9 点伤害，抽 1 张牌。' },
  heavyBlow: { id: 'heavyBlow', name: '崩山重击', classId: 'ironclad', type: 'attack', cost: 2, damage: 15, desc: '造成 15 点伤害。' },
  quickShiv: { id: 'quickShiv', name: '飞刃', classId: 'blade', type: 'attack', cost: 0, damage: 4, desc: '0 费，造成 4 点伤害。' },
  venomDart: { id: 'venomDart', name: '淬毒镖', classId: 'blade', type: 'skill', cost: 1, poison: 5, desc: '施加 5 层中毒。' },
  flurry: { id: 'flurry', name: '三连刺', classId: 'blade', type: 'attack', cost: 1, damage: 3, hits: 3, desc: '连续造成 3 次 3 点伤害。' },
  smokeStep: { id: 'smokeStep', name: '烟步', classId: 'blade', type: 'skill', cost: 1, block: 6, weak: 1, desc: '获得 6 点护盾，施加 1 层虚弱。' },
  backflip: { id: 'backflip', name: '后跃', classId: 'blade', type: 'skill', cost: 1, block: 5, draw: 2, desc: '获得 5 点护盾，抽 2 张牌。' },
  venomStrike: { id: 'venomStrike', name: '毒牙刺', classId: 'blade', type: 'attack', cost: 1, damage: 6, poison: 3, desc: '造成 6 点伤害，施加 3 层中毒。' },
  adrenaline: { id: 'adrenaline', name: '疾风吐纳', classId: 'blade', type: 'skill', cost: 0, energyGain: 1, draw: 2, exhaust: true, desc: '+1 能量并抽 2 张牌（消耗）。' },
  bladeDance: { id: 'bladeDance', name: '刃舞', classId: 'blade', type: 'attack', cost: 1, damage: 4, hits: 2, draw: 1, desc: '造成 2 次 4 点伤害，抽 1 张牌。' },
};

export function resolveSpireCard(inst: SpireCardInstance): SpireCardDef {
  const base = SPIRE_CARDS[inst.defId];
  if (!inst.upgraded) return base;
  return {
    ...base,
    name: base.name + '+',
    upgraded: true,
    damage: base.damage !== undefined ? base.damage + (base.hits ? 1 : 3) : undefined,
    block: base.block !== undefined ? base.block + 3 : undefined,
    poison: base.poison !== undefined ? base.poison + 2 : undefined,
    vulnerable: base.vulnerable !== undefined ? base.vulnerable + 1 : undefined,
    strength: base.strength !== undefined ? base.strength + 1 : undefined,
  };
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function makeEnemyForFloor(floor: number, node: SpireNodeType): SpireEnemy {
  if (node === 'boss') {
    return {
      id: 'spire-sovereign',
      name: '苍穹石像主宰',
      maxHp: 115,
      hp: 115,
      block: 0,
      strength: 0,
      vulnerable: 0,
      weak: 0,
      poison: 0,
      intentIndex: 0,
      isBoss: true,
      intents: [
        { type: 'attack_debuff', damage: 11, vulnerable: 1, label: '裂石重击 11 + 易伤1' },
        { type: 'block', block: 14, strength: 2, label: '石甲蓄能 盾14 + 力量2' },
        { type: 'attack', damage: 7, hits: 2, label: '双臂连砸 7×2' },
        { type: 'attack', damage: 16, label: '天坠震击 16' },
      ],
    };
  }
  if (node === 'elite') {
    const scale = floor >= 8 ? 1.25 : 1;
    return {
      id: floor >= 8 ? 'obsidian-warden' : 'bronze-sentinel',
      name: floor >= 8 ? '黑曜典狱官' : '青铜哨兵',
      maxHp: Math.round(62 * scale),
      hp: Math.round(62 * scale),
      block: 0,
      strength: 0,
      vulnerable: 0,
      weak: 0,
      poison: 0,
      intentIndex: 0,
      isElite: true,
      intents: [
        { type: 'attack', damage: Math.round(10 * scale), label: `重戟横扫 ${Math.round(10 * scale)}` },
        { type: 'buff', strength: 2, block: 8, label: '战阵增益 盾8 + 力量2' },
        { type: 'attack_debuff', damage: Math.round(8 * scale), weak: 1, label: `震慑突刺 ${Math.round(8 * scale)} + 虚弱1` },
      ],
    };
  }
  const hp = 30 + floor * 6;
  const dmg = 6 + Math.floor(floor * 1.4);
  return {
    id: `guard-${floor}`,
    name: floor <= 2 ? '巡塔傀儡' : '赤甲卫兵',
    maxHp: hp,
    hp,
    block: 0,
    strength: 0,
    vulnerable: 0,
    weak: 0,
    poison: 0,
    intentIndex: 0,
    intents: [
      { type: 'attack', damage: dmg, label: `挥击 ${dmg}` },
      { type: 'block', block: 6 + floor, label: `举盾 ${6 + floor}` },
      { type: 'attack', damage: dmg + 3, label: `蓄力斩 ${dmg + 3}` },
    ],
  };
}

function drawSpireCards(state: SpireState, count: number, rng: () => number = Math.random) {
  for (let i = 0; i < count; i++) {
    if (state.hand.length >= 10) break;
    if (state.drawPile.length === 0) {
      if (state.discardPile.length === 0) break;
      state.drawPile = shuffle(state.discardPile, rng);
      state.discardPile = [];
    }
    const next = state.drawPile.pop();
    if (next) state.hand.push(next);
  }
}

function startFloor(state: SpireState, floor: number, rng: () => number = Math.random) {
  state.floor = floor;
  const node = SPIRE_FLOOR_PLAN[floor - 1] ?? 'boss';
  state.campUsed = false;
  state.shopRemoveUsed = false;
  state.rewardChoices = [];
  state.rewardRelic = null;

  if (node === 'camp') {
    state.phase = 'camp';
    state.enemy = null;
    state.log = [`抵达第 ${floor} 层营地，可休整回血或强化卡牌。`, ...state.log].slice(0, 30);
    return;
  }

  if (node === 'shop') {
    state.phase = 'shop';
    state.enemy = null;
    const pool = Object.values(SPIRE_CARDS)
      .filter((c) => c.classId === state.classId)
      .map((c) => c.id);
    const picked = shuffle(pool, rng).slice(0, 4);
    state.shopOffers = picked.map((defId, idx) => ({
      defId,
      price: 45 + idx * 12,
      sold: false,
    }));
    state.log = [`抵达第 ${floor} 层行商驿站，挑选新牌或精简牌库。`, ...state.log].slice(0, 30);
    return;
  }

  state.phase = 'combat';
  state.enemy = makeEnemyForFloor(floor, node);
  state.turn = 1;
  state.block = state.relics.some((r) => r.id === 'iron-bracer') ? 4 : 0;
  state.strength = state.relics.some((r) => r.id === 'war-drum') ? 1 : 0;
  state.vulnerable = 0;
  state.weak = 0;
  state.energy = state.maxEnergy + (state.relics.some((r) => r.id === 'wind-lantern') ? 1 : 0);
  state.drawPile = shuffle([...state.deck], rng);
  state.hand = [];
  state.discardPile = [];
  state.exhaustPile = [];
  const firstDraw = 5 + (state.relics.some((r) => r.id === 'jade-sheath') ? 1 : 0);
  drawSpireCards(state, firstDraw, rng);
  state.log = [`第 ${floor} 层 · 遭遇【${state.enemy.name}】！`, ...state.log].slice(0, 30);
}

export function createSpireRun(
  classId: SpireClassId = 'ironclad',
  rng: () => number = Math.random,
): SpireState {
  const cls = SPIRE_CLASSES[classId];
  let uid = 1;
  const make = (defId: string): SpireCardInstance => ({ uid: uid++, defId, upgraded: false });
  const deck: SpireCardInstance[] =
    classId === 'ironclad'
      ? [
          make('strike'), make('strike'), make('strike'), make('strike'),
          make('defend'), make('defend'), make('defend'), make('defend'),
          make('bash'), make('ironWave'),
        ]
      : [
          make('strike'), make('strike'), make('strike'), make('strike'),
          make('defend'), make('defend'), make('defend'), make('defend'),
          make('quickShiv'), make('venomDart'),
        ];

  const state: SpireState = {
    classId,
    floor: 1,
    maxFloor: SPIRE_FLOOR_PLAN.length,
    phase: 'combat',
    hp: cls.maxHp,
    maxHp: cls.maxHp,
    gold: 60,
    energy: 3,
    maxEnergy: 3,
    block: 0,
    strength: 0,
    vulnerable: 0,
    weak: 0,
    relics: [cls.starterRelic],
    deck,
    drawPile: [],
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemy: null,
    turn: 1,
    rewardChoices: [],
    rewardRelic: null,
    shopOffers: [],
    shopRemoveUsed: false,
    campUsed: false,
    nextUid: uid,
    log: [`【${cls.name}】踏入高塔，携带遗物「${cls.starterRelic.name}」。`],
  };

  startFloor(state, 1, rng);
  return state;
}

export function calcAttackDamage(
  base: number,
  attackerStrength: number,
  attackerWeak: number,
  targetVulnerable: number,
): number {
  let dmg = Math.max(0, base + attackerStrength);
  if (attackerWeak > 0) dmg = Math.floor(dmg * 0.75);
  if (targetVulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function getEnemyIntent(enemy: SpireEnemy): SpireIntent {
  return enemy.intents[enemy.intentIndex % enemy.intents.length];
}

function handleEnemyDefeated(state: SpireState, rng: () => number) {
  const enemy = state.enemy!;
  if (state.relics.some((r) => r.id === 'amber-heart')) {
    state.hp = Math.min(state.maxHp, state.hp + 6);
  }
  if (state.floor >= state.maxFloor) {
    state.phase = 'victory';
    state.log = [`击败【${enemy.name}】，成功登顶十层高塔！`, ...state.log].slice(0, 30);
    return;
  }
  const goldReward = enemy.isElite ? 45 : 24;
  state.gold += goldReward;
  const pool = Object.values(SPIRE_CARDS)
    .filter((c) => c.classId === state.classId)
    .map((c) => c.id);
  state.rewardChoices = shuffle(pool, rng).slice(0, 3);
  if (enemy.isElite) {
    const owned = new Set(state.relics.map((r) => r.id));
    const avail = SPIRE_RELIC_POOL.filter((r) => !owned.has(r.id));
    if (avail.length > 0) {
      const got = avail[Math.floor(rng() * avail.length)];
      state.relics.push(got);
      state.rewardRelic = got;
    }
  }
  state.phase = 'reward';
  state.log = [`战胜【${enemy.name}】，获得 ${goldReward} 金币。`, ...state.log].slice(0, 30);
}

export function playSpireCard(
  prev: SpireState,
  cardUid: number,
  rng: () => number = Math.random,
): SpireState {
  if (prev.phase !== 'combat' || !prev.enemy) return prev;
  const state: SpireState = structuredClone(prev);
  const idx = state.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return prev;
  const inst = state.hand[idx];
  const card = resolveSpireCard(inst);
  if (card.cost > state.energy) return prev;

  state.energy -= card.cost;
  state.hand.splice(idx, 1);
  const enemy = state.enemy!;

  if (card.damage !== undefined) {
    const hits = card.hits ?? 1;
    let total = 0;
    for (let h = 0; h < hits; h++) {
      const d = calcAttackDamage(card.damage, state.strength, state.weak, enemy.vulnerable);
      const absorbed = Math.min(enemy.block, d);
      enemy.block -= absorbed;
      const hpDmg = d - absorbed;
      enemy.hp = Math.max(0, enemy.hp - hpDmg);
      total += hpDmg;
    }
    state.log = [`打出【${card.name}】，造成 ${total} 点生命伤害。`, ...state.log].slice(0, 30);
  }
  if (card.block) {
    state.block += card.block;
  }
  if (card.poison) {
    enemy.poison += card.poison;
  }
  if (card.vulnerable) {
    enemy.vulnerable += card.vulnerable;
  }
  if (card.weak) {
    enemy.weak += card.weak;
  }
  if (card.strength) {
    state.strength += card.strength;
  }
  if (card.energyGain) {
    state.energy += card.energyGain;
  }
  if (card.draw) {
    drawSpireCards(state, card.draw, rng);
  }

  if (card.exhaust) {
    state.exhaustPile.push(inst);
  } else {
    state.discardPile.push(inst);
  }

  if (enemy.hp <= 0) {
    handleEnemyDefeated(state, rng);
  }
  return state;
}

export function endSpireTurn(prev: SpireState, rng: () => number = Math.random): SpireState {
  if (prev.phase !== 'combat' || !prev.enemy) return prev;
  const state: SpireState = structuredClone(prev);
  const enemy = state.enemy!;

  // 弃掉手牌
  state.discardPile.push(...state.hand);
  state.hand = [];

  if (state.block === 0 && state.relics.some((r) => r.id === 'stone-badge')) {
    state.block += 3;
  }

  // 敌方中毒结算
  if (enemy.poison > 0) {
    enemy.hp = Math.max(0, enemy.hp - enemy.poison);
    state.log = [`【${enemy.name}】受中毒影响失去 ${enemy.poison} 点生命。`, ...state.log].slice(0, 30);
    enemy.poison = Math.max(0, enemy.poison - 1);
    if (enemy.hp <= 0) {
      handleEnemyDefeated(state, rng);
      return state;
    }
  }

  // 敌方行动
  enemy.block = 0;
  const intent = getEnemyIntent(enemy);
  if (intent.block) enemy.block += intent.block;
  if (intent.strength) enemy.strength += intent.strength;
  if (intent.damage) {
    const hits = intent.hits ?? 1;
    let totalHpLoss = 0;
    for (let h = 0; h < hits; h++) {
      const dmg = calcAttackDamage(intent.damage, enemy.strength, enemy.weak, state.vulnerable);
      const absorbed = Math.min(state.block, dmg);
      state.block -= absorbed;
      const loss = dmg - absorbed;
      state.hp = Math.max(0, state.hp - loss);
      totalHpLoss += loss;
    }
    state.log = [`【${enemy.name}】发动${intent.label}，你损失 ${totalHpLoss} 点生命。`, ...state.log].slice(0, 30);
  } else {
    state.log = [`【${enemy.name}】行动：${intent.label}。`, ...state.log].slice(0, 30);
  }
  if (intent.vulnerable) state.vulnerable += intent.vulnerable;
  if (intent.weak) state.weak += intent.weak;

  if (state.hp <= 0) {
    state.phase = 'defeat';
    return state;
  }

  // 回合状态递减
  enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
  enemy.weak = Math.max(0, enemy.weak - 1);
  state.vulnerable = Math.max(0, state.vulnerable - 1);
  state.weak = Math.max(0, state.weak - 1);
  enemy.intentIndex = (enemy.intentIndex + 1) % enemy.intents.length;

  // 新回合
  state.turn += 1;
  state.block = 0;
  state.energy = state.maxEnergy;
  drawSpireCards(state, 5, rng);
  return state;
}

export function pickSpireReward(
  prev: SpireState,
  defId: string | null,
  rng: () => number = Math.random,
): SpireState {
  if (prev.phase !== 'reward') return prev;
  const state: SpireState = structuredClone(prev);
  if (defId && SPIRE_CARDS[defId]) {
    state.deck.push({ uid: state.nextUid++, defId, upgraded: false });
    state.log = [`将【${SPIRE_CARDS[defId].name}】加入牌库。`, ...state.log].slice(0, 30);
  }
  startFloor(state, state.floor + 1, rng);
  return state;
}

export function campRestOrUpgrade(
  prev: SpireState,
  action: { type: 'rest' } | { type: 'upgrade'; cardUid: number },
  rng: () => number = Math.random,
): SpireState {
  if (prev.phase !== 'camp') return prev;
  const state: SpireState = structuredClone(prev);
  if (action.type === 'rest') {
    const heal = Math.round(state.maxHp * 0.3);
    state.hp = Math.min(state.maxHp, state.hp + heal);
    state.log = [`营地休整，回复 ${heal} 点生命。`, ...state.log].slice(0, 30);
  } else {
    const card = state.deck.find((c) => c.uid === action.cardUid && !c.upgraded);
    if (!card) return prev;
    card.upgraded = true;
    state.log = [`营地锻造，将【${SPIRE_CARDS[card.defId].name}】升级为 + 版。`, ...state.log].slice(0, 30);
  }
  startFloor(state, state.floor + 1, rng);
  return state;
}

export function shopBuyCard(prev: SpireState, offerIndex: number): SpireState {
  if (prev.phase !== 'shop') return prev;
  const offer = prev.shopOffers[offerIndex];
  if (!offer || offer.sold || prev.gold < offer.price) return prev;
  const state: SpireState = structuredClone(prev);
  state.gold -= offer.price;
  state.shopOffers[offerIndex].sold = true;
  state.deck.push({ uid: state.nextUid++, defId: offer.defId, upgraded: false });
  state.log = [`购买了【${SPIRE_CARDS[offer.defId].name}】。`, ...state.log].slice(0, 30);
  return state;
}

export function shopRemoveCard(prev: SpireState, cardUid: number): SpireState {
  if (prev.phase !== 'shop' || prev.shopRemoveUsed || prev.gold < 40 || prev.deck.length <= 5) {
    return prev;
  }
  const idx = prev.deck.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return prev;
  const state: SpireState = structuredClone(prev);
  const [removed] = state.deck.splice(idx, 1);
  state.gold -= 40;
  state.shopRemoveUsed = true;
  state.log = [`花费 40 金币移除了【${SPIRE_CARDS[removed.defId].name}】。`, ...state.log].slice(0, 30);
  return state;
}

export function leaveSpireShop(prev: SpireState, rng: () => number = Math.random): SpireState {
  if (prev.phase !== 'shop') return prev;
  const state: SpireState = structuredClone(prev);
  startFloor(state, state.floor + 1, rng);
  return state;
}

export function saveSpireState(state: SpireState): void {
  try {
    localStorage.setItem(SPIRE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadSpireState(): SpireState | null {
  try {
    const raw = localStorage.getItem(SPIRE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SpireState;
    if (!parsed || !Array.isArray(parsed.deck) || typeof parsed.floor !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}
