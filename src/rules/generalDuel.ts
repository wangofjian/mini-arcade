export type GdMode = 'five' | 'duel';
export type GdRole = 'lord' | 'loyalist' | 'rebel' | 'renegade';
export type GdSuit = 'S' | 'H' | 'C' | 'D';
export type GdCardKind =
  | 'slash'
  | 'dodge'
  | 'heal'
  | 'dismantle'
  | 'snatch'
  | 'scheme'
  | 'duel'
  | 'volley'
  | 'ward'
  | 'spear'
  | 'steed'
  | 'armor';

export type GdCardCategory = 'basic' | 'trick' | 'equip';

export interface GdCard {
  id: number;
  kind: GdCardKind;
  suit: GdSuit;
  rank: number;
}

export interface GdGeneral {
  id: string;
  name: string;
  title: string;
  maxHp: number;
  skillName: string;
  skillDesc: string;
}

export interface GdEquipment {
  weapon: GdCard | null; // 长枪: 攻击距离 +2
  horse: GdCard | null;  // 良驹: 计算距离 -1
  armor: GdCard | null;  // 轻甲: 黑色【斩】无效
}

export interface GdPlayer {
  id: number;
  name: string;
  isHuman: boolean;
  role: GdRole;
  roleRevealed: boolean;
  general: GdGeneral;
  hp: number;
  maxHp: number;
  alive: boolean;
  hand: GdCard[];
  equip: GdEquipment;
  slashesUsed: number;
  skillUsedThisTurn: boolean;
  ironWallUsed: boolean;
}

export interface GdPendingPrompt {
  type: 'dodge_slash' | 'dodge_volley' | 'duel_slash' | 'dying_heal';
  sourceId: number;
  targetId: number;
  damage: number;
  card?: GdCard;
  remainingTargets?: number[];
  duelTurnId?: number;
}

export interface GdState {
  mode: GdMode;
  players: GdPlayer[];
  deck: GdCard[];
  discard: GdCard[];
  turn: number;
  round: number;
  phase: 'play' | 'discard' | 'respond' | 'over';
  pending: GdPendingPrompt | null;
  winner: 'lord' | 'rebel' | 'renegade' | 'human' | 'ai' | null;
  winnerText: string;
  log: string[];
  nextCardId: number;
}

export const GD_STORAGE_KEY = 'general-duel-match';

export const GD_GENERALS: GdGeneral[] = [
  {
    id: 'luyuan',
    name: '陆渊',
    title: '破阵虎将',
    maxHp: 4,
    skillName: '战意',
    skillDesc: '每回合可用 2 张【斩】；体力 ≤2 时【斩】伤害 +1。',
  },
  {
    id: 'shence',
    name: '沈策',
    title: '青囊谋士',
    maxHp: 3,
    skillName: '妙计',
    skillDesc: '摸牌阶段多摸 1 张牌，手牌上限 +1。',
  },
  {
    id: 'yuepan',
    name: '岳磐',
    title: '镇岳铁卫',
    maxHp: 4,
    skillName: '铁壁',
    skillDesc: '每回合首次成为【斩】目标时，自动护体抵消 1 次。',
  },
  {
    id: 'suheng',
    name: '苏衡',
    title: '济世名医',
    maxHp: 3,
    skillName: '妙手',
    skillDesc: '出牌阶段限一次：弃 1 张红牌回 1 血（满血则摸 2 张）。',
  },
  {
    id: 'hanlue',
    name: '韩掠',
    title: '诡道奇兵',
    maxHp: 4,
    skillName: '巧夺',
    skillDesc: '出牌阶段限一次：从距离 1 内一名角色处夺取 1 张手牌。',
  },
  {
    id: 'xiaoying',
    name: '萧影',
    title: '逐风轻骑',
    maxHp: 4,
    skillName: '疾风',
    skillDesc: '计算至他人距离 -1；【斩】造成伤害后摸 1 张牌。',
  },
];

export const GD_CARD_META: Record<
  GdCardKind,
  { name: string; category: GdCardCategory; desc: string; short: string }
> = {
  slash: { name: '斩', category: 'basic', short: '攻', desc: '对攻击范围内 1 名角色造成 1 点伤害，目标可用【闪】抵消。' },
  dodge: { name: '闪', category: 'basic', short: '防', desc: '抵消对你使用的【斩】或【箭雨】。' },
  heal: { name: '药', category: 'basic', short: '疗', desc: '出牌阶段回复 1 点体力；濒死时可救回 1 点体力。' },
  dismantle: { name: '拆械', category: 'trick', short: '拆', desc: '弃置任意 1 名其他角色的 1 张手牌或装备。' },
  snatch: { name: '顺牵', category: 'trick', short: '顺', desc: '获得距离 1 以内 1 名角色的 1 张手牌或装备。' },
  scheme: { name: '谋略', category: 'trick', short: '谋', desc: '立即从牌堆摸 2 张牌。' },
  duel: { name: '决斗', category: 'trick', short: '斗', desc: '与任意 1 名角色轮流弃【斩】，先无法弃出者受 1 点伤害。' },
  volley: { name: '箭雨', category: 'trick', short: '雨', desc: '所有其他存活角色需打出【闪】，否则受 1 点伤害。' },
  ward: { name: '无懈', category: 'trick', short: '破', desc: '在对手对你出锦囊时自动触发抵消（也可主动留作防御）。' },
  spear: { name: '长枪', category: 'equip', short: '武', desc: '装备武器：攻击距离 +2（共 3 格）。' },
  steed: { name: '良驹', category: 'equip', short: '马', desc: '装备坐骑：计算至其他角色距离 -1。' },
  armor: { name: '轻甲', category: 'equip', short: '甲', desc: '装备防具：黑色花色（♠/♣）的【斩】对你无效。' },
};

export const GD_ROLE_LABEL: Record<GdRole, string> = {
  lord: '主公',
  loyalist: '忠臣',
  rebel: '反贼',
  renegade: '内奸',
};

export function isRedSuit(suit: GdSuit): boolean {
  return suit === 'H' || suit === 'D';
}

export function suitText(suit: GdSuit): string {
  return suit === 'S' ? '♠' : suit === 'H' ? '♥' : suit === 'C' ? '♣' : '♦';
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function buildGdDeck(rng: () => number = Math.random): { deck: GdCard[]; nextCardId: number } {
  const specs: Array<[GdCardKind, GdSuit, number]> = [];
  const pushMany = (kind: GdCardKind, suits: GdSuit[], count: number) => {
    for (let i = 0; i < count; i++) {
      specs.push([kind, suits[i % suits.length], ((i * 3) % 13) + 1]);
    }
  };
  pushMany('slash', ['S', 'C', 'H', 'D'], 24);
  pushMany('dodge', ['H', 'D'], 14);
  pushMany('heal', ['H', 'D'], 9);
  pushMany('dismantle', ['S', 'C', 'H'], 5);
  pushMany('snatch', ['S', 'D'], 5);
  pushMany('scheme', ['H', 'C'], 5);
  pushMany('duel', ['S', 'D', 'C'], 3);
  pushMany('volley', ['S', 'H'], 3);
  pushMany('ward', ['S', 'C', 'H', 'D'], 4);
  pushMany('spear', ['S', 'D'], 3);
  pushMany('steed', ['H', 'C'], 3);
  pushMany('armor', ['S', 'C'], 3);

  let id = 1;
  const cards: GdCard[] = specs.map(([kind, suit, rank]) => ({ id: id++, kind, suit, rank }));
  return { deck: shuffle(cards, rng), nextCardId: id };
}

function drawCards(state: GdState, count: number, rng: () => number = Math.random): GdCard[] {
  const drawn: GdCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffle(state.discard, rng);
      state.discard = [];
    }
    const top = state.deck.pop();
    if (top) drawn.push(top);
  }
  return drawn;
}

export function seatDistance(state: GdState, fromId: number, toId: number): number {
  if (fromId === toId) return 0;
  const aliveIds = state.players.filter((p) => p.alive).map((p) => p.id);
  const a = aliveIds.indexOf(fromId);
  const b = aliveIds.indexOf(toId);
  if (a === -1 || b === -1) return 99;
  const n = aliveIds.length;
  const raw = Math.min((b - a + n) % n, (a - b + n) % n);
  const from = state.players[fromId];
  let mod = 0;
  if (from.equip.horse) mod -= 1;
  if (from.general.id === 'xiaoying') mod -= 1;
  return Math.max(1, raw + mod);
}

export function attackRange(player: GdPlayer): number {
  return 1 + (player.equip.weapon ? 2 : 0);
}

export function handLimit(player: GdPlayer): number {
  return Math.max(1, player.hp) + (player.general.id === 'shence' ? 1 : 0);
}

export function maxSlashesPerTurn(player: GdPlayer): number {
  return player.general.id === 'luyuan' ? 2 : 1;
}

function pushLog(state: GdState, msg: string) {
  state.log = [msg, ...state.log].slice(0, 40);
}

export function createGdMatch(
  mode: GdMode = 'five',
  humanGeneralId?: string,
  rng: () => number = Math.random,
): GdState {
  const { deck, nextCardId } = buildGdDeck(rng);
  const pool = shuffle(GD_GENERALS, rng);
  let chosen = pool.find((g) => g.id === humanGeneralId) ?? pool[0];
  const others = pool.filter((g) => g.id !== chosen.id);

  const roles: GdRole[] =
    mode === 'duel'
      ? ['lord', 'rebel']
      : shuffle<GdRole>(['lord', 'loyalist', 'rebel', 'rebel', 'renegade'], rng);

  const count = mode === 'duel' ? 2 : 5;
  const aiNames = ['北营校尉', '南岭参军', '西凉骁骑', '东吴都督'];

  const state: GdState = {
    mode,
    players: [],
    deck,
    discard: [],
    turn: 0,
    round: 1,
    phase: 'play',
    pending: null,
    winner: null,
    winnerText: '',
    log: [],
    nextCardId,
  };

  for (let i = 0; i < count; i++) {
    const isHuman = i === 0;
    const general = isHuman ? chosen : others[(i - 1) % others.length];
    const role = roles[i];
    const bonusHp = mode === 'five' && role === 'lord' ? 1 : 0;
    const maxHp = general.maxHp + bonusHp;
    state.players.push({
      id: i,
      name: isHuman ? '你' : aiNames[i - 1],
      isHuman,
      role,
      roleRevealed: isHuman || role === 'lord' || mode === 'duel',
      general,
      hp: maxHp,
      maxHp,
      alive: true,
      hand: drawCards(state, 4, rng),
      equip: { weapon: null, horse: null, armor: null },
      slashesUsed: 0,
      skillUsedThisTurn: false,
      ironWallUsed: false,
    });
  }

  // 主公先手（5人局）；1v1 玩家先手
  const startIdx = mode === 'five' ? state.players.findIndex((p) => p.role === 'lord') : 0;
  state.turn = startIdx >= 0 ? startIdx : 0;

  pushLog(
    state,
    mode === 'five'
      ? `五人身份局开战！你的身份是【${GD_ROLE_LABEL[state.players[0].role]}】，武将【${chosen.name}】。`
      : `1v1 演武开战！你派出【${chosen.name}】迎战【${state.players[1].general.name}】。`
  );

  // 首回合行动者摸牌
  startTurnDraw(state, rng);
  return state;
}

function startTurnDraw(state: GdState, rng: () => number = Math.random) {
  const cur = state.players[state.turn];
  if (!cur || !cur.alive) return;
  cur.slashesUsed = 0;
  cur.skillUsedThisTurn = false;
  for (const p of state.players) {
    p.ironWallUsed = false;
  }
  const drawN = cur.general.id === 'shence' ? 3 : 2;
  const got = drawCards(state, drawN, rng);
  cur.hand.push(...got);
  pushLog(
    state,
    `第 ${state.round} 轮 · ${cur.name}（${cur.general.name}）摸了 ${got.length} 张牌。`,
  );
  state.phase = 'play';
}

export function checkGdVictory(state: GdState): boolean {
  if (state.mode === 'duel') {
    const human = state.players[0];
    const ai = state.players[1];
    if (!ai.alive) {
      state.phase = 'over';
      state.winner = 'human';
      state.winnerText = '演武获胜！你击败了对手。';
      return true;
    }
    if (!human.alive) {
      state.phase = 'over';
      state.winner = 'ai';
      state.winnerText = '演武落败，重整旗鼓再战。';
      return true;
    }
    return false;
  }

  const lord = state.players.find((p) => p.role === 'lord');
  const alive = state.players.filter((p) => p.alive);
  const aliveRebels = alive.filter((p) => p.role === 'rebel');
  const aliveRenegades = alive.filter((p) => p.role === 'renegade');

  if (!lord || !lord.alive) {
    state.phase = 'over';
    for (const p of state.players) p.roleRevealed = true;
    if (alive.length === 1 && alive[0].role === 'renegade') {
      state.winner = 'renegade';
      state.winnerText = '内奸独揽大局获胜！';
    } else {
      state.winner = 'rebel';
      state.winnerText = '主公阵亡，反贼阵营获胜！';
    }
    return true;
  }

  if (aliveRebels.length === 0 && aliveRenegades.length === 0) {
    state.phase = 'over';
    for (const p of state.players) p.roleRevealed = true;
    state.winner = 'lord';
    state.winnerText = '反贼与内奸全灭，主公与忠臣获胜！';
    return true;
  }

  return false;
}

function tryAutoWard(state: GdState, target: GdPlayer, trickName: string): boolean {
  const idx = target.hand.findIndex((c) => c.kind === 'ward');
  if (idx === -1) return false;
  const [ward] = target.hand.splice(idx, 1);
  state.discard.push(ward);
  pushLog(state, `${target.name}打出【无懈】，抵消了【${trickName}】！`);
  return true;
}

function applyDamage(
  state: GdState,
  sourceId: number,
  targetId: number,
  amount: number,
  fromSlash: boolean,
  rng: () => number = Math.random,
) {
  const target = state.players[targetId];
  const source = state.players[sourceId];
  if (!target || !target.alive) return;

  target.hp -= amount;
  pushLog(state, `${target.name}受到 ${amount} 点伤害（体力 ${target.hp}/${target.maxHp}）。`);

  if (fromSlash && source && source.alive && source.general.id === 'xiaoying') {
    const bonus = drawCards(state, 1, rng);
    source.hand.push(...bonus);
    pushLog(state, `${source.name}发动【疾风】，摸了 1 张牌。`);
  }

  if (target.hp <= 0) {
    // 尝试自救或同阵营求药
    while (target.hp <= 0) {
      const selfHeal = target.hand.findIndex((c) => c.kind === 'heal');
      if (selfHeal !== -1) {
        if (target.isHuman && state.pending === null) {
          // 玩家可立即自救（自动用或提示）——为保证流程顺滑，直接询问响应或自动用
        }
        const [card] = target.hand.splice(selfHeal, 1);
        state.discard.push(card);
        target.hp += 1;
        pushLog(state, `${target.name}濒死服下【药】，体力回升至 ${target.hp}。`);
        continue;
      }
      // AI 盟友救援（主忠互救、反贼互救）
      const savior = state.players.find(
        (p) =>
          p.alive &&
          p.id !== target.id &&
          !p.isHuman &&
          isAlly(p, target) &&
          p.hand.some((c) => c.kind === 'heal'),
      );
      if (savior) {
        const hi = savior.hand.findIndex((c) => c.kind === 'heal');
        const [card] = savior.hand.splice(hi, 1);
        state.discard.push(card);
        target.hp += 1;
        pushLog(state, `${savior.name}递出【药】救下${target.name}！`);
        continue;
      }
      break;
    }

    if (target.hp <= 0) {
      target.alive = false;
      target.roleRevealed = true;
      state.discard.push(...target.hand);
      target.hand = [];
      if (target.equip.weapon) state.discard.push(target.equip.weapon);
      if (target.equip.horse) state.discard.push(target.equip.horse);
      if (target.equip.armor) state.discard.push(target.equip.armor);
      target.equip = { weapon: null, horse: null, armor: null };
      pushLog(
        state,
        `${target.name}（${target.general.name} · ${GD_ROLE_LABEL[target.role]}）阵亡！`,
      );
      // 击杀反贼奖摸 3 张
      if (target.role === 'rebel' && source && source.alive && source.id !== target.id) {
        const reward = drawCards(state, 3, rng);
        source.hand.push(...reward);
        pushLog(state, `${source.name}击破反贼，奖摸 ${reward.length} 张牌！`);
      }
      checkGdVictory(state);
    }
  }
}

export function isAlly(a: GdPlayer, b: GdPlayer): boolean {
  if (a.id === b.id) return true;
  if ((a.role === 'lord' || a.role === 'loyalist') && (b.role === 'lord' || b.role === 'loyalist')) {
    return true;
  }
  if (a.role === 'rebel' && b.role === 'rebel') return true;
  return false;
}

export function canPlayCard(
  state: GdState,
  playerId: number,
  card: GdCard,
  targetId?: number,
): boolean {
  if (state.phase !== 'play' || state.turn !== playerId) return false;
  const p = state.players[playerId];
  if (!p || !p.alive) return false;
  const target = targetId !== undefined ? state.players[targetId] : undefined;

  switch (card.kind) {
    case 'slash': {
      if (p.slashesUsed >= maxSlashesPerTurn(p)) return false;
      if (!target || !target.alive || target.id === p.id) return false;
      return seatDistance(state, p.id, target.id) <= attackRange(p);
    }
    case 'dodge':
    case 'ward':
      return false;
    case 'heal':
      return p.hp < p.maxHp;
    case 'scheme':
    case 'volley':
    case 'spear':
    case 'steed':
    case 'armor':
      return true;
    case 'dismantle': {
      if (!target || !target.alive || target.id === p.id) return false;
      return (
        target.hand.length > 0 ||
        Boolean(target.equip.weapon || target.equip.horse || target.equip.armor)
      );
    }
    case 'snatch': {
      if (!target || !target.alive || target.id === p.id) return false;
      if (seatDistance(state, p.id, target.id) > 1) return false;
      return (
        target.hand.length > 0 ||
        Boolean(target.equip.weapon || target.equip.horse || target.equip.armor)
      );
    }
    case 'duel':
      return Boolean(target && target.alive && target.id !== p.id);
    default:
      return false;
  }
}

export function playGdCard(
  prev: GdState,
  playerId: number,
  cardId: number,
  targetId?: number,
  rng: () => number = Math.random,
): GdState {
  const state: GdState = structuredClone(prev);
  const p = state.players[playerId];
  if (!p || state.phase !== 'play' || state.turn !== playerId) return prev;
  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return prev;
  const card = p.hand[idx];
  if (!canPlayCard(state, playerId, card, targetId)) return prev;

  p.hand.splice(idx, 1);

  if (card.kind === 'spear') {
    if (p.equip.weapon) state.discard.push(p.equip.weapon);
    p.equip.weapon = card;
    pushLog(state, `${p.name}装备了【长枪】（攻击距离 3）。`);
    return state;
  }
  if (card.kind === 'steed') {
    if (p.equip.horse) state.discard.push(p.equip.horse);
    p.equip.horse = card;
    pushLog(state, `${p.name}装备了【良驹】（距离 -1）。`);
    return state;
  }
  if (card.kind === 'armor') {
    if (p.equip.armor) state.discard.push(p.equip.armor);
    p.equip.armor = card;
    pushLog(state, `${p.name}装备了【轻甲】（防黑色斩）。`);
    return state;
  }

  state.discard.push(card);

  if (card.kind === 'heal') {
    p.hp = Math.min(p.maxHp, p.hp + 1);
    pushLog(state, `${p.name}服下【药】，体力回复至 ${p.hp}/${p.maxHp}。`);
    return state;
  }

  if (card.kind === 'scheme') {
    const got = drawCards(state, 2, rng);
    p.hand.push(...got);
    pushLog(state, `${p.name}使用【谋略】，摸了 ${got.length} 张牌。`);
    return state;
  }

  if (card.kind === 'slash' && targetId !== undefined) {
    p.slashesUsed += 1;
    const target = state.players[targetId];
    const dmg = p.general.id === 'luyuan' && p.hp <= 2 ? 2 : 1;
    pushLog(state, `${p.name}对${target.name}打出【${suitText(card.suit)}斩】！`);

    if (target.equip.armor && !isRedSuit(card.suit)) {
      pushLog(state, `${target.name}的【轻甲】挡下了黑色【斩】！`);
      return state;
    }
    if (target.general.id === 'yuepan' && !target.ironWallUsed) {
      target.ironWallUsed = true;
      pushLog(state, `${target.name}触发【铁壁】，稳稳架住了这次【斩】！`);
      return state;
    }
    if (target.isHuman && target.hand.some((c) => c.kind === 'dodge')) {
      state.phase = 'respond';
      state.pending = { type: 'dodge_slash', sourceId: p.id, targetId: target.id, damage: dmg, card };
      return state;
    }
    const dodgeIdx = target.hand.findIndex((c) => c.kind === 'dodge');
    if (!target.isHuman && dodgeIdx !== -1) {
      const [d] = target.hand.splice(dodgeIdx, 1);
      state.discard.push(d);
      pushLog(state, `${target.name}打出【闪】躲开了攻击。`);
      return state;
    }
    applyDamage(state, p.id, target.id, dmg, true, rng);
    return state;
  }

  if ((card.kind === 'dismantle' || card.kind === 'snatch') && targetId !== undefined) {
    const target = state.players[targetId];
    const name = GD_CARD_META[card.kind].name;
    pushLog(state, `${p.name}对${target.name}使用【${name}】。`);
    if (tryAutoWard(state, target, name)) return state;
    let stolen: GdCard | null = null;
    if (target.equip.armor) {
      stolen = target.equip.armor;
      target.equip.armor = null;
    } else if (target.equip.weapon) {
      stolen = target.equip.weapon;
      target.equip.weapon = null;
    } else if (target.equip.horse) {
      stolen = target.equip.horse;
      target.equip.horse = null;
    } else if (target.hand.length > 0) {
      const ri = Math.floor(rng() * target.hand.length);
      stolen = target.hand.splice(ri, 1)[0];
    }
    if (stolen) {
      if (card.kind === 'snatch') {
        p.hand.push(stolen);
        pushLog(state, `${p.name}顺走了${target.name}的 1 张牌。`);
      } else {
        state.discard.push(stolen);
        pushLog(state, `${p.name}拆掉了${target.name}的【${GD_CARD_META[stolen.kind].name}】。`);
      }
    }
    return state;
  }

  if (card.kind === 'duel' && targetId !== undefined) {
    const target = state.players[targetId];
    pushLog(state, `${p.name}向${target.name}发起【决斗】！`);
    if (tryAutoWard(state, target, '决斗')) return state;
    // 简化清晰结算：目标先出斩，双方轮流
    let current = target;
    let other = p;
    while (true) {
      const si = current.hand.findIndex((c) => c.kind === 'slash');
      if (si === -1) {
        pushLog(state, `${current.name}无【斩】可出，决斗落败！`);
        applyDamage(state, other.id, current.id, 1, false, rng);
        break;
      }
      const [sc] = current.hand.splice(si, 1);
      state.discard.push(sc);
      pushLog(state, `${current.name}在决斗中打出【斩】。`);
      [current, other] = [other, current];
    }
    return state;
  }

  if (card.kind === 'volley') {
    pushLog(state, `${p.name}发动【箭雨】，万箭齐发！`);
    const targets = state.players
      .filter((t) => t.alive && t.id !== p.id)
      .map((t) => t.id);
    for (const tid of targets) {
      if ((state.phase as GdState['phase']) === 'over') break;
      const t = state.players[tid];
      if (!t.alive) continue;
      if (tryAutoWard(state, t, '箭雨')) continue;
      const di = t.hand.findIndex((c) => c.kind === 'dodge');
      if (di !== -1) {
        const [d] = t.hand.splice(di, 1);
        state.discard.push(d);
        pushLog(state, `${t.name}打出【闪】避开箭雨。`);
      } else {
        applyDamage(state, p.id, t.id, 1, false, rng);
      }
    }
    return state;
  }

  return state;
}

export function respondGdPrompt(
  prev: GdState,
  useCard: boolean,
  rng: () => number = Math.random,
): GdState {
  if (prev.phase !== 'respond' || !prev.pending) return prev;
  const state: GdState = structuredClone(prev);
  const pending = state.pending!;
  const target = state.players[pending.targetId];
  state.pending = null;
  state.phase = 'play';

  if (pending.type === 'dodge_slash') {
    if (useCard) {
      const di = target.hand.findIndex((c) => c.kind === 'dodge');
      if (di !== -1) {
        const [d] = target.hand.splice(di, 1);
        state.discard.push(d);
        pushLog(state, `你打出【闪】化解了这次【斩】！`);
        return state;
      }
    }
    applyDamage(state, pending.sourceId, pending.targetId, pending.damage, true, rng);
  }
  return state;
}

export function useGeneralSkill(
  prev: GdState,
  playerId: number,
  targetOrCardId?: number,
  rng: () => number = Math.random,
): GdState {
  const state: GdState = structuredClone(prev);
  const p = state.players[playerId];
  if (!p || !p.alive || state.phase !== 'play' || state.turn !== playerId) return prev;
  if (p.skillUsedThisTurn) return prev;

  if (p.general.id === 'suheng') {
    const ci =
      targetOrCardId !== undefined
        ? p.hand.findIndex((c) => c.id === targetOrCardId && isRedSuit(c.suit))
        : p.hand.findIndex((c) => isRedSuit(c.suit));
    if (ci === -1) return prev;
    const [discarded] = p.hand.splice(ci, 1);
    state.discard.push(discarded);
    p.skillUsedThisTurn = true;
    if (p.hp < p.maxHp) {
      p.hp += 1;
      pushLog(state, `${p.name}发动【妙手】，弃红牌回复 1 点体力（${p.hp}/${p.maxHp}）。`);
    } else {
      const got = drawCards(state, 2, rng);
      p.hand.push(...got);
      pushLog(state, `${p.name}发动【妙手】，满血弃红牌摸 2 张牌。`);
    }
    return state;
  }

  if (p.general.id === 'hanlue' && targetOrCardId !== undefined) {
    const target = state.players[targetOrCardId];
    if (!target || !target.alive || target.id === p.id) return prev;
    if (seatDistance(state, p.id, target.id) > 1 || target.hand.length === 0) return prev;
    const ri = Math.floor(rng() * target.hand.length);
    const [stolen] = target.hand.splice(ri, 1);
    p.hand.push(stolen);
    p.skillUsedThisTurn = true;
    pushLog(state, `${p.name}发动【巧夺】，从${target.name}处夺得 1 张手牌。`);
    return state;
  }

  return prev;
}

export function endGdPlayPhase(prev: GdState, rng: () => number = Math.random): GdState {
  if (prev.phase !== 'play') return prev;
  const state: GdState = structuredClone(prev);
  const cur = state.players[state.turn];
  const limit = handLimit(cur);
  if (cur.isHuman && cur.hand.length > limit) {
    state.phase = 'discard';
    return state;
  }
  while (cur.hand.length > limit) {
    const drop = cur.hand.pop()!;
    state.discard.push(drop);
  }
  advanceTurn(state, rng);
  return state;
}

export function discardGdCard(
  prev: GdState,
  cardId: number,
  rng: () => number = Math.random,
): GdState {
  if (prev.phase !== 'discard') return prev;
  const state: GdState = structuredClone(prev);
  const cur = state.players[state.turn];
  const idx = cur.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return prev;
  const [dropped] = cur.hand.splice(idx, 1);
  state.discard.push(dropped);
  if (cur.hand.length <= handLimit(cur)) {
    advanceTurn(state, rng);
  }
  return state;
}

function advanceTurn(state: GdState, rng: () => number = Math.random) {
  if (checkGdVictory(state)) return;
  const n = state.players.length;
  let next = (state.turn + 1) % n;
  let safety = 0;
  while (!state.players[next].alive && safety < n) {
    next = (next + 1) % n;
    safety++;
  }
  if (next <= state.turn) {
    state.round += 1;
  }
  state.turn = next;
  startTurnDraw(state, rng);
}

function pickAiTarget(state: GdState, ai: GdPlayer, maxDist?: number): GdPlayer | null {
  const candidates = state.players.filter(
    (p) =>
      p.alive &&
      p.id !== ai.id &&
      (maxDist === undefined || seatDistance(state, ai.id, p.id) <= maxDist),
  );
  if (candidates.length === 0) return null;

  const scoreTarget = (t: GdPlayer): number => {
    if (state.mode === 'duel') return 100 - t.hp;
    if (ai.role === 'rebel') {
      if (t.role === 'lord') return 120 - t.hp * 5;
      if (t.role === 'loyalist') return 70 - t.hp * 4;
      if (t.role === 'renegade') return 45 - t.hp * 3;
      return -50;
    }
    if (ai.role === 'lord' || ai.role === 'loyalist') {
      if (t.role === 'rebel') return 100 - t.hp * 5;
      if (t.role === 'renegade') return 65 - t.hp * 4;
      return -60;
    }
    // 内奸：先清非主公，再单挑主公
    const nonLordAlive = state.players.filter((p) => p.alive && p.role !== 'lord' && p.id !== ai.id);
    if (nonLordAlive.length > 0) {
      if (t.role === 'lord') return 10;
      return 90 - t.hp * 5;
    }
    return 120 - t.hp * 5;
  };

  candidates.sort((a, b) => scoreTarget(b) - scoreTarget(a));
  return scoreTarget(candidates[0]) > 0 ? candidates[0] : candidates[0];
}

export function stepAiGdTurn(prev: GdState, rng: () => number = Math.random): GdState {
  if (prev.phase !== 'play') return prev;
  const cur = prev.players[prev.turn];
  if (!cur || cur.isHuman || !cur.alive) return prev;

  let state = prev;

  // 1. 回血
  const heal = cur.hand.find((c) => c.kind === 'heal');
  if (heal && cur.hp < cur.maxHp) {
    return playGdCard(state, cur.id, heal.id, undefined, rng);
  }

  // 2. 技能
  if (!cur.skillUsedThisTurn) {
    if (cur.general.id === 'suheng' && cur.hand.some((c) => isRedSuit(c.suit))) {
      return useGeneralSkill(state, cur.id, undefined, rng);
    }
    if (cur.general.id === 'hanlue') {
      const t = pickAiTarget(state, cur, 1);
      if (t && t.hand.length > 0) {
        return useGeneralSkill(state, cur.id, t.id, rng);
      }
    }
  }

  // 3. 装备与过牌
  const equipOrScheme = cur.hand.find(
    (c) => c.kind === 'scheme' || c.kind === 'spear' || c.kind === 'steed' || c.kind === 'armor',
  );
  if (equipOrScheme) {
    return playGdCard(state, cur.id, equipOrScheme.id, undefined, rng);
  }

  // 4. 锦囊
  const snatch = cur.hand.find((c) => c.kind === 'snatch');
  if (snatch) {
    const t = pickAiTarget(state, cur, 1);
    if (t && canPlayCard(state, cur.id, snatch, t.id)) {
      return playGdCard(state, cur.id, snatch.id, t.id, rng);
    }
  }
  const dismantle = cur.hand.find((c) => c.kind === 'dismantle');
  if (dismantle) {
    const t = pickAiTarget(state, cur);
    if (t && canPlayCard(state, cur.id, dismantle, t.id)) {
      return playGdCard(state, cur.id, dismantle.id, t.id, rng);
    }
  }
  const volley = cur.hand.find((c) => c.kind === 'volley');
  if (volley) {
    return playGdCard(state, cur.id, volley.id, undefined, rng);
  }
  const duel = cur.hand.find((c) => c.kind === 'duel');
  if (duel && cur.hand.filter((c) => c.kind === 'slash').length >= 1) {
    const t = pickAiTarget(state, cur);
    if (t && canPlayCard(state, cur.id, duel, t.id)) {
      return playGdCard(state, cur.id, duel.id, t.id, rng);
    }
  }

  // 5. 出斩
  const slash = cur.hand.find((c) => c.kind === 'slash');
  if (slash && cur.slashesUsed < maxSlashesPerTurn(cur)) {
    const t = pickAiTarget(state, cur, attackRange(cur));
    if (t && canPlayCard(state, cur.id, slash, t.id)) {
      return playGdCard(state, cur.id, slash.id, t.id, rng);
    }
  }

  return endGdPlayPhase(state, rng);
}

export function saveGdState(state: GdState): void {
  try {
    localStorage.setItem(GD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadGdState(): GdState | null {
  try {
    const raw = localStorage.getItem(GD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GdState;
    if (
      !parsed ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2 ||
      !Array.isArray(parsed.deck) ||
      typeof parsed.turn !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
