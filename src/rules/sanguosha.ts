export type SgsSuit = 'spade' | 'heart' | 'club' | 'diamond';
export type SgsRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
export type SgsFaction = 'wei' | 'shu' | 'wu' | 'qun';
export type SgsRole = 'lord' | 'loyalist' | 'rebel' | 'renegade';
export type SgsMode = 'five' | 'duel';

export type SgsCardKind =
  | 'slash'
  | 'dodge'
  | 'peach'
  | 'dismantle'
  | 'snatch'
  | 'exnihilo'
  | 'duel'
  | 'barbarians'
  | 'arrows'
  | 'peachGarden'
  | 'harvest'
  | 'nullify'
  | 'indulgence'
  | 'lightning'
  | 'crossbow'
  | 'blade'
  | 'eightDiagram'
  | 'chitu'
  | 'dilu';

export type SgsCardCategory = 'basic' | 'trick' | 'delay' | 'equip';
export type SgsEquipSlot = 'weapon' | 'armor' | 'atkHorse' | 'defHorse';

export interface SgsCard {
  id: number;
  kind: SgsCardKind;
  suit: SgsSuit;
  rank: SgsRank;
}

export interface SgsGeneral {
  id: string;
  name: string;
  faction: SgsFaction;
  maxHp: number;
  skillName: string;
  skillDesc: string;
}

export interface SgsEquip {
  weapon: SgsCard | null;
  armor: SgsCard | null;
  atkHorse: SgsCard | null;
  defHorse: SgsCard | null;
}

export interface SgsPlayer {
  id: number;
  name: string;
  isHuman: boolean;
  role: SgsRole;
  roleRevealed: boolean;
  general: SgsGeneral;
  hp: number;
  maxHp: number;
  alive: boolean;
  hand: SgsCard[];
  equip: SgsEquip;
  judges: SgsCard[];
  slashesUsed: number;
  skillUsed: boolean;
}

export interface SgsJudgeRecord {
  playerId: number;
  playerName: string;
  reason: string;
  card: SgsCard;
  success: boolean;
  detail: string;
}

export type SgsPending =
  | {
      type: 'dodge';
      sourceId: number;
      targetId: number;
      needed: number;
      dodgedSoFar: number;
      damage: number;
      sourceCard?: SgsCard;
      usedEightDiagram: boolean;
      canBladeChase: boolean;
    }
  | {
      type: 'bladeChase';
      sourceId: number;
      targetId: number;
    }
  | {
      type: 'aoeSlash';
      sourceId: number;
      targetId: number;
      sourceCard?: SgsCard;
      queue: number[];
    }
  | {
      type: 'aoeDodge';
      sourceId: number;
      targetId: number;
      sourceCard?: SgsCard;
      queue: number[];
      usedEightDiagram: boolean;
    }
  | {
      type: 'duel';
      sourceId: number;
      targetId: number;
      responderId: number;
      sourceCard?: SgsCard;
    }
  | {
      type: 'guanxing';
      playerId: number;
      cards: SgsCard[];
    };

export type SgsPhase = 'play' | 'respond' | 'discard' | 'over';

export interface SgsState {
  mode: SgsMode;
  round: number;
  turn: number;
  phase: SgsPhase;
  players: SgsPlayer[];
  deck: SgsCard[];
  discard: SgsCard[];
  pending: SgsPending | null;
  lastJudge: SgsJudgeRecord | null;
  log: string[];
  winnerText: string | null;
  rngState: number;
}

export const SGS_STORAGE_KEY = 'sanguosha-match';

export const SGS_FACTION_LABEL: Record<SgsFaction, string> = {
  wei: '魏',
  shu: '蜀',
  wu: '吴',
  qun: '群',
};

export const SGS_ROLE_LABEL: Record<SgsRole, string> = {
  lord: '主公',
  loyalist: '忠臣',
  rebel: '反贼',
  renegade: '内奸',
};

export const SGS_GENERALS: SgsGeneral[] = [
  { id: 'caocao', name: '曹操', faction: 'wei', maxHp: 4, skillName: '奸雄', skillDesc: '受伤后获得造成伤害的牌（无牌则摸 1 张）。' },
  { id: 'simayi', name: '司马懿', faction: 'wei', maxHp: 3, skillName: '反馈', skillDesc: '受到伤害后，随机抽取伤害来源 1 张手牌。' },
  { id: 'guojia', name: '郭嘉', faction: 'wei', maxHp: 3, skillName: '遗计', skillDesc: '每受到 1 点伤害，立即摸 2 张牌。' },
  { id: 'liubei', name: '刘备', faction: 'shu', maxHp: 4, skillName: '仁德', skillDesc: '出牌阶段每回合限一次：弃 2 张手牌回 1 血，或分 1 张手牌给友方。' },
  { id: 'guanyu', name: '关羽', faction: 'shu', maxHp: 4, skillName: '武圣', skillDesc: '所有红色手牌（♥/♦）均可当【杀】打出。' },
  { id: 'zhangfei', name: '张飞', faction: 'shu', maxHp: 4, skillName: '咆哮', skillDesc: '出牌阶段使用【杀】无次数限制。' },
  { id: 'zhaoyun', name: '赵云', faction: 'shu', maxHp: 4, skillName: '龙胆', skillDesc: '【杀】可当【闪】打出，【闪】可当【杀】打出。' },
  { id: 'zhugeliang', name: '诸葛亮', faction: 'shu', maxHp: 3, skillName: '空城·观星', skillDesc: '无手牌时不能成为【杀】/【决斗】目标；回合开始观星看牌堆顶 2 张。' },
  { id: 'sunquan', name: '孙权', faction: 'wu', maxHp: 4, skillName: '制衡', skillDesc: '出牌阶段每回合限一次，弃置已选/全部手牌并摸等量张牌。' },
  { id: 'zhouyu', name: '周瑜', faction: 'wu', maxHp: 3, skillName: '英姿', skillDesc: '摸牌阶段额外多摸 1 张牌（共摸 3 张）。' },
  { id: 'lvbu', name: '吕布', faction: 'qun', maxHp: 4, skillName: '无双', skillDesc: '打出的【杀】需要目标出两张【闪】才能抵消。' },
  { id: 'huatuo', name: '华佗', faction: 'qun', maxHp: 3, skillName: '青囊', skillDesc: '出牌阶段每回合限一次，弃 1 张红色牌为自己或友方回 1 血。' },
];

export const SGS_CARD_META: Record<
  SgsCardKind,
  { name: string; category: SgsCardCategory; desc: string; slot?: SgsEquipSlot }
> = {
  slash: { name: '杀', category: 'basic', desc: '对攻击范围内 1 名角色造成 1 点伤害（每回合限 1 次）。' },
  dodge: { name: '闪', category: 'basic', desc: '抵消一次【杀】或【万箭齐发】的伤害。' },
  peach: { name: '桃', category: 'basic', desc: '回复 1 点体力；濒死时也可用来救命。' },
  dismantle: { name: '过河拆桥', category: 'trick', desc: '弃置任意 1 名其他角色的 1 张手牌、装备或判定牌。' },
  snatch: { name: '顺手牵羊', category: 'trick', desc: '获得距离 1 以内 1 名角色的 1 张牌。' },
  exnihilo: { name: '无中生有', category: 'trick', desc: '立即摸 2 张牌。' },
  duel: { name: '决斗', category: 'trick', desc: '与目标轮流出【杀】，先不出者受 1 点伤害。' },
  barbarians: { name: '南蛮入侵', category: 'trick', desc: '所有其他角色需打出【杀】，否则受 1 点伤害。' },
  arrows: { name: '万箭齐发', category: 'trick', desc: '所有其他角色需打出【闪】，否则受 1 点伤害。' },
  peachGarden: { name: '桃园结义', category: 'trick', desc: '所有存活且受伤的角色各回复 1 点体力。' },
  harvest: { name: '五谷丰登', category: 'trick', desc: '亮出存活人数张牌，各人依次摸取 1 张。' },
  nullify: { name: '无懈可击', category: 'trick', desc: '抵消一次锦囊牌或延时锦囊对自己的生效。' },
  indulgence: { name: '乐不思蜀', category: 'delay', desc: '置入目标判定区：其回合判定非♥则跳过出牌阶段。' },
  lightning: { name: '闪电', category: 'delay', desc: '置入自己判定区：判定♠2–9受 3 点雷伤，否则传给下家。' },
  crossbow: { name: '诸葛连弩', category: 'equip', slot: 'weapon', desc: '武器（范围 1）：出牌阶段使用【杀】无次数限制。' },
  blade: { name: '青龙偃月刀', category: 'equip', slot: 'weapon', desc: '武器（范围 3）：你的【杀】被【闪】抵消时，可再追出一张【杀】。' },
  eightDiagram: { name: '八卦阵', category: 'equip', slot: 'armor', desc: '防具：需打出【闪】时可先判定，红色牌视为打出【闪】。' },
  chitu: { name: '赤兔', category: 'equip', slot: 'atkHorse', desc: '进攻马（-1）：计算你与其他角色的距离 -1。' },
  dilu: { name: '的卢', category: 'equip', slot: 'defHorse', desc: '防御马（+1）：其他角色计算与你的距离 +1。' },
};

const AI_NAMES = ['荀彧', '夏侯惇', '张辽', '典韦', '黄忠', '马超', '魏延', '甘宁', '吕蒙', '陆逊', '貂蝉', '袁绍'];

export function isRedSuit(suit: SgsSuit): boolean {
  return suit === 'heart' || suit === 'diamond';
}

export function suitText(suit: SgsSuit): string {
  switch (suit) {
    case 'spade': return '♠';
    case 'heart': return '♥';
    case 'club': return '♣';
    case 'diamond': return '♦';
  }
}

export function rankText(rank: SgsRank): string {
  if (rank === 1) return 'A';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  return String(rank);
}

export function cardLabel(card: SgsCard): string {
  return `${suitText(card.suit)}${rankText(card.rank)} ${SGS_CARD_META[card.kind].name}`;
}

function nextRand(state: { rngState: number }): number {
  state.rngState = (Math.imul(state.rngState, 1664525) + 1013904223) >>> 0;
  return state.rngState / 0x100000000;
}

function shuffleWith<T>(arr: T[], rng: { rngState: number }): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand(rng) * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildSgsDeck(rng: { rngState: number }): SgsCard[] {
  const spec: Array<[SgsCardKind, SgsSuit, SgsRank]> = [
    // 杀 (24)
    ['slash', 'spade', 7], ['slash', 'spade', 8], ['slash', 'spade', 8], ['slash', 'spade', 9],
    ['slash', 'spade', 9], ['slash', 'spade', 10], ['slash', 'spade', 10],
    ['slash', 'club', 2], ['slash', 'club', 3], ['slash', 'club', 4], ['slash', 'club', 5],
    ['slash', 'club', 6], ['slash', 'club', 7], ['slash', 'club', 8], ['slash', 'club', 9],
    ['slash', 'club', 10], ['slash', 'club', 11],
    ['slash', 'heart', 10], ['slash', 'heart', 10], ['slash', 'heart', 11],
    ['slash', 'diamond', 6], ['slash', 'diamond', 7], ['slash', 'diamond', 8], ['slash', 'diamond', 9],
    // 闪 (14)
    ['dodge', 'heart', 2], ['dodge', 'heart', 2], ['dodge', 'heart', 13],
    ['dodge', 'diamond', 2], ['dodge', 'diamond', 2], ['dodge', 'diamond', 3], ['dodge', 'diamond', 4],
    ['dodge', 'diamond', 5], ['dodge', 'diamond', 6], ['dodge', 'diamond', 7], ['dodge', 'diamond', 8],
    ['dodge', 'diamond', 9], ['dodge', 'diamond', 10], ['dodge', 'diamond', 11],
    // 桃 (8)
    ['peach', 'heart', 3], ['peach', 'heart', 4], ['peach', 'heart', 6], ['peach', 'heart', 7],
    ['peach', 'heart', 8], ['peach', 'heart', 9], ['peach', 'heart', 12], ['peach', 'diamond', 12],
    // 锦囊
    ['dismantle', 'spade', 3], ['dismantle', 'spade', 4], ['dismantle', 'spade', 12],
    ['dismantle', 'club', 3], ['dismantle', 'club', 4], ['dismantle', 'heart', 12],
    ['snatch', 'spade', 3], ['snatch', 'spade', 4], ['snatch', 'spade', 11],
    ['snatch', 'diamond', 3], ['snatch', 'diamond', 4],
    ['exnihilo', 'heart', 7], ['exnihilo', 'heart', 8], ['exnihilo', 'heart', 9], ['exnihilo', 'heart', 11],
    ['duel', 'spade', 1], ['duel', 'club', 1], ['duel', 'diamond', 1],
    ['barbarians', 'spade', 7], ['barbarians', 'spade', 13], ['barbarians', 'club', 7],
    ['arrows', 'heart', 1], ['arrows', 'heart', 1],
    ['peachGarden', 'heart', 1], ['peachGarden', 'heart', 1],
    ['harvest', 'heart', 3], ['harvest', 'heart', 4],
    ['nullify', 'spade', 11], ['nullify', 'club', 12], ['nullify', 'club', 13], ['nullify', 'diamond', 12],
    // 延时锦囊
    ['indulgence', 'spade', 6], ['indulgence', 'club', 6], ['indulgence', 'heart', 6],
    ['lightning', 'spade', 1], ['lightning', 'heart', 12],
    // 装备
    ['crossbow', 'club', 1], ['crossbow', 'diamond', 1],
    ['blade', 'spade', 5], ['blade', 'spade', 5],
    ['eightDiagram', 'spade', 2], ['eightDiagram', 'club', 2],
    ['chitu', 'heart', 5], ['chitu', 'diamond', 5],
    ['dilu', 'club', 5], ['dilu', 'spade', 5],
  ];
  const cards: SgsCard[] = spec.map(([kind, suit, rank], idx) => ({
    id: idx + 1,
    kind,
    suit,
    rank,
  }));
  return shuffleWith(cards, rng);
}

function isOver(state: SgsState): boolean {
  return state.phase === 'over';
}

function pushLog(state: SgsState, line: string): void {
  state.log = [line, ...state.log].slice(0, 60);
}

export function drawCards(state: SgsState, player: SgsPlayer, count: number): SgsCard[] {
  const drawn: SgsCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffleWith(state.discard, state);
      state.discard = [];
      pushLog(state, '牌堆洗牌重组。');
    }
    const card = state.deck.pop();
    if (card) {
      player.hand.push(card);
      drawn.push(card);
    }
  }
  return drawn;
}

export function drawJudgeCard(state: SgsState): SgsCard | null {
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = shuffleWith(state.discard, state);
    state.discard = [];
  }
  const card = state.deck.pop() ?? null;
  if (card) state.discard.push(card);
  return card;
}

export function seatDistance(state: SgsState, fromId: number, toId: number): number {
  if (fromId === toId) return 0;
  const aliveIds = state.players.filter((p) => p.alive).map((p) => p.id);
  const i = aliveIds.indexOf(fromId);
  const j = aliveIds.indexOf(toId);
  if (i === -1 || j === -1) return 99;
  const n = aliveIds.length;
  const raw = Math.min((j - i + n) % n, (i - j + n) % n);
  const from = state.players[fromId];
  const to = state.players[toId];
  let dist = raw;
  if (from.equip.atkHorse) dist -= 1;
  if (to.equip.defHorse) dist += 1;
  return Math.max(1, dist);
}

export function attackRange(player: SgsPlayer): number {
  if (player.equip.weapon?.kind === 'blade') return 3;
  return 1;
}

export function maxSlashesPerTurn(player: SgsPlayer): number {
  if (player.general.id === 'zhangfei' || player.equip.weapon?.kind === 'crossbow') {
    return 99;
  }
  return 1;
}

export function handLimit(player: SgsPlayer): number {
  return Math.max(0, player.hp);
}

export function canUseAsSlash(player: SgsPlayer, card: SgsCard): boolean {
  if (card.kind === 'slash') return true;
  if (player.general.id === 'guanyu' && isRedSuit(card.suit)) return true;
  if (player.general.id === 'zhaoyun' && card.kind === 'dodge') return true;
  return false;
}

export function canUseAsDodge(player: SgsPlayer, card: SgsCard): boolean {
  if (card.kind === 'dodge') return true;
  if (player.general.id === 'zhaoyun' && card.kind === 'slash') return true;
  return false;
}

export function hasAnyCardOnField(p: SgsPlayer): boolean {
  return (
    p.hand.length > 0 ||
    Boolean(p.equip.weapon || p.equip.armor || p.equip.atkHorse || p.equip.defHorse) ||
    p.judges.length > 0
  );
}

export function canPlaySgsCard(state: SgsState, playerId: number, card: SgsCard, targetId?: number): boolean {
  if (state.phase !== 'play' || state.turn !== playerId) return false;
  const p = state.players[playerId];
  if (!p || !p.alive) return false;

  const isSlash = canUseAsSlash(p, card);
  // Note: for Guan Yu, red non-slash cards like peach/trick can still be played as themselves OR as slash when targeting someone.
  // If targetId is given and card is red non-slash non-targetable, Guan Yu can use it as slash.
  if (card.kind === 'peach') {
    if (targetId !== undefined && p.general.id === 'guanyu' && isRedSuit(card.suit) && targetId !== playerId) {
      return canSlashTarget(state, p, targetId);
    }
    return p.hp < p.maxHp;
  }
  if (card.kind === 'dodge') {
    if (p.general.id === 'zhaoyun' || (p.general.id === 'guanyu' && isRedSuit(card.suit))) {
      return targetId === undefined ? hasAnySlashTarget(state, p) : canSlashTarget(state, p, targetId);
    }
    return false;
  }
  if (card.kind === 'nullify') return false;
  if (card.kind === 'exnihilo' || card.kind === 'barbarians' || card.kind === 'arrows' || card.kind === 'peachGarden' || card.kind === 'harvest') {
    return true;
  }
  if (card.kind === 'lightning') {
    return !p.judges.some((j) => j.kind === 'lightning');
  }
  const meta = SGS_CARD_META[card.kind];
  if (meta.category === 'equip') {
    if (targetId !== undefined && p.general.id === 'guanyu' && isRedSuit(card.suit) && targetId !== playerId) {
      return canSlashTarget(state, p, targetId);
    }
    return true;
  }

  if (card.kind === 'slash') {
    return targetId === undefined ? hasAnySlashTarget(state, p) : canSlashTarget(state, p, targetId);
  }

  if (card.kind === 'dismantle') {
    if (targetId === undefined) return state.players.some((t) => t.alive && t.id !== playerId && hasAnyCardOnField(t));
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId && hasAnyCardOnField(t));
  }

  if (card.kind === 'snatch') {
    if (targetId === undefined) {
      return state.players.some(
        (t) => t.alive && t.id !== playerId && seatDistance(state, playerId, t.id) <= 1 && hasAnyCardOnField(t),
      );
    }
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId && seatDistance(state, playerId, t.id) <= 1 && hasAnyCardOnField(t));
  }

  if (card.kind === 'duel') {
    if (targetId === undefined) {
      return state.players.some((t) => t.alive && t.id !== playerId && !(t.general.id === 'zhugeliang' && t.hand.length === 0));
    }
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId && !(t.general.id === 'zhugeliang' && t.hand.length === 0));
  }

  if (card.kind === 'indulgence') {
    if (targetId === undefined) {
      return state.players.some((t) => t.alive && t.id !== playerId && !t.judges.some((j) => j.kind === 'indulgence'));
    }
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId && !t.judges.some((j) => j.kind === 'indulgence'));
  }

  return isSlash;
}

function canSlashTarget(state: SgsState, p: SgsPlayer, targetId: number): boolean {
  if (p.slashesUsed >= maxSlashesPerTurn(p)) return false;
  const t = state.players[targetId];
  if (!t || !t.alive || t.id === p.id) return false;
  if (t.general.id === 'zhugeliang' && t.hand.length === 0) return false;
  return seatDistance(state, p.id, t.id) <= attackRange(p);
}

function hasAnySlashTarget(state: SgsState, p: SgsPlayer): boolean {
  return state.players.some((t) => canSlashTarget(state, p, t.id));
}

function removeFromHand(player: SgsPlayer, cardId: number): SgsCard | null {
  const idx = player.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return null;
  const [card] = player.hand.splice(idx, 1);
  return card;
}

function checkWinner(state: SgsState): boolean {
  const alive = state.players.filter((p) => p.alive);
  if (state.mode === 'duel') {
    if (alive.length <= 1) {
      const winner = alive[0];
      state.phase = 'over';
      state.pending = null;
      state.winnerText = winner
        ? winner.isHuman
          ? `单挑胜利！${winner.general.name} 击败对手。`
          : `单挑落败，${winner.general.name} 获胜。`
        : '双方同归于尽。';
      pushLog(state, state.winnerText);
      return true;
    }
    return false;
  }

  const lord = state.players.find((p) => p.role === 'lord');
  const rebelsAlive = alive.filter((p) => p.role === 'rebel').length;
  const renegadeAlive = alive.filter((p) => p.role === 'renegade').length;

  if (!lord || !lord.alive) {
    state.phase = 'over';
    state.pending = null;
    for (const p of state.players) p.roleRevealed = true;
    if (alive.length === 1 && alive[0].role === 'renegade') {
      state.winnerText = `内奸（${alive[0].name}·${alive[0].general.name}）笑到最后，独吞天下！`;
    } else {
      state.winnerText = '主公阵亡，反贼阵营获胜！';
    }
    pushLog(state, state.winnerText);
    return true;
  }

  if (rebelsAlive === 0 && renegadeAlive === 0) {
    state.phase = 'over';
    state.pending = null;
    for (const p of state.players) p.roleRevealed = true;
    state.winnerText = '反贼与内奸全灭，主公与忠臣获胜！';
    pushLog(state, state.winnerText);
    return true;
  }
  return false;
}

export function applySgsDamage(
  state: SgsState,
  targetId: number,
  amount: number,
  sourceId: number | null,
  sourceCard?: SgsCard,
): void {
  const target = state.players[targetId];
  if (!target || !target.alive || amount <= 0) return;
  target.hp -= amount;
  pushLog(state, `${target.name}（${target.general.name}）受到 ${amount} 点伤害（剩余体力 ${target.hp}）。`);

  // Dying rescue with peach
  while (target.hp <= 0) {
    const peachIdx = target.hand.findIndex((c) => c.kind === 'peach');
    if (peachIdx !== -1) {
      const [peach] = target.hand.splice(peachIdx, 1);
      state.discard.push(peach);
      target.hp += 1;
      pushLog(state, `${target.name} 濒死自救，打出【桃】回复 1 点体力。`);
      continue;
    }
    // Ally rescue (same camp in 5-player)
    const rescuer = state.players.find(
      (p) =>
        p.alive &&
        p.id !== target.id &&
        isAlly(p, target) &&
        p.hand.some((c) => c.kind === 'peach'),
    );
    if (rescuer) {
      const pIdx = rescuer.hand.findIndex((c) => c.kind === 'peach');
      const [peach] = rescuer.hand.splice(pIdx, 1);
      state.discard.push(peach);
      target.hp += 1;
      pushLog(state, `${rescuer.name} 伸出援手，打出【桃】救回 ${target.name}！`);
      continue;
    }
    break;
  }

  if (target.hp <= 0) {
    target.alive = false;
    target.roleRevealed = true;
    state.discard.push(...target.hand, ...target.judges);
    for (const slot of ['weapon', 'armor', 'atkHorse', 'defHorse'] as const) {
      if (target.equip[slot]) {
        state.discard.push(target.equip[slot]!);
        target.equip[slot] = null;
      }
    }
    target.hand = [];
    target.judges = [];
    pushLog(state, `${target.name}（${target.general.name} · ${SGS_ROLE_LABEL[target.role]}）阵亡！`);

    if (sourceId !== null) {
      const killer = state.players[sourceId];
      if (killer && killer.alive) {
        if (target.role === 'rebel') {
          drawCards(state, killer, 3);
          pushLog(state, `${killer.name} 击杀反贼，奖励摸 3 张牌。`);
        } else if (target.role === 'loyalist' && killer.role === 'lord') {
          state.discard.push(...killer.hand);
          killer.hand = [];
          pushLog(state, '主公误杀忠臣，弃置全部手牌！');
        }
      }
    }
    checkWinner(state);
    return;
  }

  // On-damage skills (only if survived)
  if (target.general.id === 'caocao') {
    if (sourceCard) {
      const idxInDiscard = state.discard.findIndex((c) => c.id === sourceCard.id);
      if (idxInDiscard !== -1) state.discard.splice(idxInDiscard, 1);
      target.hand.push(sourceCard);
      pushLog(state, `${target.name} 发动【奸雄】，收入【${SGS_CARD_META[sourceCard.kind].name}】。`);
    } else {
      drawCards(state, target, 1);
      pushLog(state, `${target.name} 发动【奸雄】，摸 1 张牌。`);
    }
  } else if (target.general.id === 'simayi' && sourceId !== null && sourceId !== target.id) {
    const src = state.players[sourceId];
    if (src && src.alive && src.hand.length > 0) {
      const pick = Math.floor(nextRand(state) * src.hand.length);
      const [stolen] = src.hand.splice(pick, 1);
      target.hand.push(stolen);
      pushLog(state, `${target.name} 发动【反馈】，抽取了 ${src.name} 的 1 张手牌。`);
    }
  } else if (target.general.id === 'guojia') {
    drawCards(state, target, amount * 2);
    pushLog(state, `${target.name} 发动【遗计】，摸 ${amount * 2} 张牌。`);
  }
}

function isAlly(a: SgsPlayer, b: SgsPlayer): boolean {
  if (a.id === b.id) return true;
  if (a.role === 'lord' && b.role === 'loyalist') return true;
  if (a.role === 'loyalist' && b.role === 'lord') return true;
  if (a.role === 'rebel' && b.role === 'rebel') return true;
  return false;
}

function tryAiNullify(state: SgsState, targetId: number, trickName: string): boolean {
  const target = state.players[targetId];
  if (!target || !target.alive || target.isHuman) return false;
  const idx = target.hand.findIndex((c) => c.kind === 'nullify');
  if (idx === -1) return false;
  const [card] = target.hand.splice(idx, 1);
  state.discard.push(card);
  pushLog(state, `${target.name} 打出【无懈可击】，抵消了【${trickName}】！`);
  return true;
}

function takeOneCardFromTarget(state: SgsState, target: SgsPlayer): SgsCard | null {
  if (target.judges.length > 0) {
    return target.judges.pop() ?? null;
  }
  if (target.equip.armor) {
    const c = target.equip.armor;
    target.equip.armor = null;
    return c;
  }
  if (target.equip.weapon) {
    const c = target.equip.weapon;
    target.equip.weapon = null;
    return c;
  }
  if (target.equip.defHorse) {
    const c = target.equip.defHorse;
    target.equip.defHorse = null;
    return c;
  }
  if (target.equip.atkHorse) {
    const c = target.equip.atkHorse;
    target.equip.atkHorse = null;
    return c;
  }
  if (target.hand.length > 0) {
    const idx = Math.floor(nextRand(state) * target.hand.length);
    return target.hand.splice(idx, 1)[0] ?? null;
  }
  return null;
}

function cloneState(state: SgsState): SgsState {
  return JSON.parse(JSON.stringify(state)) as SgsState;
}

export function createSgsMatch(mode: SgsMode, humanGeneralId = 'caocao', seed?: number): SgsState {
  const rng = { rngState: (seed ?? Date.now()) >>> 0 || 123456789 };
  const deck = buildSgsDeck(rng);
  const humanGeneral = SGS_GENERALS.find((g) => g.id === humanGeneralId) ?? SGS_GENERALS[0];
  const othersPool = shuffleWith(
    SGS_GENERALS.filter((g) => g.id !== humanGeneral.id),
    rng,
  );
  const namesPool = shuffleWith(AI_NAMES, rng);

  const count = mode === 'duel' ? 2 : 5;
  const roles: SgsRole[] =
    mode === 'duel'
      ? ['lord', 'rebel']
      : shuffleWith(['lord', 'loyalist', 'rebel', 'rebel', 'renegade'] as SgsRole[], rng);

  const players: SgsPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const gen = i === 0 ? humanGeneral : othersPool[i - 1];
    const role = roles[i];
    const maxHp = mode === 'five' && role === 'lord' ? gen.maxHp + 1 : gen.maxHp;
    players.push({
      id: i,
      name: i === 0 ? '你' : namesPool[i - 1],
      isHuman: i === 0,
      role,
      roleRevealed: i === 0 || role === 'lord' || mode === 'duel',
      general: gen,
      hp: maxHp,
      maxHp,
      alive: true,
      hand: [],
      equip: { weapon: null, armor: null, atkHorse: null, defHorse: null },
      judges: [],
      slashesUsed: 0,
      skillUsed: false,
    });
  }

  const lordIdx = mode === 'five' ? players.findIndex((p) => p.role === 'lord') : 0;
  const state: SgsState = {
    mode,
    round: 1,
    turn: lordIdx >= 0 ? lordIdx : 0,
    phase: 'play',
    players,
    deck,
    discard: [],
    pending: null,
    lastJudge: null,
    log: [],
    winnerText: null,
    rngState: rng.rngState,
  };

  for (const p of state.players) {
    drawCards(state, p, 4);
  }
  pushLog(
    state,
    mode === 'five'
      ? `五人身份局开战！你是【${SGS_ROLE_LABEL[players[0].role]}】${players[0].general.name}，主公 ${players[state.turn].name} 先手。`
      : `1v1 单挑开战！${players[0].general.name} 对阵 ${players[1].general.name}。`,
  );

  beginTurn(state, state.turn);
  return state;
}

function runJudgePhase(state: SgsState, player: SgsPlayer): { skipPlay: boolean } {
  let skipPlay = false;
  // Resolve top-down (LIFO)
  while (player.judges.length > 0 && player.alive && state.phase !== 'over') {
    const delayCard = player.judges.pop()!;
    if (delayCard.kind === 'lightning') {
      const judged = drawJudgeCard(state);
      if (!judged) {
        state.discard.push(delayCard);
        continue;
      }
      const hit = judged.suit === 'spade' && judged.rank >= 2 && judged.rank <= 9;
      state.lastJudge = {
        playerId: player.id,
        playerName: player.name,
        reason: '闪电判定',
        card: judged,
        success: hit,
        detail: hit ? `判定 ${cardLabel(judged)}（♠2-9），天雷轰顶受 3 点伤害！` : `判定 ${cardLabel(judged)}，安全渡过，闪电传给下家。`,
      };
      pushLog(state, `${player.name}【闪电】${state.lastJudge.detail}`);
      if (hit) {
        state.discard.push(delayCard);
        applySgsDamage(state, player.id, 3, null);
      } else {
        // Pass to next alive player without lightning
        const n = state.players.length;
        let passed = false;
        for (let step = 1; step < n; step++) {
          const next = state.players[(player.id + step) % n];
          if (next.alive && !next.judges.some((j) => j.kind === 'lightning')) {
            next.judges.push(delayCard);
            passed = true;
            break;
          }
        }
        if (!passed) state.discard.push(delayCard);
      }
    } else if (delayCard.kind === 'indulgence') {
      // Check AI nullify
      if (!player.isHuman && tryAiNullify(state, player.id, '乐不思蜀')) {
        state.discard.push(delayCard);
        continue;
      }
      const judged = drawJudgeCard(state);
      state.discard.push(delayCard);
      if (!judged) continue;
      const escaped = judged.suit === 'heart';
      state.lastJudge = {
        playerId: player.id,
        playerName: player.name,
        reason: '乐不思蜀判定',
        card: judged,
        success: !escaped,
        detail: escaped ? `判定 ${cardLabel(judged)}（红桃），乐不思蜀失效！` : `判定 ${cardLabel(judged)}（非红桃），跳过本回合出牌阶段。`,
      };
      pushLog(state, `${player.name}【乐不思蜀】${state.lastJudge.detail}`);
      if (!escaped) skipPlay = true;
    }
  }
  return { skipPlay };
}

function beginTurn(state: SgsState, turnIdx: number): void {
  if (state.phase === 'over') return;
  const p = state.players[turnIdx];
  if (!p || !p.alive) return;
  p.slashesUsed = 0;
  p.skillUsed = false;

  // Zhuge Liang Guanxing (for human: interactive prompt; for AI: keep red/good on top)
  if (p.general.id === 'zhugeliang' && p.isHuman && state.deck.length >= 2 && p.judges.length === 0) {
    const c1 = state.deck.pop()!;
    const c2 = state.deck.pop()!;
    state.phase = 'respond';
    state.pending = { type: 'guanxing', playerId: p.id, cards: [c1, c2] };
    pushLog(state, '你发动【观星】，查看牌堆顶 2 张牌。');
    return;
  }

  finishBeginTurnAfterGuanxing(state, p);
}

function finishBeginTurnAfterGuanxing(state: SgsState, p: SgsPlayer): void {
  const { skipPlay } = runJudgePhase(state, p);
  if (state.phase === 'over' || !p.alive) return;

  const drawCount = p.general.id === 'zhouyu' ? 3 : 2;
  drawCards(state, p, drawCount);
  if (p.general.id === 'zhouyu') {
    pushLog(state, `${p.name} 发动【英姿】，摸牌阶段多摸 1 张（共摸 3 张）。`);
  }

  if (skipPlay) {
    if (p.isHuman && p.hand.length > handLimit(p)) {
      state.phase = 'discard';
    } else {
      autoDiscardToLimit(state, p);
      advanceTurn(state);
    }
    return;
  }
  state.phase = 'play';
}

export function resolveGuanxing(state: SgsState, putTopIds: number[]): SgsState {
  const next = cloneState(state);
  if (next.pending?.type !== 'guanxing') return next;
  const p = next.players[next.pending.playerId];
  const cards = next.pending.cards;
  const topSet = new Set(putTopIds);
  const topCards = putTopIds.map((id) => cards.find((c) => c.id === id)).filter((c): c is SgsCard => Boolean(c));
  const bottomCards = cards.filter((c) => !topSet.has(c.id));
  // Bottom goes to index 0 (deck.pop draws from end)
  for (const c of bottomCards) next.deck.unshift(c);
  // Top goes to end in reverse so first selected is popped first
  for (let i = topCards.length - 1; i >= 0; i--) next.deck.push(topCards[i]);
  next.pending = null;
  pushLog(next, `${p.name}【观星】将 ${topCards.length} 张牌留在牌堆顶，${bottomCards.length} 张置底。`);
  finishBeginTurnAfterGuanxing(next, p);
  return next;
}

function autoDiscardToLimit(state: SgsState, p: SgsPlayer): void {
  const limit = handLimit(p);
  while (p.hand.length > limit) {
    const idx = p.hand.findIndex((c) => c.kind !== 'peach' && c.kind !== 'dodge');
    const [dropped] = p.hand.splice(idx >= 0 ? idx : 0, 1);
    state.discard.push(dropped);
  }
}

function advanceTurn(state: SgsState): void {
  if (state.phase === 'over') return;
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (state.turn + step) % n;
    if (idx <= state.turn) state.round += 1;
    if (state.players[idx].alive) {
      state.turn = idx;
      beginTurn(state, idx);
      return;
    }
  }
}

function resolveSlashOnTarget(state: SgsState, attacker: SgsPlayer, target: SgsPlayer, slashCard: SgsCard, isBladeChase = false): void {
  const needed = attacker.general.id === 'lvbu' ? 2 : 1;
  const canBladeChase = attacker.equip.weapon?.kind === 'blade';

  if (target.isHuman) {
    state.phase = 'respond';
    state.pending = {
      type: 'dodge',
      sourceId: attacker.id,
      targetId: target.id,
      needed,
      dodgedSoFar: 0,
      damage: 1,
      sourceCard: slashCard,
      usedEightDiagram: false,
      canBladeChase,
    };
    return;
  }

  // AI target responds
  let dodged = 0;
  if (target.equip.armor?.kind === 'eightDiagram' && dodged < needed) {
    const judged = drawJudgeCard(state);
    if (judged) {
      const ok = isRedSuit(judged.suit);
      state.lastJudge = {
        playerId: target.id,
        playerName: target.name,
        reason: '八卦阵判定',
        card: judged,
        success: ok,
        detail: ok ? `判定 ${cardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${cardLabel(judged)}（黑色），八卦阵失效。`,
      };
      pushLog(state, `${target.name}【八卦阵】${state.lastJudge.detail}`);
      if (ok) dodged += 1;
    }
  }

  while (dodged < needed) {
    const dIdx = target.hand.findIndex((c) => canUseAsDodge(target, c));
    if (dIdx === -1) break;
    const [dCard] = target.hand.splice(dIdx, 1);
    state.discard.push(dCard);
    dodged += 1;
    pushLog(state, `${target.name} 打出【${SGS_CARD_META[dCard.kind].name}】抵消。`);
  }

  if (dodged >= needed) {
    pushLog(state, `${attacker.name} 的【杀】被 ${target.name} 闪避。`);
    // 青龙偃月刀追杀
    if (canBladeChase && !isBladeChase && attacker.alive && target.alive) {
      const hasMoreSlash = attacker.hand.some((c) => canUseAsSlash(attacker, c));
      if (hasMoreSlash) {
        if (attacker.isHuman) {
          state.phase = 'respond';
          state.pending = { type: 'bladeChase', sourceId: attacker.id, targetId: target.id };
          return;
        } else {
          const sIdx = attacker.hand.findIndex((c) => canUseAsSlash(attacker, c));
          if (sIdx !== -1) {
            const [chaseCard] = attacker.hand.splice(sIdx, 1);
            state.discard.push(chaseCard);
            pushLog(state, `${attacker.name} 触发【青龙偃月刀】，追杀 ${target.name}！`);
            resolveSlashOnTarget(state, attacker, target, chaseCard, true);
          }
        }
      }
    }
  } else {
    applySgsDamage(state, target.id, 1, attacker.id, slashCard);
  }
}

export function playSgsCard(state: SgsState, playerId: number, cardId: number, targetId?: number, asSlash = false): SgsState {
  const next = cloneState(state);
  const p = next.players[playerId];
  if (!p || !p.alive || next.phase !== 'play' || next.turn !== playerId) return next;
  const card = p.hand.find((c) => c.id === cardId);
  if (!card || !canPlaySgsCard(next, playerId, card, targetId)) return next;

  const useSlashMode =
    asSlash ||
    card.kind === 'slash' ||
    (card.kind === 'dodge' && (p.general.id === 'zhaoyun' || (p.general.id === 'guanyu' && isRedSuit(card.suit)))) ||
    (targetId !== undefined && p.general.id === 'guanyu' && isRedSuit(card.suit) && (card.kind === 'peach' || SGS_CARD_META[card.kind].category === 'equip'));

  removeFromHand(p, cardId);

  if (useSlashMode && targetId !== undefined) {
    const target = next.players[targetId];
    p.slashesUsed += 1;
    next.discard.push(card);
    const via = card.kind === 'slash' ? '' : p.general.id === 'guanyu' ? '（武圣）' : '（龙胆）';
    pushLog(next, `${p.name} 对 ${target.name} 打出【杀】${via}（${cardLabel(card)}）。`);
    resolveSlashOnTarget(next, p, target, card);
    return next;
  }

  const meta = SGS_CARD_META[card.kind];
  if (meta.category === 'equip' && meta.slot) {
    const old = p.equip[meta.slot];
    if (old) next.discard.push(old);
    p.equip[meta.slot] = card;
    pushLog(next, `${p.name} 装备了【${meta.name}】（${cardLabel(card)}）。`);
    return next;
  }

  if (card.kind === 'peach') {
    p.hp = Math.min(p.maxHp, p.hp + 1);
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【桃】，回复 1 点体力（当前 ${p.hp}/${p.maxHp}）。`);
    return next;
  }

  if (card.kind === 'exnihilo') {
    next.discard.push(card);
    drawCards(next, p, 2);
    pushLog(next, `${p.name} 使用【无中生有】，摸 2 张牌。`);
    return next;
  }

  if (card.kind === 'peachGarden') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【桃园结义】，受伤角色各回 1 点体力。`);
    for (const pl of next.players) {
      if (pl.alive && pl.hp < pl.maxHp) pl.hp += 1;
    }
    return next;
  }

  if (card.kind === 'harvest') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【五谷丰登】，所有存活角色各摸 1 张牌。`);
    for (let step = 0; step < next.players.length; step++) {
      const pl = next.players[(playerId + step) % next.players.length];
      if (pl.alive) drawCards(next, pl, 1);
    }
    return next;
  }

  if (card.kind === 'dismantle' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '过河拆桥')) return next;
    const removed = takeOneCardFromTarget(next, target);
    if (removed) {
      next.discard.push(removed);
      pushLog(next, `${p.name} 对 ${target.name} 使用【过河拆桥】，弃置了【${SGS_CARD_META[removed.kind].name}】。`);
    }
    return next;
  }

  if (card.kind === 'snatch' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '顺手牵羊')) return next;
    const stolen = takeOneCardFromTarget(next, target);
    if (stolen) {
      p.hand.push(stolen);
      pushLog(next, `${p.name} 对 ${target.name} 使用【顺手牵羊】，顺走了 1 张牌。`);
    }
    return next;
  }

  if (card.kind === 'indulgence' && targetId !== undefined) {
    const target = next.players[targetId];
    target.judges.push(card);
    pushLog(next, `${p.name} 对 ${target.name} 置入【乐不思蜀】。`);
    return next;
  }

  if (card.kind === 'lightning') {
    p.judges.push(card);
    pushLog(next, `${p.name} 在判定区置入【闪电】。`);
    return next;
  }

  if (card.kind === 'duel' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '决斗')) return next;
    pushLog(next, `${p.name} 向 ${target.name} 发起【决斗】！`);
    resolveDuelStep(next, p.id, target.id, target.id, card);
    return next;
  }

  if (card.kind === 'barbarians') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【南蛮入侵】！所有其他角色需打出【杀】。`);
    const queue = getOtherAliveIds(next, p.id);
    processAoeQueue(next, 'aoeSlash', p.id, card, queue);
    return next;
  }

  if (card.kind === 'arrows') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【万箭齐发】！所有其他角色需打出【闪】。`);
    const queue = getOtherAliveIds(next, p.id);
    processAoeQueue(next, 'aoeDodge', p.id, card, queue);
    return next;
  }

  next.discard.push(card);
  return next;
}

function getOtherAliveIds(state: SgsState, fromId: number): number[] {
  const ids: number[] = [];
  const n = state.players.length;
  for (let step = 1; step < n; step++) {
    const idx = (fromId + step) % n;
    if (state.players[idx].alive) ids.push(idx);
  }
  return ids;
}

function processAoeQueue(
  state: SgsState,
  type: 'aoeSlash' | 'aoeDodge',
  sourceId: number,
  sourceCard: SgsCard | undefined,
  queue: number[],
): void {
  while (queue.length > 0 && state.phase !== 'over') {
    const tid = queue.shift()!;
    const target = state.players[tid];
    if (!target || !target.alive) continue;

    if (target.isHuman) {
      state.phase = 'respond';
      if (type === 'aoeSlash') {
        state.pending = { type: 'aoeSlash', sourceId, targetId: tid, sourceCard, queue };
      } else {
        state.pending = { type: 'aoeDodge', sourceId, targetId: tid, sourceCard, queue, usedEightDiagram: false };
      }
      return;
    }

    if (tryAiNullify(state, tid, type === 'aoeSlash' ? '南蛮入侵' : '万箭齐发')) continue;

    if (type === 'aoeSlash') {
      const idx = target.hand.findIndex((c) => canUseAsSlash(target, c));
      if (idx !== -1) {
        const [c] = target.hand.splice(idx, 1);
        state.discard.push(c);
        pushLog(state, `${target.name} 打出【${SGS_CARD_META[c.kind].name}】抵挡南蛮入侵。`);
      } else {
        applySgsDamage(state, tid, 1, sourceId, sourceCard);
      }
    } else {
      let ok = false;
      if (target.equip.armor?.kind === 'eightDiagram') {
        const judged = drawJudgeCard(state);
        if (judged) {
          ok = isRedSuit(judged.suit);
          state.lastJudge = {
            playerId: target.id,
            playerName: target.name,
            reason: '八卦阵判定',
            card: judged,
            success: ok,
            detail: ok ? `判定 ${cardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${cardLabel(judged)}（黑色），八卦阵失效。`,
          };
          pushLog(state, `${target.name}【八卦阵】${state.lastJudge.detail}`);
        }
      }
      if (!ok) {
        const idx = target.hand.findIndex((c) => canUseAsDodge(target, c));
        if (idx !== -1) {
          const [c] = target.hand.splice(idx, 1);
          state.discard.push(c);
          pushLog(state, `${target.name} 打出【${SGS_CARD_META[c.kind].name}】躲过万箭齐发。`);
          ok = true;
        }
      }
      if (!ok) applySgsDamage(state, tid, 1, sourceId, sourceCard);
    }
  }

  if (!isOver(state)) {
    state.pending = null;
    state.phase = 'play';
  }
}

function resolveDuelStep(
  state: SgsState,
  sourceId: number,
  targetId: number,
  responderId: number,
  sourceCard?: SgsCard,
): void {
  if (state.phase === 'over') return;
  const responder = state.players[responderId];
  const otherId = responderId === sourceId ? targetId : sourceId;
  if (!responder || !responder.alive) return;

  if (responder.isHuman) {
    state.phase = 'respond';
    state.pending = { type: 'duel', sourceId, targetId, responderId, sourceCard };
    return;
  }

  const idx = responder.hand.findIndex((c) => canUseAsSlash(responder, c));
  if (idx !== -1) {
    const [c] = responder.hand.splice(idx, 1);
    state.discard.push(c);
    pushLog(state, `${responder.name} 在决斗中打出【${SGS_CARD_META[c.kind].name}】。`);
    resolveDuelStep(state, sourceId, targetId, otherId, sourceCard);
  } else {
    pushLog(state, `${responder.name} 无【杀】可出，决斗落败！`);
    applySgsDamage(state, responderId, 1, otherId, sourceCard);
    if (!isOver(state)) {
      state.pending = null;
      state.phase = 'play';
    }
  }
}

export function respondSgsPrompt(
  state: SgsState,
  action: 'play' | 'skip' | 'eightDiagram' | 'nullify',
  cardId?: number,
): SgsState {
  const next = cloneState(state);
  const pending = next.pending;
  if (!pending || next.phase !== 'respond') return next;

  if (pending.type === 'dodge') {
    const target = next.players[pending.targetId];
    const attacker = next.players[pending.sourceId];

    if (action === 'eightDiagram' && target.equip.armor?.kind === 'eightDiagram' && !pending.usedEightDiagram) {
      pending.usedEightDiagram = true;
      const judged = drawJudgeCard(next);
      if (judged) {
        const ok = isRedSuit(judged.suit);
        next.lastJudge = {
          playerId: target.id,
          playerName: target.name,
          reason: '八卦阵判定',
          card: judged,
          success: ok,
          detail: ok ? `判定 ${cardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${cardLabel(judged)}（黑色），八卦阵失效。`,
        };
        pushLog(next, `你触发【八卦阵】${next.lastJudge.detail}`);
        if (ok) {
          pending.dodgedSoFar += 1;
          if (pending.dodgedSoFar >= pending.needed) {
            next.pending = null;
            next.phase = 'play';
            pushLog(next, '你成功闪避了本次【杀】。');
          }
        }
      }
      return next;
    }

    if (action === 'play') {
      const idx =
        cardId !== undefined
          ? target.hand.findIndex((c) => c.id === cardId && canUseAsDodge(target, c))
          : target.hand.findIndex((c) => canUseAsDodge(target, c));
      if (idx !== -1) {
        const [dCard] = target.hand.splice(idx, 1);
        next.discard.push(dCard);
        pending.dodgedSoFar += 1;
        pushLog(next, `你打出【${SGS_CARD_META[dCard.kind].name}】抵消。`);
        if (pending.dodgedSoFar >= pending.needed) {
          next.pending = null;
          next.phase = 'play';
          // AI blade chase
          if (pending.canBladeChase && !attacker.isHuman && attacker.alive && target.alive) {
            const sIdx = attacker.hand.findIndex((c) => canUseAsSlash(attacker, c));
            if (sIdx !== -1) {
              const [chase] = attacker.hand.splice(sIdx, 1);
              next.discard.push(chase);
              pushLog(next, `${attacker.name} 触发【青龙偃月刀】，继续追杀你！`);
              resolveSlashOnTarget(next, attacker, target, chase, true);
            }
          }
        }
        return next;
      }
    }

    // skip / take damage
    next.pending = null;
    next.phase = 'play';
    applySgsDamage(next, target.id, pending.damage, attacker.id, pending.sourceCard);
    return next;
  }

  if (pending.type === 'bladeChase') {
    const attacker = next.players[pending.sourceId];
    const target = next.players[pending.targetId];
    next.pending = null;
    next.phase = 'play';
    if (action === 'play') {
      const idx =
        cardId !== undefined
          ? attacker.hand.findIndex((c) => c.id === cardId && canUseAsSlash(attacker, c))
          : attacker.hand.findIndex((c) => canUseAsSlash(attacker, c));
      if (idx !== -1) {
        const [chase] = attacker.hand.splice(idx, 1);
        next.discard.push(chase);
        pushLog(next, `你发动【青龙偃月刀】，对 ${target.name} 追出一张【杀】！`);
        resolveSlashOnTarget(next, attacker, target, chase, true);
      }
    } else {
      pushLog(next, '你放弃了青龙偃月刀追杀。');
    }
    return next;
  }

  if (pending.type === 'aoeSlash') {
    const target = next.players[pending.targetId];
    const queue = [...pending.queue];
    if (action === 'nullify') {
      const nIdx = target.hand.findIndex((c) => c.kind === 'nullify');
      if (nIdx !== -1) {
        const [nc] = target.hand.splice(nIdx, 1);
        next.discard.push(nc);
        pushLog(next, '你打出【无懈可击】，抵消了南蛮入侵！');
        next.pending = null;
        processAoeQueue(next, 'aoeSlash', pending.sourceId, pending.sourceCard, queue);
        return next;
      }
    }
    if (action === 'play') {
      const idx = target.hand.findIndex((c) => canUseAsSlash(target, c));
      if (idx !== -1) {
        const [c] = target.hand.splice(idx, 1);
        next.discard.push(c);
        pushLog(next, `你打出【${SGS_CARD_META[c.kind].name}】抵挡南蛮入侵。`);
        next.pending = null;
        processAoeQueue(next, 'aoeSlash', pending.sourceId, pending.sourceCard, queue);
        return next;
      }
    }
    next.pending = null;
    applySgsDamage(next, target.id, 1, pending.sourceId, pending.sourceCard);
    if (!isOver(next)) {
      processAoeQueue(next, 'aoeSlash', pending.sourceId, pending.sourceCard, queue);
    }
    return next;
  }

  if (pending.type === 'aoeDodge') {
    const target = next.players[pending.targetId];
    const queue = [...pending.queue];
    if (action === 'nullify') {
      const nIdx = target.hand.findIndex((c) => c.kind === 'nullify');
      if (nIdx !== -1) {
        const [nc] = target.hand.splice(nIdx, 1);
        next.discard.push(nc);
        pushLog(next, '你打出【无懈可击】，抵消了万箭齐发！');
        next.pending = null;
        processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
        return next;
      }
    }
    if (action === 'eightDiagram' && target.equip.armor?.kind === 'eightDiagram' && !pending.usedEightDiagram) {
      pending.usedEightDiagram = true;
      const judged = drawJudgeCard(next);
      if (judged) {
        const ok = isRedSuit(judged.suit);
        next.lastJudge = {
          playerId: target.id,
          playerName: target.name,
          reason: '八卦阵判定',
          card: judged,
          success: ok,
          detail: ok ? `判定 ${cardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${cardLabel(judged)}（黑色），八卦阵失效。`,
        };
        pushLog(next, `你触发【八卦阵】${next.lastJudge.detail}`);
        if (ok) {
          next.pending = null;
          processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
        }
      }
      return next;
    }
    if (action === 'play') {
      const idx = target.hand.findIndex((c) => canUseAsDodge(target, c));
      if (idx !== -1) {
        const [c] = target.hand.splice(idx, 1);
        next.discard.push(c);
        pushLog(next, `你打出【${SGS_CARD_META[c.kind].name}】躲过万箭齐发。`);
        next.pending = null;
        processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
        return next;
      }
    }
    next.pending = null;
    applySgsDamage(next, target.id, 1, pending.sourceId, pending.sourceCard);
    if (!isOver(next)) {
      processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
    }
    return next;
  }

  if (pending.type === 'duel') {
    const responder = next.players[pending.responderId];
    const otherId = pending.responderId === pending.sourceId ? pending.targetId : pending.sourceId;
    if (action === 'nullify' && pending.responderId === pending.targetId) {
      const nIdx = responder.hand.findIndex((c) => c.kind === 'nullify');
      if (nIdx !== -1) {
        const [nc] = responder.hand.splice(nIdx, 1);
        next.discard.push(nc);
        pushLog(next, '你打出【无懈可击】，抵消了决斗！');
        next.pending = null;
        next.phase = 'play';
        return next;
      }
    }
    if (action === 'play') {
      const idx = responder.hand.findIndex((c) => canUseAsSlash(responder, c));
      if (idx !== -1) {
        const [c] = responder.hand.splice(idx, 1);
        next.discard.push(c);
        pushLog(next, `你在决斗中打出【${SGS_CARD_META[c.kind].name}】。`);
        next.pending = null;
        resolveDuelStep(next, pending.sourceId, pending.targetId, otherId, pending.sourceCard);
        return next;
      }
    }
    next.pending = null;
    next.phase = 'play';
    applySgsDamage(next, responder.id, 1, otherId, pending.sourceCard);
    return next;
  }

  return next;
}

export function useSgsActiveSkill(
  state: SgsState,
  playerId: number,
  options?: { cardIds?: number[]; targetId?: number },
): SgsState {
  const next = cloneState(state);
  if (next.phase !== 'play' || next.turn !== playerId) return next;
  const p = next.players[playerId];
  if (!p || !p.alive || p.skillUsed) return next;

  if (p.general.id === 'sunquan') {
    const ids = options?.cardIds && options.cardIds.length > 0 ? options.cardIds : p.hand.map((c) => c.id);
    if (ids.length === 0) return next;
    let count = 0;
    for (const id of ids) {
      const removed = removeFromHand(p, id);
      if (removed) {
        next.discard.push(removed);
        count += 1;
      }
    }
    if (count > 0) {
      drawCards(next, p, count);
      p.skillUsed = true;
      pushLog(next, `${p.name} 发动【制衡】，弃 ${count} 张牌并摸 ${count} 张牌。`);
    }
    return next;
  }

  if (p.general.id === 'huatuo') {
    const redCardId = options?.cardIds?.[0] ?? p.hand.find((c) => isRedSuit(c.suit))?.id;
    const target = next.players[options?.targetId ?? playerId];
    if (redCardId === undefined || !target || !target.alive || target.hp >= target.maxHp) return next;
    const card = p.hand.find((c) => c.id === redCardId);
    if (!card || !isRedSuit(card.suit)) return next;
    removeFromHand(p, redCardId);
    next.discard.push(card);
    target.hp = Math.min(target.maxHp, target.hp + 1);
    p.skillUsed = true;
    pushLog(next, `${p.name} 发动【青囊】，弃 ${cardLabel(card)} 为 ${target.name} 回复 1 点体力。`);
    return next;
  }

  if (p.general.id === 'liubei') {
    // Either give 1 card to an ally OR discard 2 cards to heal 1 HP
    if (options?.targetId !== undefined && options.targetId !== playerId && options.cardIds?.[0] !== undefined) {
      const target = next.players[options.targetId];
      if (!target || !target.alive) return next;
      const given = removeFromHand(p, options.cardIds[0]);
      if (given) {
        target.hand.push(given);
        p.skillUsed = true;
        pushLog(next, `${p.name} 发动【仁德】，分给 ${target.name} 1 张手牌。`);
      }
      return next;
    }
    if (p.hp < p.maxHp && p.hand.length >= 2) {
      const ids = options?.cardIds && options.cardIds.length >= 2 ? options.cardIds.slice(0, 2) : [p.hand[0].id, p.hand[1].id];
      let removedCount = 0;
      for (const id of ids) {
        const c = removeFromHand(p, id);
        if (c) {
          next.discard.push(c);
          removedCount += 1;
        }
      }
      if (removedCount === 2) {
        p.hp = Math.min(p.maxHp, p.hp + 1);
        p.skillUsed = true;
        pushLog(next, `${p.name} 发动【仁德】，弃 2 张手牌回复 1 点体力。`);
      }
    }
    return next;
  }

  return next;
}

export function endSgsPlayPhase(state: SgsState): SgsState {
  const next = cloneState(state);
  if (next.phase !== 'play') return next;
  const p = next.players[next.turn];
  if (p.isHuman && p.hand.length > handLimit(p)) {
    next.phase = 'discard';
    return next;
  }
  autoDiscardToLimit(next, p);
  advanceTurn(next);
  return next;
}

export function discardSgsCard(state: SgsState, cardId: number): SgsState {
  const next = cloneState(state);
  if (next.phase !== 'discard') return next;
  const p = next.players[next.turn];
  const c = removeFromHand(p, cardId);
  if (!c) return next;
  next.discard.push(c);
  pushLog(next, `${p.name} 弃置【${SGS_CARD_META[c.kind].name}】。`);
  if (p.hand.length <= handLimit(p)) {
    advanceTurn(next);
  }
  return next;
}

function chooseAiTarget(state: SgsState, ai: SgsPlayer, candidates: SgsPlayer[]): SgsPlayer | null {
  if (candidates.length === 0) return null;
  const enemies = candidates.filter((c) => !isAlly(ai, c));
  const pool = enemies.length > 0 ? enemies : candidates;
  // Rebels prefer lord; others prefer lowest HP enemy
  if (ai.role === 'rebel') {
    const lord = pool.find((c) => c.role === 'lord');
    if (lord) return lord;
  }
  return [...pool].sort((a, b) => a.hp - b.hp)[0];
}

export function stepAiSgsTurn(state: SgsState): SgsState {
  let next = cloneState(state);
  if (next.phase !== 'play') return next;
  const ai = next.players[next.turn];
  if (!ai || ai.isHuman || !ai.alive) return next;

  // Use Sun Quan / Huatuo / Liu Bei active skill
  if (!ai.skillUsed) {
    if (ai.general.id === 'huatuo' && ai.hp < ai.maxHp && ai.hand.some((c) => isRedSuit(c.suit))) {
      next = useSgsActiveSkill(next, ai.id, { targetId: ai.id });
    } else if (ai.general.id === 'sunquan' && ai.hand.length >= 2) {
      const junk = ai.hand.filter((c) => c.kind !== 'peach' && c.kind !== 'dodge').map((c) => c.id);
      if (junk.length > 0) next = useSgsActiveSkill(next, ai.id, { cardIds: junk });
    } else if (ai.general.id === 'liubei' && ai.hp < ai.maxHp && ai.hand.length >= 3) {
      next = useSgsActiveSkill(next, ai.id);
    }
  }

  // Play up to 6 actions in one turn, pausing if human needs to respond
  for (let step = 0; step < 6; step++) {
    if (next.phase !== 'play' || next.turn !== ai.id) return next;
    const curAi = next.players[ai.id];
    if (!curAi.alive) return next;

    // 1. Peach if wounded
    const peach = curAi.hand.find((c) => c.kind === 'peach' && curAi.hp < curAi.maxHp);
    if (peach) {
      next = playSgsCard(next, curAi.id, peach.id);
      continue;
    }

    // 2. Ex Nihilo / Harvest / Peach Garden (if wounded)
    const utility = curAi.hand.find(
      (c) =>
        c.kind === 'exnihilo' ||
        c.kind === 'harvest' ||
        (c.kind === 'peachGarden' && curAi.hp < curAi.maxHp),
    );
    if (utility) {
      next = playSgsCard(next, curAi.id, utility.id);
      continue;
    }

    // 3. Equip
    const equip = curAi.hand.find((c) => SGS_CARD_META[c.kind].category === 'equip');
    if (equip) {
      next = playSgsCard(next, curAi.id, equip.id);
      continue;
    }

    // 4. Indulgence on enemy
    const indulg = curAi.hand.find((c) => c.kind === 'indulgence');
    if (indulg) {
      const cands = next.players.filter((t) => t.alive && t.id !== curAi.id && !t.judges.some((j) => j.kind === 'indulgence'));
      const tgt = chooseAiTarget(next, curAi, cands);
      if (tgt) {
        next = playSgsCard(next, curAi.id, indulg.id, tgt.id);
        continue;
      }
    }

    // 5. Snatch / Dismantle
    const snatch = curAi.hand.find((c) => c.kind === 'snatch');
    if (snatch) {
      const cands = next.players.filter(
        (t) => t.alive && t.id !== curAi.id && seatDistance(next, curAi.id, t.id) <= 1 && hasAnyCardOnField(t),
      );
      const tgt = chooseAiTarget(next, curAi, cands);
      if (tgt) {
        next = playSgsCard(next, curAi.id, snatch.id, tgt.id);
        continue;
      }
    }
    const dism = curAi.hand.find((c) => c.kind === 'dismantle');
    if (dism) {
      const cands = next.players.filter((t) => t.alive && t.id !== curAi.id && hasAnyCardOnField(t));
      const tgt = chooseAiTarget(next, curAi, cands);
      if (tgt) {
        next = playSgsCard(next, curAi.id, dism.id, tgt.id);
        continue;
      }
    }

    // 6. AOE or Duel
    const aoe = curAi.hand.find((c) => c.kind === 'barbarians' || c.kind === 'arrows');
    if (aoe) {
      next = playSgsCard(next, curAi.id, aoe.id);
      if (next.phase !== 'play') return next;
      continue;
    }

    const duel = curAi.hand.find((c) => c.kind === 'duel');
    if (duel && curAi.hand.filter((c) => canUseAsSlash(curAi, c)).length >= 1) {
      const cands = next.players.filter(
        (t) => t.alive && t.id !== curAi.id && !(t.general.id === 'zhugeliang' && t.hand.length === 0),
      );
      const tgt = chooseAiTarget(next, curAi, cands);
      if (tgt) {
        next = playSgsCard(next, curAi.id, duel.id, tgt.id);
        if (next.phase !== 'play') return next;
        continue;
      }
    }

    // 7. Slash
    if (curAi.slashesUsed < maxSlashesPerTurn(curAi)) {
      const slash = curAi.hand.find((c) => canUseAsSlash(curAi, c));
      if (slash) {
        const cands = next.players.filter((t) => canSlashTarget(next, curAi, t.id));
        const tgt = chooseAiTarget(next, curAi, cands);
        if (tgt) {
          next = playSgsCard(next, curAi.id, slash.id, tgt.id, true);
          if (next.phase !== 'play') return next;
          continue;
        }
      }
    }

    break;
  }

  if (next.phase === 'play' && next.turn === ai.id) {
    next = endSgsPlayPhase(next);
  }
  return next;
}

export function saveSgsState(state: SgsState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SGS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function loadSgsState(): SgsState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(SGS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SgsState;
    if (
      !parsed ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 2 ||
      !Array.isArray(parsed.deck) ||
      !Array.isArray(parsed.log) ||
      (parsed.mode !== 'five' && parsed.mode !== 'duel')
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
