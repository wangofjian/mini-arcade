export type SgsSuit = 'spade' | 'heart' | 'club' | 'diamond';
export type SgsRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
export type SgsFaction = 'wei' | 'shu' | 'wu' | 'qun';
export type SgsRole = 'lord' | 'loyalist' | 'rebel' | 'renegade';
export type SgsMode = 'five' | 'eight' | '3v3' | 'duel';
export type SgsTeam = 'red' | 'blue';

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
  team?: SgsTeam;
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

export type SgsCardZonePick =
  | { zone: 'hand'; index?: number }
  | { zone: 'equip'; slot: SgsEquipSlot }
  | { zone: 'judge'; cardId: number };

export interface SgsCardPickOption {
  pick: SgsCardZonePick;
  label: string;
  card?: SgsCard;
}

export interface SgsDistanceDetail {
  base: number;
  final: number;
  atkHorseName: string | null;
  defHorseName: string | null;
}

export interface SgsAoeResume {
  type: 'aoeSlash' | 'aoeDodge';
  sourceId: number;
  sourceCard?: SgsCard;
  queue: number[];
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
    }
  | {
      type: 'pickTargetCard';
      action: 'dismantle' | 'snatch';
      playerId: number;
      targetId: number;
    }
  | {
      type: 'fankui';
      playerId: number;
      sourceId: number;
      resumeAoe?: SgsAoeResume;
    }
  | {
      type: 'wugu';
      /** 打出五谷丰登的角色 */
      sourceId: number;
      /** 剩余明牌池 */
      pool: SgsCard[];
      /** 排在玩家之后、尚未选牌的存活角色（顺时针） */
      remainingOrder: number[];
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
  lastAction?: string;
  aiStepsThisTurn?: number;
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

export function getPlayerRoleLabel(mode: SgsMode, player: SgsPlayer): string {
  if (mode === '3v3') {
    const side = player.team === 'blue' ? '蓝方' : '红方';
    return `${side}·${player.role === 'lord' ? '主帅' : '前锋'}`;
  }
  return SGS_ROLE_LABEL[player.role];
}

export const SGS_EQUIP_SLOTS: SgsEquipSlot[] = ['weapon', 'armor', 'atkHorse', 'defHorse'];

export const SGS_EQUIP_SLOT_LABEL: Record<SgsEquipSlot, string> = {
  weapon: '武器',
  armor: '防具',
  atkHorse: '进攻马(-1)',
  defHorse: '防御马(+1)',
};

export const SGS_GENERALS: SgsGeneral[] = [
  { id: 'caocao', name: '曹操', faction: 'wei', maxHp: 4, skillName: '奸雄', skillDesc: '受伤后获得造成伤害的牌（无牌则摸 1 张）。' },
  { id: 'simayi', name: '司马懿', faction: 'wei', maxHp: 3, skillName: '反馈', skillDesc: '受到伤害后，可从伤害来源的手牌或装备区获得 1 张牌。' },
  { id: 'guojia', name: '郭嘉', faction: 'wei', maxHp: 3, skillName: '遗计', skillDesc: '每受到 1 点伤害，立即摸 2 张牌。' },
  { id: 'liubei', name: '刘备', faction: 'shu', maxHp: 4, skillName: '仁德', skillDesc: '出牌阶段限一次：弃 2 张手牌回 1 血，或分 1 张手牌给友方。' },
  { id: 'guanyu', name: '关羽', faction: 'shu', maxHp: 4, skillName: '武圣', skillDesc: '可将任意一张红色牌（含手牌与装备区）当【杀】使用或打出。' },
  { id: 'zhangfei', name: '张飞', faction: 'shu', maxHp: 4, skillName: '咆哮', skillDesc: '出牌阶段使用【杀】无次数限制。' },
  { id: 'zhaoyun', name: '赵云', faction: 'shu', maxHp: 4, skillName: '龙胆', skillDesc: '【杀】可当【闪】打出，【闪】可当【杀】使用。' },
  { id: 'zhugeliang', name: '诸葛亮', faction: 'shu', maxHp: 3, skillName: '观星·空城', skillDesc: '回合开始观星 2 张牌；无手牌时不能成为【杀】或【决斗】目标。' },
  { id: 'sunquan', name: '孙权', faction: 'wu', maxHp: 4, skillName: '制衡', skillDesc: '出牌阶段限一次，可弃置任意张手牌和/或装备区牌，摸等量牌。' },
  { id: 'zhouyu', name: '周瑜', faction: 'wu', maxHp: 3, skillName: '英姿', skillDesc: '摸牌阶段多摸 1 张牌（每回合摸 3 张）。' },
  { id: 'lvbu', name: '吕布', faction: 'qun', maxHp: 4, skillName: '无双', skillDesc: '你打出的【杀】需要目标连续打出 2 张【闪】才能抵消。' },
  { id: 'huatuo', name: '华佗', faction: 'qun', maxHp: 3, skillName: '青囊·急救', skillDesc: '出牌阶段限一次弃任意 1 张手牌回 1 血；回合外可用任意红色牌（含装备）当【桃】救濒死角色。' },
];

export const SGS_CARD_META: Record<
  SgsCardKind,
  { name: string; category: SgsCardCategory; desc: string; slot?: SgsEquipSlot; range?: number }
> = {
  slash: { name: '杀', category: 'basic', desc: '对攻击范围内的 1 名角色造成 1 点伤害（需用【闪】抵消）。' },
  dodge: { name: '闪', category: 'basic', desc: '响应【杀】或【万箭齐发】，抵消本次攻击。' },
  peach: { name: '桃', category: 'basic', desc: '回复 1 点体力，或在濒死时救回 1 点体力。' },
  dismantle: { name: '过河拆桥', category: 'trick', desc: '选择并弃置任意 1 名其他角色的手牌、装备或判定区 1 张牌。' },
  snatch: { name: '顺手牵羊', category: 'trick', desc: '对距离 1 以内的其他角色，选择并顺走其手牌、装备或判定区 1 张牌。' },
  exnihilo: { name: '无中生有', category: 'trick', desc: '立即摸 2 张牌。' },
  duel: { name: '决斗', category: 'trick', desc: '与目标轮流打出【杀】，先无【杀】者受 1 点伤害。' },
  barbarians: { name: '南蛮入侵', category: 'trick', desc: '所有其他角色依次打出【杀】，否则受 1 点伤害。' },
  arrows: { name: '万箭齐发', category: 'trick', desc: '所有其他角色依次打出【闪】，否则受 1 点伤害。' },
  peachGarden: { name: '桃园结义', category: 'trick', desc: '所有已受伤角色各回复 1 点体力。' },
  harvest: { name: '五谷丰登', category: 'trick', desc: '亮出等同于存活人数的牌，从使用者开始依次各挑选 1 张。' },
  nullify: { name: '无懈可击', category: 'trick', desc: '抵消一张锦囊牌对你产生的效果。' },
  indulgence: { name: '乐不思蜀', category: 'delay', desc: '置入目标判定区；若判定牌不为红桃，跳过出牌阶段。' },
  lightning: { name: '闪电', category: 'delay', desc: '置入判定区；若判定为 ♠2-9 受 3 点雷伤，否则传给下家。' },
  crossbow: { name: '诸葛连弩', category: 'equip', slot: 'weapon', range: 1, desc: '攻击范围 1，出牌阶段使用【杀】无次数限制。' },
  blade: { name: '青龙偃月刀', category: 'equip', slot: 'weapon', range: 3, desc: '攻击范围 3；【杀】被闪避后可再追出一张【杀】。' },
  eightDiagram: { name: '八卦阵', category: 'equip', slot: 'armor', desc: '需出【闪】时可判定：红色花色视为打出【闪】。' },
  chitu: { name: '赤兔', category: 'equip', slot: 'atkHorse', desc: '进攻马（-1）：你计算与其他角色的距离 -1。' },
  dilu: { name: '的卢', category: 'equip', slot: 'defHorse', desc: '防御马（+1）：其他角色计算与你的距离 +1。' },
};

const AI_NAMES = ['Alex', 'Maya', 'Leo', 'Chloe', 'Sam', 'Nina', 'Max', 'Ruby', 'Ben', 'Zoe', 'Jack', 'Lily'];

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
  return `${SGS_CARD_META[card.kind].name}（${suitText(card.suit)}${rankText(card.rank)}）`;
}

function nextRand(state: { rngState: number }): number {
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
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
  const specs: Array<[SgsCardKind, SgsSuit, SgsRank]> = [
    // 22 张杀
    ['slash', 'spade', 7], ['slash', 'spade', 8], ['slash', 'spade', 9], ['slash', 'spade', 10],
    ['slash', 'spade', 8], ['slash', 'spade', 9], ['slash', 'club', 2], ['slash', 'club', 3],
    ['slash', 'club', 4], ['slash', 'club', 5], ['slash', 'club', 6], ['slash', 'club', 7],
    ['slash', 'club', 8], ['slash', 'club', 9], ['slash', 'club', 10], ['slash', 'club', 11],
    ['slash', 'heart', 10], ['slash', 'heart', 10], ['slash', 'heart', 11],
    ['slash', 'diamond', 6], ['slash', 'diamond', 7], ['slash', 'diamond', 8],
    // 14 张闪
    ['dodge', 'heart', 2], ['dodge', 'heart', 2], ['dodge', 'heart', 13],
    ['dodge', 'diamond', 2], ['dodge', 'diamond', 2], ['dodge', 'diamond', 3],
    ['dodge', 'diamond', 4], ['dodge', 'diamond', 5], ['dodge', 'diamond', 6],
    ['dodge', 'diamond', 7], ['dodge', 'diamond', 8], ['dodge', 'diamond', 9],
    ['dodge', 'diamond', 10], ['dodge', 'diamond', 11],
    // 8 张桃
    ['peach', 'heart', 3], ['peach', 'heart', 4], ['peach', 'heart', 6], ['peach', 'heart', 7],
    ['peach', 'heart', 8], ['peach', 'heart', 9], ['peach', 'heart', 12], ['peach', 'diamond', 12],
    // 经典锦囊
    ['dismantle', 'spade', 3], ['dismantle', 'spade', 4], ['dismantle', 'club', 3], ['dismantle', 'heart', 12],
    ['snatch', 'spade', 3], ['snatch', 'spade', 4], ['snatch', 'diamond', 3], ['snatch', 'diamond', 4],
    ['exnihilo', 'heart', 7], ['exnihilo', 'heart', 8], ['exnihilo', 'heart', 9], ['exnihilo', 'heart', 11],
    ['duel', 'spade', 1], ['duel', 'club', 1], ['duel', 'diamond', 1],
    ['barbarians', 'spade', 7], ['barbarians', 'club', 7],
    ['arrows', 'heart', 1],
    ['peachGarden', 'heart', 1],
    ['harvest', 'heart', 3],
    ['nullify', 'spade', 11], ['nullify', 'club', 12], ['nullify', 'club', 13],
    // 延时锦囊（判定区）
    ['indulgence', 'spade', 6], ['indulgence', 'club', 6], ['indulgence', 'heart', 6],
    ['lightning', 'spade', 1], ['lightning', 'heart', 12],
    // 装备牌
    ['crossbow', 'club', 1], ['crossbow', 'diamond', 1],
    ['blade', 'spade', 5], ['blade', 'spade', 5],
    ['eightDiagram', 'spade', 2], ['eightDiagram', 'club', 2],
    ['chitu', 'heart', 5], ['chitu', 'diamond', 13],
    ['dilu', 'club', 5], ['dilu', 'spade', 5],
  ];

  const deck: SgsCard[] = specs.map(([kind, suit, rank], idx) => ({
    id: idx + 1,
    kind,
    suit,
    rank,
  }));
  return shuffleWith(deck, rng);
}

function isOver(state: SgsState): boolean {
  return state.phase === 'over';
}

function pushLog(state: SgsState, line: string): void {
  state.log = [line, ...state.log].slice(0, 60);
}

function setLastAction(state: SgsState, text: string): void {
  state.lastAction = text;
}

export function drawCards(state: SgsState, player: SgsPlayer, count: number): SgsCard[] {
  const drawn: SgsCard[] = [];
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) break;
      state.deck = shuffleWith(state.discard, state);
      state.discard = [];
      pushLog(state, '牌堆已空，重新洗入弃牌堆。');
    }
    const c = state.deck.pop();
    if (!c) break;
    player.hand.push(c);
    drawn.push(c);
  }
  return drawn;
}

export function drawJudgeCard(state: SgsState): SgsCard | null {
  if (state.deck.length === 0 && state.discard.length > 0) {
    state.deck = shuffleWith(state.discard, state);
    state.discard = [];
  }
  const c = state.deck.pop() ?? null;
  if (c) state.discard.push(c);
  return c;
}

export function baseSeatDistance(state: SgsState, fromId: number, toId: number): number {
  if (fromId === toId) return 0;
  const aliveIds = state.players.filter((p) => p.alive).map((p) => p.id);
  const i = aliveIds.indexOf(fromId);
  const j = aliveIds.indexOf(toId);
  if (i === -1 || j === -1) return 99;
  const n = aliveIds.length;
  return Math.min((j - i + n) % n, (i - j + n) % n);
}

export function getDistanceDetail(state: SgsState, fromId: number, toId: number): SgsDistanceDetail {
  if (fromId === toId) {
    return { base: 0, final: 0, atkHorseName: null, defHorseName: null };
  }
  const base = baseSeatDistance(state, fromId, toId);
  if (base >= 99) {
    return { base: 99, final: 99, atkHorseName: null, defHorseName: null };
  }
  const from = state.players[fromId];
  const to = state.players[toId];
  const atkHorseName = from?.equip.atkHorse ? SGS_CARD_META[from.equip.atkHorse.kind].name : null;
  const defHorseName = to?.equip.defHorse ? SGS_CARD_META[to.equip.defHorse.kind].name : null;
  let dist = base;
  if (atkHorseName) dist -= 1;
  if (defHorseName) dist += 1;
  return {
    base,
    final: Math.max(1, dist),
    atkHorseName,
    defHorseName,
  };
}

export function seatDistance(state: SgsState, fromId: number, toId: number): number {
  return getDistanceDetail(state, fromId, toId).final;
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

export function hasAnySlashCard(player: SgsPlayer): boolean {
  if (player.hand.some((c) => canUseAsSlash(player, c))) return true;
  if (player.general.id === 'guanyu') {
    return SGS_EQUIP_SLOTS.some((slot) => {
      const eq = player.equip[slot];
      return Boolean(eq && isRedSuit(eq.suit));
    });
  }
  return false;
}

export function hasAnyCardOnField(p: SgsPlayer): boolean {
  return (
    p.hand.length > 0 ||
    Boolean(p.equip.weapon || p.equip.armor || p.equip.atkHorse || p.equip.defHorse) ||
    p.judges.length > 0
  );
}

/** 目标身上可被拆/顺/反馈的牌总数（每张手牌单独计 1 张）。 */
export function countSgsPickableCards(target: SgsPlayer, includeJudges: boolean): number {
  let n = target.hand.length;
  for (const slot of SGS_EQUIP_SLOTS) if (target.equip[slot]) n += 1;
  if (includeJudges) n += target.judges.length;
  return n;
}

export function getSelectableTargetCards(target: SgsPlayer, includeJudges: boolean): SgsCardPickOption[] {
  const options: SgsCardPickOption[] = [];
  for (let i = 0; i < target.hand.length; i++) {
    options.push({
      pick: { zone: 'hand', index: i },
      label: `🂠 手牌 ${i + 1}`,
    });
  }
  for (const slot of SGS_EQUIP_SLOTS) {
    const eq = target.equip[slot];
    if (eq) {
      options.push({
        pick: { zone: 'equip', slot },
        label: `${SGS_EQUIP_SLOT_LABEL[slot]}：${suitText(eq.suit)}${rankText(eq.rank)} ${SGS_CARD_META[eq.kind].name}`,
        card: eq,
      });
    }
  }
  if (includeJudges) {
    for (const j of target.judges) {
      options.push({
        pick: { zone: 'judge', cardId: j.id },
        label: `判定：${suitText(j.suit)}${rankText(j.rank)} ${SGS_CARD_META[j.kind].name}`,
        card: j,
      });
    }
  }
  return options;
}

function findPlayerEquipSlot(player: SgsPlayer, cardId: number): SgsEquipSlot | null {
  for (const slot of SGS_EQUIP_SLOTS) {
    if (player.equip[slot]?.id === cardId) return slot;
  }
  return null;
}

export function canUseEquipAsWushengSlash(
  state: SgsState,
  player: SgsPlayer,
  slot: SgsEquipSlot,
  targetId?: number,
): { ok: boolean; reason?: string } {
  if (player.general.id !== 'guanyu') return { ok: false, reason: '非关羽不可用装备发动武圣' };
  const eq = player.equip[slot];
  if (!eq) return { ok: false, reason: '该槽位无装备' };
  if (!isRedSuit(eq.suit)) return { ok: false, reason: '武圣仅可将红色牌当【杀】' };

  const withoutEquip: SgsPlayer = {
    ...player,
    equip: { ...player.equip, [slot]: null },
  };
  if (player.slashesUsed >= maxSlashesPerTurn(withoutEquip)) {
    return {
      ok: false,
      reason: slot === 'weapon' && eq.kind === 'crossbow' ? '已依赖诸葛连弩出杀，不可将连弩当【杀】' : '本回合出杀已达上限',
    };
  }

  const rangeWithout = attackRange(withoutEquip);
  const checkTarget = (t: SgsPlayer): { ok: boolean; reason?: string } => {
    if (!t.alive) return { ok: false, reason: '已阵亡' };
    if (t.id === player.id) return { ok: false, reason: '不能指定自己' };
    if (t.general.id === 'zhugeliang' && t.hand.length === 0) return { ok: false, reason: '空城不可选' };
    const base = baseSeatDistance(state, player.id, t.id);
    let dist = base;
    if (withoutEquip.equip.atkHorse) dist -= 1;
    if (t.equip.defHorse) dist += 1;
    const finalDist = Math.max(1, dist);
    if (finalDist > rangeWithout) {
      return {
        ok: false,
        reason: `卸下${SGS_CARD_META[eq.kind].name}后距 ${finalDist} > 攻距 ${rangeWithout}，够不着`,
      };
    }
    return { ok: true };
  };

  if (targetId !== undefined) {
    const t = state.players[targetId];
    if (!t) return { ok: false, reason: '无效目标' };
    return checkTarget(t);
  }

  const anyValid = state.players.some((t) => t.id !== player.id && checkTarget(t).ok);
  if (!anyValid) {
    return { ok: false, reason: `卸下${SGS_CARD_META[eq.kind].name}后无攻击范围内的目标` };
  }
  return { ok: true };
}

export function getTargetInvalidReason(
  state: SgsState,
  playerId: number,
  card: SgsCard,
  targetId: number,
  equipSlot?: SgsEquipSlot,
): string | null {
  const p = state.players[playerId];
  const t = state.players[targetId];
  if (!p || !p.alive) return '无法出牌';
  if (!t || !t.alive) return '已阵亡';
  if (t.id === p.id) return '不能指定自己';

  if (equipSlot) {
    const res = canUseEquipAsWushengSlash(state, p, equipSlot, targetId);
    return res.ok ? null : (res.reason ?? '不可指定');
  }

  const isWushengOther =
    p.general.id === 'guanyu' &&
    isRedSuit(card.suit) &&
    (card.kind === 'peach' || SGS_CARD_META[card.kind].category === 'equip' || card.kind === 'dodge');
  const isLongdanSlash = p.general.id === 'zhaoyun' && card.kind === 'dodge';

  if (card.kind === 'slash' || isWushengOther || isLongdanSlash) {
    if (p.slashesUsed >= maxSlashesPerTurn(p)) return '本回合出杀已达上限';
    if (t.general.id === 'zhugeliang' && t.hand.length === 0) return '空城不可选';
    const dist = seatDistance(state, p.id, t.id);
    const range = attackRange(p);
    if (dist > range) return `距 ${dist} > 攻距 ${range}，够不着`;
    return null;
  }

  if (card.kind === 'snatch') {
    const dist = seatDistance(state, p.id, t.id);
    if (dist > 1) return `顺手需距 1（当前距 ${dist}）`;
    if (!hasAnyCardOnField(t)) return '无牌可顺';
    return null;
  }

  if (card.kind === 'dismantle') {
    if (!hasAnyCardOnField(t)) return '无牌可拆';
    return null;
  }

  if (card.kind === 'duel') {
    if (t.general.id === 'zhugeliang' && t.hand.length === 0) return '空城不可选';
    return null;
  }

  if (card.kind === 'indulgence') {
    if (t.judges.some((j) => j.kind === 'indulgence')) return '已有乐不思蜀';
    return null;
  }

  return null;
}

export function canPlaySgsCard(state: SgsState, playerId: number, card: SgsCard, targetId?: number): boolean {
  if (state.phase !== 'play' || state.turn !== playerId) return false;
  const p = state.players[playerId];
  if (!p || !p.alive) return false;

  // Check if card is in equipment zone (Guan Yu Wusheng)
  const equipSlot = findPlayerEquipSlot(p, card.id);
  if (equipSlot) {
    return canUseEquipAsWushengSlash(state, p, equipSlot, targetId).ok;
  }

  const isSlash = canUseAsSlash(p, card);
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

function removeFromHandOrEquip(player: SgsPlayer, cardId: number): { card: SgsCard; from: 'hand' | SgsEquipSlot } | null {
  const handCard = removeFromHand(player, cardId);
  if (handCard) return { card: handCard, from: 'hand' };
  for (const slot of SGS_EQUIP_SLOTS) {
    const eq = player.equip[slot];
    if (eq && eq.id === cardId) {
      player.equip[slot] = null;
      return { card: eq, from: slot };
    }
  }
  return null;
}

function removeOneRedCardForJijiu(player: SgsPlayer): { card: SgsCard; fromEquip: boolean } | null {
  const hIdx = player.hand.findIndex((c) => isRedSuit(c.suit));
  if (hIdx !== -1) {
    const [card] = player.hand.splice(hIdx, 1);
    return { card, fromEquip: false };
  }
  for (const slot of SGS_EQUIP_SLOTS) {
    const eq = player.equip[slot];
    if (eq && isRedSuit(eq.suit)) {
      player.equip[slot] = null;
      return { card: eq, fromEquip: true };
    }
  }
  return null;
}

function checkWinner(state: SgsState): boolean {
  const alive = state.players.filter((p) => p.alive);
  if (state.mode === 'duel') {
    if (alive.length <= 1) {
      state.phase = 'over';
      state.pending = null;
      const w = alive[0];
      state.winnerText = w ? `${w.name}（${w.general.name}）赢得 1v1 单挑！` : '双方同归于尽。';
      pushLog(state, state.winnerText);
      setLastAction(state, state.winnerText);
      return true;
    }
    return false;
  }

  if (state.mode === '3v3') {
    const redLord = state.players.find((p) => p.team === 'red' && p.role === 'lord');
    const blueLord = state.players.find((p) => p.team === 'blue' && p.role === 'lord');
    const redAlive = alive.filter((p) => p.team === 'red').length;
    const blueAlive = alive.filter((p) => p.team === 'blue').length;
    if (!blueLord || !blueLord.alive || blueAlive === 0) {
      state.phase = 'over';
      state.pending = null;
      state.winnerText = '蓝方主帅阵亡，红方阵营获胜！';
      pushLog(state, state.winnerText);
      setLastAction(state, state.winnerText);
      return true;
    }
    if (!redLord || !redLord.alive || redAlive === 0) {
      state.phase = 'over';
      state.pending = null;
      state.winnerText = '红方主帅阵亡，蓝方阵营获胜！';
      pushLog(state, state.winnerText);
      setLastAction(state, state.winnerText);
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
    setLastAction(state, state.winnerText);
    return true;
  }

  if (rebelsAlive === 0 && renegadeAlive === 0) {
    state.phase = 'over';
    state.pending = null;
    for (const p of state.players) p.roleRevealed = true;
    state.winnerText = '反贼与内奸全灭，主公与忠臣获胜！';
    pushLog(state, state.winnerText);
    setLastAction(state, state.winnerText);
    return true;
  }
  return false;
}

function executeCardPick(
  state: SgsState,
  target: SgsPlayer,
  pick: SgsCardZonePick,
): { card: SgsCard; zoneLabel: string } | null {
  if (pick.zone === 'hand') {
    if (target.hand.length === 0) return null;
    const idx =
      pick.index !== undefined && pick.index >= 0 && pick.index < target.hand.length
        ? pick.index
        : Math.floor(nextRand(state) * target.hand.length);
    const [card] = target.hand.splice(idx, 1);
    return { card, zoneLabel: '手牌' };
  }
  if (pick.zone === 'equip') {
    const eq = target.equip[pick.slot];
    if (!eq) return null;
    target.equip[pick.slot] = null;
    return { card: eq, zoneLabel: `装备区(${SGS_EQUIP_SLOT_LABEL[pick.slot]})` };
  }
  if (pick.zone === 'judge') {
    const idx = target.judges.findIndex((j) => j.id === pick.cardId);
    if (idx === -1) return null;
    const [card] = target.judges.splice(idx, 1);
    return { card, zoneLabel: '判定区' };
  }
  return null;
}

function pickBestFankuiOptionForAi(target: SgsPlayer): SgsCardZonePick | null {
  if (target.equip.armor) return { zone: 'equip', slot: 'armor' };
  if (target.equip.weapon) return { zone: 'equip', slot: 'weapon' };
  if (target.equip.defHorse) return { zone: 'equip', slot: 'defHorse' };
  if (target.equip.atkHorse) return { zone: 'equip', slot: 'atkHorse' };
  if (target.hand.length > 0) return { zone: 'hand' };
  return null;
}

export function applySgsDamage(
  state: SgsState,
  targetId: number,
  amount: number,
  sourceId: number | null,
  sourceCard?: SgsCard,
  resumeAoe?: SgsAoeResume,
): void {
  const target = state.players[targetId];
  if (!target || !target.alive || amount <= 0) return;
  target.hp -= amount;
  pushLog(state, `${target.name}（${target.general.name}）受到 ${amount} 点伤害（剩余体力 ${target.hp}）。`);

  // Dying rescue with peach or Hua Tuo's 【急救】(outside Hua Tuo's turn, any red card from hand or equip)
  while (target.hp <= 0) {
    const peachIdx = target.hand.findIndex((c) => c.kind === 'peach');
    if (peachIdx !== -1) {
      const [peach] = target.hand.splice(peachIdx, 1);
      state.discard.push(peach);
      target.hp += 1;
      pushLog(state, `${target.name} 濒死自救，打出【桃】回复 1 点体力。`);
      continue;
    }
    if (target.general.id === 'huatuo' && state.turn !== target.id) {
      const jijiu = removeOneRedCardForJijiu(target);
      if (jijiu) {
        state.discard.push(jijiu.card);
        target.hp += 1;
        pushLog(
          state,
          `${target.name} 回合外发动【急救】，将${jijiu.fromEquip ? '装备区' : ''} ${cardLabel(jijiu.card)} 当【桃】自救回复 1 血！`,
        );
        continue;
      }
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
    // Ally Hua Tuo 【急救】 outside Hua Tuo's turn
    const huatuoRescuer = state.players.find(
      (p) =>
        p.alive &&
        p.id !== target.id &&
        p.general.id === 'huatuo' &&
        state.turn !== p.id &&
        isAlly(p, target) &&
        (p.hand.some((c) => isRedSuit(c.suit)) ||
          SGS_EQUIP_SLOTS.some((slot) => Boolean(p.equip[slot] && isRedSuit(p.equip[slot]!.suit)))),
    );
    if (huatuoRescuer) {
      const jijiu = removeOneRedCardForJijiu(huatuoRescuer);
      if (jijiu) {
        state.discard.push(jijiu.card);
        target.hp += 1;
        pushLog(
          state,
          `${huatuoRescuer.name} 回合外发动【急救】，将${jijiu.fromEquip ? '装备区' : ''} ${cardLabel(jijiu.card)} 当【桃】救回 ${target.name}！`,
        );
        continue;
      }
    }
    break;
  }

  if (target.hp <= 0) {
    target.alive = false;
    target.roleRevealed = true;
    state.discard.push(...target.hand, ...target.judges);
    for (const slot of SGS_EQUIP_SLOTS) {
      if (target.equip[slot]) {
        state.discard.push(target.equip[slot]!);
        target.equip[slot] = null;
      }
    }
    target.hand = [];
    target.judges = [];
    pushLog(state, `${target.name}（${target.general.name} · ${getPlayerRoleLabel(state.mode, target)}）阵亡！`);
    setLastAction(state, `${target.name}（${target.general.name}）阵亡！`);

    if (sourceId !== null) {
      const killer = state.players[sourceId];
      if (killer && killer.alive) {
        if (state.mode === '3v3') {
          if (!isAlly(killer, target)) {
            drawCards(state, killer, 3);
            pushLog(state, `${killer.name} 击破敌方武将，奖励摸 3 张牌。`);
          }
        } else if (target.role === 'rebel') {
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
    if (src && src.alive) {
      const options = getSelectableTargetCards(src, false);
      if (options.length > 0) {
        if (target.isHuman && countSgsPickableCards(src, false) >= 2) {
          state.phase = 'respond';
          state.pending = {
            type: 'fankui',
            playerId: target.id,
            sourceId: src.id,
            resumeAoe,
          };
          pushLog(state, `${target.name} 可发动【反馈】，请选择获得 ${src.name} 的 1 张手牌或装备牌。`);
        } else {
          const chosenPick = target.isHuman ? options[0].pick : pickBestFankuiOptionForAi(src);
          if (chosenPick) {
            const taken = executeCardPick(state, src, chosenPick);
            if (taken) {
              target.hand.push(taken.card);
              pushLog(
                state,
                `${target.name} 发动【反馈】，获得了 ${src.name} 的${taken.zoneLabel}${taken.zoneLabel === '手牌' ? ' 1 张' : ` ${cardLabel(taken.card)}`}。`,
              );
            }
          }
        }
      }
    }
  } else if (target.general.id === 'guojia') {
    drawCards(state, target, amount * 2);
    pushLog(state, `${target.name} 发动【遗计】，摸 ${amount * 2} 张牌。`);
  }
}

function isAlly(a: SgsPlayer, b: SgsPlayer): boolean {
  if (a.id === b.id) return true;
  if (a.team && b.team) return a.team === b.team;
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
  setLastAction(state, `${target.name} 打出【无懈可击】抵消了【${trickName}】`);
  return true;
}

function takeOneCardFromTarget(state: SgsState, target: SgsPlayer): { card: SgsCard; zoneLabel: string } | null {
  if (target.judges.length > 0) {
    const card = target.judges.pop()!;
    return { card, zoneLabel: '判定区' };
  }
  if (target.equip.armor) {
    const card = target.equip.armor;
    target.equip.armor = null;
    return { card, zoneLabel: '装备区(防具)' };
  }
  if (target.equip.weapon) {
    const card = target.equip.weapon;
    target.equip.weapon = null;
    return { card, zoneLabel: '装备区(武器)' };
  }
  if (target.equip.defHorse) {
    const card = target.equip.defHorse;
    target.equip.defHorse = null;
    return { card, zoneLabel: '装备区(防御马)' };
  }
  if (target.equip.atkHorse) {
    const card = target.equip.atkHorse;
    target.equip.atkHorse = null;
    return { card, zoneLabel: '装备区(进攻马)' };
  }
  if (target.hand.length > 0) {
    const idx = Math.floor(nextRand(state) * target.hand.length);
    const card = target.hand.splice(idx, 1)[0];
    if (card) return { card, zoneLabel: '手牌' };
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

  const count = mode === 'duel' ? 2 : mode === 'eight' ? 8 : mode === '3v3' ? 6 : 5;
  const roles: SgsRole[] =
    mode === 'duel'
      ? ['lord', 'rebel']
      : mode === 'eight'
        ? shuffleWith(['lord', 'loyalist', 'loyalist', 'rebel', 'rebel', 'rebel', 'rebel', 'renegade'] as SgsRole[], rng)
        : mode === '3v3'
          ? ['lord', 'loyalist', 'loyalist', 'lord', 'loyalist', 'loyalist']
          : shuffleWith(['lord', 'loyalist', 'rebel', 'rebel', 'renegade'] as SgsRole[], rng);
  const teams: Array<SgsTeam | undefined> =
    mode === '3v3' ? ['red', 'blue', 'red', 'blue', 'red', 'blue'] : Array.from({ length: count }, () => undefined);

  const players: SgsPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const gen = i === 0 ? humanGeneral : othersPool[i - 1];
    const role = roles[i];
    const team = teams[i];
    const isBossHp = (mode === 'five' || mode === 'eight' || mode === '3v3') && role === 'lord';
    const maxHp = isBossHp ? gen.maxHp + 1 : gen.maxHp;
    players.push({
      id: i,
      name: i === 0 ? '你' : namesPool[i - 1],
      isHuman: i === 0,
      role,
      team,
      roleRevealed: i === 0 || role === 'lord' || mode === 'duel' || mode === '3v3',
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

  const lordIdx = mode === 'five' || mode === 'eight' ? players.findIndex((p) => p.role === 'lord') : 0;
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
    lastAction: '',
    aiStepsThisTurn: 0,
    log: [],
    winnerText: null,
    rngState: rng.rngState,
  };

  for (const p of state.players) {
    drawCards(state, p, 4);
  }
  const openMsg =
    mode === 'five'
      ? `五人身份局开战！你是【${SGS_ROLE_LABEL[players[0].role]}】${players[0].general.name}，主公 ${players[state.turn].name} 先手。`
      : mode === 'eight'
        ? `八人身份局开战！你是【${SGS_ROLE_LABEL[players[0].role]}】${players[0].general.name}，主公 ${players[state.turn].name} 先手。`
        : mode === '3v3'
          ? `3v3 阵营战开战！你担任【红方主帅】${players[0].general.name}，击破蓝方主帅即可获胜。`
          : `1v1 单挑开战！${players[0].general.name} 对阵 ${players[1].general.name}。`;
  pushLog(state, openMsg);
  setLastAction(state, openMsg);

  beginTurn(state, state.turn);
  return state;
}

function runJudgePhase(state: SgsState, player: SgsPlayer): { skipPlay: boolean } {
  let skipPlay = false;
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
      setLastAction(state, `${player.name}【闪电】${hit ? '命中受 3 伤' : '未命中，传给下家'}`);
      if (hit) {
        state.discard.push(delayCard);
        applySgsDamage(state, player.id, 3, null);
      } else {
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
      setLastAction(state, `${player.name}【乐不思蜀】${escaped ? '红桃失效' : '生效，跳过出牌'}`);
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
  state.aiStepsThisTurn = 0;

  if (p.general.id === 'zhugeliang' && p.isHuman && state.deck.length >= 2 && p.judges.length === 0) {
    const c1 = state.deck.pop()!;
    const c2 = state.deck.pop()!;
    state.phase = 'respond';
    state.pending = { type: 'guanxing', playerId: p.id, cards: [c1, c2] };
    pushLog(state, '你发动【观星】，查看牌堆顶 2 张牌。');
    setLastAction(state, '诸葛亮发动【观星】');
    return;
  }

  finishBeginTurnAfterGuanxing(state, p);
}

function finishBeginTurnAfterGuanxing(state: SgsState, p: SgsPlayer): void {
  const { skipPlay } = runJudgePhase(state, p);
  if (state.phase === 'over') return;
  if (!p.alive) {
    advanceTurn(state);
    return;
  }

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
  for (const c of bottomCards) next.deck.unshift(c);
  for (let i = topCards.length - 1; i >= 0; i--) next.deck.push(topCards[i]);
  next.pending = null;
  pushLog(next, `${p.name}【观星】将 ${topCards.length} 张牌留在牌堆顶，${bottomCards.length} 张置底。`);
  setLastAction(next, `你完成【观星】（留顶 ${topCards.length} / 置底 ${bottomCards.length}）`);
  finishBeginTurnAfterGuanxing(next, p);
  return ensureSgsStateInvariant(next);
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
    setLastAction(state, `${attacker.name} 对你打出【杀】，请响应`);
    return;
  }

  // AI target responds
  let dodged = 0;
  let dodgedByDiagram = false;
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
      if (ok) {
        dodged += 1;
        dodgedByDiagram = true;
      }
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
    const reasonText = dodgedByDiagram && needed === 1 ? '触发【八卦阵】判定红牌闪避' : '被【闪】抵消';
    pushLog(state, `${attacker.name} 的【杀】被 ${target.name} 闪避。`);
    setLastAction(state, `${attacker.name} 对 ${target.name} 出【杀】→ ${reasonText}`);
    if (canBladeChase && !isBladeChase && attacker.alive && target.alive) {
      const hasMoreSlash = hasAnySlashCard(attacker);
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
    setLastAction(state, `${attacker.name} 对 ${target.name} 出【杀】→ 命中（-1 血）`);
    applySgsDamage(state, target.id, 1, attacker.id, slashCard);
  }
}


function drawOneFromDeck(state: SgsState): SgsCard | null {
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = shuffleWith(state.discard, state);
    state.discard = [];
    pushLog(state, '牌堆已空，重新洗入弃牌堆。');
  }
  return state.deck.pop() ?? null;
}

function wuguCardText(card: SgsCard): string {
  return `${suitText(card.suit)}${rankText(card.rank)} ${SGS_CARD_META[card.kind].name}`;
}

function aiWuguScore(state: SgsState, ai: SgsPlayer, card: SgsCard): number {
  const cat = SGS_CARD_META[card.kind].category;
  if (card.kind === 'peach') return ai.hp < ai.maxHp ? 100 : 70;
  if (cat === 'equip') {
    const slot = SGS_CARD_META[card.kind].slot;
    return slot && !ai.equip[slot] ? 80 : 45;
  }
  if (card.kind === 'dodge') return 65;
  if (card.kind === 'slash') return 60;
  if (card.kind === 'nullify') return 55;
  if (cat === 'trick') return 50;
  if (card.kind === 'exnihilo') return 75;
  void state;
  return 30;
}

function aiPickWugu(state: SgsState, ai: SgsPlayer, pool: SgsCard[]): void {
  if (pool.length === 0) return;
  let best = 0;
  for (let i = 1; i < pool.length; i++) {
    if (aiWuguScore(state, ai, pool[i]) > aiWuguScore(state, ai, pool[best])) best = i;
  }
  const [card] = pool.splice(best, 1);
  ai.hand.push(card);
  const msg = `${ai.name} 通过【五谷丰登】选走了 ${wuguCardText(card)}`;
  pushLog(state, `${msg}。`);
  setLastAction(state, msg);
}

function finishSgsHarvest(state: SgsState, pool: SgsCard[]): void {
  if (pool.length > 0) {
    state.discard.push(...pool);
    pushLog(state, `【五谷丰登】剩余 ${pool.length} 张明牌置入弃牌堆。`);
  }
  pool.length = 0;
  state.pending = null;
  if (state.phase !== 'over') state.phase = 'play';
}

/** 从 order 依次让电脑选牌；遇到存活的玩家则暂停进入 wugu pending。 */
function continueSgsHarvest(state: SgsState, sourceId: number, pool: SgsCard[], order: number[]): void {
  for (let i = 0; i < order.length; i++) {
    if (pool.length === 0) break;
    const pl = state.players[order[i]];
    if (!pl || !pl.alive) continue;
    if (pl.isHuman) {
      state.phase = 'respond';
      state.pending = { type: 'wugu', sourceId, pool: [...pool], remainingOrder: order.slice(i + 1) };
      const msg = '【五谷丰登】轮到你，请从明牌中挑选 1 张';
      pushLog(state, `${msg}。`);
      setLastAction(state, msg);
      return;
    }
    aiPickWugu(state, pl, pool);
  }
  finishSgsHarvest(state, pool);
}

function startSgsHarvest(state: SgsState, p: SgsPlayer): void {
  const order: number[] = [];
  const n = state.players.length;
  for (let step = 0; step < n; step++) {
    const pl = state.players[(p.id + step) % n];
    if (pl.alive) order.push(pl.id);
  }
  const pool: SgsCard[] = [];
  for (let i = 0; i < order.length; i++) {
    const c = drawOneFromDeck(state);
    if (!c) break;
    pool.push(c);
  }
  const msg = `${p.name} 使用【五谷丰登】，亮出 ${pool.length} 张牌：${pool.map(wuguCardText).join('、')}`;
  pushLog(state, `${msg}。`);
  setLastAction(state, msg);
  continueSgsHarvest(state, p.id, pool, order);
}

export function resolveSgsWuguPick(state: SgsState, cardId: number): SgsState {
  const next = cloneState(state);
  const pending = next.pending;
  if (!pending || pending.type !== 'wugu' || next.phase !== 'respond') return next;
  const idx = pending.pool.findIndex((c) => c.id === cardId);
  if (idx === -1) return next;
  const human = next.players.find((pl) => pl.isHuman);
  if (!human) return next;
  const pool = [...pending.pool];
  const [card] = pool.splice(idx, 1);
  human.hand.push(card);
  const msg = `你通过【五谷丰登】选走了 ${wuguCardText(card)}`;
  pushLog(next, `${msg}。`);
  setLastAction(next, msg);
  next.pending = null;
  next.phase = 'play';
  continueSgsHarvest(next, pending.sourceId, pool, [...pending.remainingOrder]);
  return ensureSgsStateInvariant(next);
}

export function playSgsCard(state: SgsState, playerId: number, cardId: number, targetId?: number, asSlash = false): SgsState {
  const next = cloneState(state);
  const p = next.players[playerId];
  if (!p || !p.alive || next.phase !== 'play' || next.turn !== playerId) return next;

  const equipSlot = findPlayerEquipSlot(p, cardId);
  const card = equipSlot ? p.equip[equipSlot] : p.hand.find((c) => c.id === cardId);
  if (!card || !canPlaySgsCard(next, playerId, card, targetId)) return next;

  if (equipSlot) {
    // Guan Yu Wusheng using equipped red card as Slash
    if (targetId === undefined) return next;
    p.equip[equipSlot] = null;
    const target = next.players[targetId];
    p.slashesUsed += 1;
    next.discard.push(card);
    pushLog(next, `${p.name} 卸下装备区 ${cardLabel(card)} 发动【武圣】，对 ${target.name} 打出【杀】！`);
    resolveSlashOnTarget(next, p, target, card);
    return next;
  }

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
    const msg = `${p.name} 装备了【${meta.name}】（${suitText(card.suit)}${rankText(card.rank)}）`;
    pushLog(next, `${msg}。`);
    setLastAction(next, msg);
    return next;
  }

  if (card.kind === 'peach') {
    p.hp = Math.min(p.maxHp, p.hp + 1);
    next.discard.push(card);
    const msg = `${p.name} 使用【桃】回 1 血（${p.hp}/${p.maxHp}）`;
    pushLog(next, `${msg}。`);
    setLastAction(next, msg);
    return next;
  }

  if (card.kind === 'exnihilo') {
    next.discard.push(card);
    drawCards(next, p, 2);
    const msg = `${p.name} 使用【无中生有】，摸 2 张牌`;
    pushLog(next, `${msg}。`);
    setLastAction(next, msg);
    return next;
  }

  if (card.kind === 'peachGarden') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【桃园结义】，受伤角色各回 1 点体力。`);
    setLastAction(next, `${p.name} 使用【桃园结义】`);
    for (const pl of next.players) {
      if (pl.alive && pl.hp < pl.maxHp) pl.hp += 1;
    }
    return next;
  }

  if (card.kind === 'harvest') {
    next.discard.push(card);
    startSgsHarvest(next, p);
    return next;
  }

  if (card.kind === 'dismantle' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '过河拆桥')) return next;
    const options = getSelectableTargetCards(target, true);
    if (options.length === 0) return next;
    if (p.isHuman && countSgsPickableCards(target, true) >= 2) {
      next.phase = 'respond';
      next.pending = { type: 'pickTargetCard', action: 'dismantle', playerId: p.id, targetId: target.id };
      setLastAction(next, `你对 ${target.name} 使用【过河拆桥】，请选择要拆置的牌`);
      return next;
    }
    const removed = p.isHuman ? executeCardPick(next, target, options[0].pick) : takeOneCardFromTarget(next, target);
    if (removed) {
      next.discard.push(removed.card);
      const msg = `${p.name} 对 ${target.name} 使用【过河拆桥】，弃置了${removed.zoneLabel}【${SGS_CARD_META[removed.card.kind].name}】`;
      pushLog(next, `${msg}。`);
      setLastAction(next, msg);
    }
    return next;
  }

  if (card.kind === 'snatch' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '顺手牵羊')) return next;
    const options = getSelectableTargetCards(target, true);
    if (options.length === 0) return next;
    if (p.isHuman && countSgsPickableCards(target, true) >= 2) {
      next.phase = 'respond';
      next.pending = { type: 'pickTargetCard', action: 'snatch', playerId: p.id, targetId: target.id };
      setLastAction(next, `你对 ${target.name} 使用【顺手牵羊】，请选择要顺走的牌`);
      return next;
    }
    const stolen = p.isHuman ? executeCardPick(next, target, options[0].pick) : takeOneCardFromTarget(next, target);
    if (stolen) {
      p.hand.push(stolen.card);
      const detail = stolen.zoneLabel === '手牌' ? '1 张手牌' : `${stolen.zoneLabel}【${SGS_CARD_META[stolen.card.kind].name}】`;
      const msg = `${p.name} 对 ${target.name} 使用【顺手牵羊】，顺走了${detail}`;
      pushLog(next, `${msg}。`);
      setLastAction(next, msg);
    }
    return next;
  }

  if (card.kind === 'indulgence' && targetId !== undefined) {
    const target = next.players[targetId];
    target.judges.push(card);
    const msg = `${p.name} 对 ${target.name} 置入【乐不思蜀】`;
    pushLog(next, `${msg}。`);
    setLastAction(next, msg);
    return next;
  }

  if (card.kind === 'lightning') {
    p.judges.push(card);
    const msg = `${p.name} 在判定区置入【闪电】`;
    pushLog(next, `${msg}。`);
    setLastAction(next, msg);
    return next;
  }

  if (card.kind === 'duel' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '决斗')) return next;
    pushLog(next, `${p.name} 向 ${target.name} 发起【决斗】！`);
    setLastAction(next, `${p.name} 向 ${target.name} 发起【决斗】`);
    resolveDuelStep(next, p.id, target.id, target.id, card);
    return next;
  }

  if (card.kind === 'barbarians') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【南蛮入侵】！所有其他角色需打出【杀】。`);
    setLastAction(next, `${p.name} 使用【南蛮入侵】`);
    const queue = getOtherAliveIds(next, p.id);
    processAoeQueue(next, 'aoeSlash', p.id, card, queue);
    return next;
  }

  if (card.kind === 'arrows') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【万箭齐发】！所有其他角色需打出【闪】。`);
    setLastAction(next, `${p.name} 使用【万箭齐发】`);
    const queue = getOtherAliveIds(next, p.id);
    processAoeQueue(next, 'aoeDodge', p.id, card, queue);
    return next;
  }

  next.discard.push(card);
  return ensureSgsStateInvariant(next);
}

export function resolveSgsCardPick(state: SgsState, pick: SgsCardZonePick | 'skip'): SgsState {
  const next = cloneState(state);
  const pending = next.pending;
  if (!pending || next.phase !== 'respond') return next;

  if (pending.type === 'pickTargetCard') {
    const actor = next.players[pending.playerId];
    const target = next.players[pending.targetId];
    next.pending = null;
    next.phase = 'play';
    if (pick === 'skip' || !actor || !target || !target.alive) return next;
    const taken = executeCardPick(next, target, pick);
    if (!taken) return next;
    if (pending.action === 'dismantle') {
      next.discard.push(taken.card);
      const msg = `${actor.name} 对 ${target.name} 使用【过河拆桥】，弃置了${taken.zoneLabel} ${cardLabel(taken.card)}`;
      pushLog(next, `${msg}。`);
      setLastAction(next, msg);
    } else {
      actor.hand.push(taken.card);
      const msg = `${actor.name} 对 ${target.name} 使用【顺手牵羊】，顺走了${taken.zoneLabel} ${cardLabel(taken.card)}`;
      pushLog(next, `${msg}。`);
      setLastAction(next, msg);
    }
    return next;
  }

  if (pending.type === 'fankui') {
    const simayi = next.players[pending.playerId];
    const src = next.players[pending.sourceId];
    const resumeAoe = pending.resumeAoe;
    next.pending = null;
    next.phase = 'play';
    if (pick !== 'skip' && simayi && simayi.alive && src && src.alive) {
      const taken = executeCardPick(next, src, pick);
      if (taken) {
        simayi.hand.push(taken.card);
        const msg = `${simayi.name} 发动【反馈】，获得了 ${src.name} 的${taken.zoneLabel} ${cardLabel(taken.card)}`;
        pushLog(next, `${msg}。`);
        setLastAction(next, msg);
      }
    } else if (simayi) {
      pushLog(next, `${simayi.name} 放弃发动【反馈】。`);
    }
    if (resumeAoe && !isOver(next)) {
      processAoeQueue(next, resumeAoe.type, resumeAoe.sourceId, resumeAoe.sourceCard, [...resumeAoe.queue]);
    }
    return ensureSgsStateInvariant(next);
  }

  return ensureSgsStateInvariant(next);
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
        applySgsDamage(state, tid, 1, sourceId, sourceCard, { type, sourceId, sourceCard, queue: [...queue] });
        if (state.phase === 'respond') return;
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
      if (!ok) {
        applySgsDamage(state, tid, 1, sourceId, sourceCard, { type, sourceId, sourceCard, queue: [...queue] });
        if (state.phase === 'respond') return;
      }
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
  if (!responder || !responder.alive) {
    state.pending = null;
    state.phase = 'play';
    return;
  }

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
    setLastAction(state, `【决斗】${responder.name} 落败，受 1 点伤害`);
    applySgsDamage(state, responderId, 1, otherId, sourceCard);
    if (!isOver(state) && state.phase !== 'respond') {
      state.pending = null;
      state.phase = 'play';
    }
  }
}

function takeOneSlashForResponse(player: SgsPlayer, cardId?: number): { card: SgsCard; fromEquip: boolean } | null {
  if (cardId !== undefined) {
    const hIdx = player.hand.findIndex((c) => c.id === cardId && canUseAsSlash(player, c));
    if (hIdx !== -1) {
      const [card] = player.hand.splice(hIdx, 1);
      return { card, fromEquip: false };
    }
    if (player.general.id === 'guanyu') {
      for (const slot of SGS_EQUIP_SLOTS) {
        const eq = player.equip[slot];
        if (eq && eq.id === cardId && isRedSuit(eq.suit)) {
          player.equip[slot] = null;
          return { card: eq, fromEquip: true };
        }
      }
    }
    return null;
  }
  const hIdx = player.hand.findIndex((c) => canUseAsSlash(player, c));
  if (hIdx !== -1) {
    const [card] = player.hand.splice(hIdx, 1);
    return { card, fromEquip: false };
  }
  if (player.general.id === 'guanyu') {
    for (const slot of SGS_EQUIP_SLOTS) {
      const eq = player.equip[slot];
      if (eq && isRedSuit(eq.suit)) {
        player.equip[slot] = null;
        return { card: eq, fromEquip: true };
      }
    }
  }
  return null;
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
            setLastAction(next, `${attacker.name} 对你出【杀】→ 触发【八卦阵】判定 ${suitText(judged.suit)}${rankText(judged.rank)} 闪避！`);
          }
        } else {
          setLastAction(next, `【八卦阵】判定 ${suitText(judged.suit)}${rankText(judged.rank)}（黑色）失效`);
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
          setLastAction(next, `${attacker.name} 对你出【杀】→ 被你的【闪】抵消`);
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

    next.pending = null;
    next.phase = 'play';
    setLastAction(next, `${attacker.name} 对你出【杀】→ 命中（-${pending.damage} 血）`);
    applySgsDamage(next, target.id, pending.damage, attacker.id, pending.sourceCard);
    return ensureSgsStateInvariant(next);
  }

  if (pending.type === 'bladeChase') {
    const attacker = next.players[pending.sourceId];
    const target = next.players[pending.targetId];
    next.pending = null;
    next.phase = 'play';
    if (action === 'play') {
      const taken = takeOneSlashForResponse(attacker, cardId);
      if (taken) {
        next.discard.push(taken.card);
        pushLog(next, `你发动【青龙偃月刀】，对 ${target.name} 追出一张【杀】${taken.fromEquip ? '（装备武圣）' : ''}！`);
        resolveSlashOnTarget(next, attacker, target, taken.card, true);
      }
    } else {
      pushLog(next, '你放弃了青龙偃月刀追杀。');
      setLastAction(next, '你放弃了【青龙偃月刀】追杀');
    }
    return ensureSgsStateInvariant(next);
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
        setLastAction(next, '你用【无懈可击】抵消了南蛮入侵');
        next.pending = null;
        next.phase = 'play';
        processAoeQueue(next, 'aoeSlash', pending.sourceId, pending.sourceCard, queue);
        return ensureSgsStateInvariant(next);
      }
    }
    if (action === 'play') {
      const taken = takeOneSlashForResponse(target, cardId);
      if (taken) {
        next.discard.push(taken.card);
        pushLog(next, `你打出${taken.fromEquip ? '装备区' : ''}【${SGS_CARD_META[taken.card.kind].name}】抵挡南蛮入侵。`);
        setLastAction(next, '你打出【杀】抵挡了南蛮入侵');
        next.pending = null;
        next.phase = 'play';
        processAoeQueue(next, 'aoeSlash', pending.sourceId, pending.sourceCard, queue);
        return ensureSgsStateInvariant(next);
      }
    }
    next.pending = null;
    next.phase = 'play';
    setLastAction(next, '你未打出【杀】，受到南蛮入侵 1 点伤害');
    applySgsDamage(next, target.id, 1, pending.sourceId, pending.sourceCard, {
      type: 'aoeSlash',
      sourceId: pending.sourceId,
      sourceCard: pending.sourceCard,
      queue,
    });
    if (!isOver(next) && (next.phase as SgsPhase) !== 'respond') {
      processAoeQueue(next, 'aoeSlash', pending.sourceId, pending.sourceCard, queue);
    }
    return ensureSgsStateInvariant(next);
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
        setLastAction(next, '你用【无懈可击】抵消了万箭齐发');
        next.pending = null;
        next.phase = 'play';
        processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
        return ensureSgsStateInvariant(next);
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
          setLastAction(next, `【八卦阵】判定 ${suitText(judged.suit)}${rankText(judged.rank)} 躲过万箭齐发！`);
          next.pending = null;
          next.phase = 'play';
          processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
        }
      }
      return ensureSgsStateInvariant(next);
    }
    if (action === 'play') {
      const idx = target.hand.findIndex((c) => canUseAsDodge(target, c));
      if (idx !== -1) {
        const [c] = target.hand.splice(idx, 1);
        next.discard.push(c);
        pushLog(next, `你打出【${SGS_CARD_META[c.kind].name}】躲过万箭齐发。`);
        setLastAction(next, '你打出【闪】躲过了万箭齐发');
        next.pending = null;
        next.phase = 'play';
        processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
        return ensureSgsStateInvariant(next);
      }
    }
    next.pending = null;
    next.phase = 'play';
    setLastAction(next, '你未打出【闪】，受到万箭齐发 1 点伤害');
    applySgsDamage(next, target.id, 1, pending.sourceId, pending.sourceCard, {
      type: 'aoeDodge',
      sourceId: pending.sourceId,
      sourceCard: pending.sourceCard,
      queue,
    });
    if (!isOver(next) && (next.phase as SgsPhase) !== 'respond') {
      processAoeQueue(next, 'aoeDodge', pending.sourceId, pending.sourceCard, queue);
    }
    return ensureSgsStateInvariant(next);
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
        setLastAction(next, '你用【无懈可击】抵消了决斗');
        next.pending = null;
        next.phase = 'play';
        return next;
      }
    }
    if (action === 'play') {
      const taken = takeOneSlashForResponse(responder, cardId);
      if (taken) {
        next.discard.push(taken.card);
        pushLog(next, `你在决斗中打出${taken.fromEquip ? '装备区' : ''}【${SGS_CARD_META[taken.card.kind].name}】。`);
        next.pending = null;
        next.phase = 'play';
        resolveDuelStep(next, pending.sourceId, pending.targetId, otherId, pending.sourceCard);
        return ensureSgsStateInvariant(next);
      }
    }
    next.pending = null;
    next.phase = 'play';
    setLastAction(next, '你在【决斗】中落败，受到 1 点伤害');
    applySgsDamage(next, responder.id, 1, otherId, pending.sourceCard);
    return ensureSgsStateInvariant(next);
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
    let equipCount = 0;
    for (const id of ids) {
      const removed = removeFromHandOrEquip(p, id);
      if (removed) {
        next.discard.push(removed.card);
        count += 1;
        if (removed.from !== 'hand') equipCount += 1;
      }
    }
    if (count > 0) {
      drawCards(next, p, count);
      p.skillUsed = true;
      const eqNote = equipCount > 0 ? `（含 ${equipCount} 张装备）` : '';
      const msg = `${p.name} 发动【制衡】，弃 ${count} 张牌${eqNote}并摸 ${count} 张牌`;
      pushLog(next, `${msg}。`);
      setLastAction(next, msg);
    }
    return next;
  }

  if (p.general.id === 'huatuo') {
    // Official standard rule: discard ANY 1 hand card (not limited to red, and ONLY hand card, NOT equip)
    const handCardId = options?.cardIds?.[0] ?? p.hand[0]?.id;
    const target = next.players[options?.targetId ?? playerId];
    if (handCardId === undefined || !target || !target.alive || target.hp >= target.maxHp) return next;
    const card = p.hand.find((c) => c.id === handCardId);
    if (!card) return next;
    removeFromHand(p, handCardId);
    next.discard.push(card);
    target.hp = Math.min(target.maxHp, target.hp + 1);
    p.skillUsed = true;
    const msg = `${p.name} 发动【青囊】，弃手牌 ${cardLabel(card)} 为 ${target.name} 回复 1 点体力`;
    pushLog(next, `${msg}。`);
    setLastAction(next, msg);
    return next;
  }

  if (p.general.id === 'liubei') {
    if (options?.targetId !== undefined && options.targetId !== playerId && options.cardIds?.[0] !== undefined) {
      const target = next.players[options.targetId];
      if (!target || !target.alive) return next;
      const given = removeFromHand(p, options.cardIds[0]);
      if (given) {
        target.hand.push(given);
        p.skillUsed = true;
        const msg = `${p.name} 发动【仁德】，分给 ${target.name} 1 张手牌`;
        pushLog(next, `${msg}。`);
        setLastAction(next, msg);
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
        const msg = `${p.name} 发动【仁德】，弃 2 张手牌回复 1 点体力`;
        pushLog(next, `${msg}。`);
        setLastAction(next, msg);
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
    setLastAction(next, `进入弃牌阶段（需弃置 ${p.hand.length - handLimit(p)} 张）`);
    return next;
  }
  autoDiscardToLimit(next, p);
  advanceTurn(next);
  return ensureSgsStateInvariant(next);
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
  return ensureSgsStateInvariant(next);
}

function chooseAiTarget(state: SgsState, ai: SgsPlayer, candidates: SgsPlayer[]): SgsPlayer | null {
  if (candidates.length === 0) return null;
  const enemies = candidates.filter((c) => !isAlly(ai, c));
  if (state.mode === '3v3') {
    if (enemies.length === 0) return null;
    const enemyLord = enemies.find((c) => c.role === 'lord');
    if (enemyLord && enemyLord.hp <= 2) return enemyLord;
    return [...enemies].sort((a, b) => a.hp - b.hp)[0];
  }
  const pool = enemies.length > 0 ? enemies : candidates;
  if (ai.role === 'rebel') {
    const lord = pool.find((c) => c.role === 'lord');
    if (lord) return lord;
  }
  return [...pool].sort((a, b) => a.hp - b.hp)[0];
}

export function stepAiSgsAction(state: SgsState): SgsState {
  let next = cloneState(state);
  if (next.phase !== 'play') return next;
  const ai = next.players[next.turn];
  if (!ai || ai.isHuman || !ai.alive) return next;

  const steps = next.aiStepsThisTurn ?? 0;
  if (steps >= 6) {
    return endSgsPlayPhase(next);
  }
  next.aiStepsThisTurn = steps + 1;

  // 0. Active skill (1 action)
  if (!ai.skillUsed) {
    if (ai.general.id === 'huatuo' && ai.hand.length > 0) {
      const injuredAllies = next.players
        .filter((t) => t.alive && isAlly(ai, t) && t.hp < t.maxHp)
        .sort((a, b) => a.hp - b.hp);
      if (injuredAllies.length > 0) {
        return useSgsActiveSkill(next, ai.id, { targetId: injuredAllies[0].id });
      }
    } else if (ai.general.id === 'sunquan' && ai.hand.length >= 2) {
      const junk = ai.hand.filter((c) => c.kind !== 'peach' && c.kind !== 'dodge').map((c) => c.id);
      if (junk.length > 0) return useSgsActiveSkill(next, ai.id, { cardIds: junk });
    } else if (ai.general.id === 'liubei' && ai.hp < ai.maxHp && ai.hand.length >= 3) {
      return useSgsActiveSkill(next, ai.id);
    }
  }

  // 1. Peach if wounded
  const peach = ai.hand.find((c) => c.kind === 'peach' && ai.hp < ai.maxHp);
  if (peach) return playSgsCard(next, ai.id, peach.id);

  // 2. Ex Nihilo / Harvest / Peach Garden (if wounded)
  const utility = ai.hand.find(
    (c) =>
      c.kind === 'exnihilo' ||
      c.kind === 'harvest' ||
      (c.kind === 'peachGarden' && ai.hp < ai.maxHp),
  );
  if (utility) return playSgsCard(next, ai.id, utility.id);

  // 3. Equip
  const equip = ai.hand.find((c) => SGS_CARD_META[c.kind].category === 'equip');
  if (equip) return playSgsCard(next, ai.id, equip.id);

  // 4. Indulgence on enemy
  const indulg = ai.hand.find((c) => c.kind === 'indulgence');
  if (indulg) {
    const cands = next.players.filter((t) => t.alive && t.id !== ai.id && !t.judges.some((j) => j.kind === 'indulgence'));
    const tgt = chooseAiTarget(next, ai, cands);
    if (tgt) return playSgsCard(next, ai.id, indulg.id, tgt.id);
  }

  // 5. Snatch / Dismantle (help ally remove judge card first, otherwise target enemy)
  const snatch = ai.hand.find((c) => c.kind === 'snatch');
  if (snatch) {
    const allyWithJudge = next.players.find(
      (t) => t.alive && t.id !== ai.id && isAlly(ai, t) && seatDistance(next, ai.id, t.id) <= 1 && t.judges.length > 0,
    );
    if (allyWithJudge) return playSgsCard(next, ai.id, snatch.id, allyWithJudge.id);
    const cands = next.players.filter(
      (t) => t.alive && t.id !== ai.id && seatDistance(next, ai.id, t.id) <= 1 && hasAnyCardOnField(t),
    );
    const tgt = chooseAiTarget(next, ai, cands);
    if (tgt) return playSgsCard(next, ai.id, snatch.id, tgt.id);
  }
  const dism = ai.hand.find((c) => c.kind === 'dismantle');
  if (dism) {
    const allyWithJudge = next.players.find(
      (t) => t.alive && t.id !== ai.id && isAlly(ai, t) && t.judges.length > 0,
    );
    if (allyWithJudge) return playSgsCard(next, ai.id, dism.id, allyWithJudge.id);
    const cands = next.players.filter((t) => t.alive && t.id !== ai.id && hasAnyCardOnField(t));
    const tgt = chooseAiTarget(next, ai, cands);
    if (tgt) return playSgsCard(next, ai.id, dism.id, tgt.id);
  }

  // 6. AOE or Duel
  const aoe = ai.hand.find((c) => c.kind === 'barbarians' || c.kind === 'arrows');
  if (aoe) return playSgsCard(next, ai.id, aoe.id);

  const duel = ai.hand.find((c) => c.kind === 'duel');
  if (duel && ai.hand.filter((c) => canUseAsSlash(ai, c)).length >= 1) {
    const cands = next.players.filter(
      (t) => t.alive && t.id !== ai.id && !(t.general.id === 'zhugeliang' && t.hand.length === 0),
    );
    const tgt = chooseAiTarget(next, ai, cands);
    if (tgt) return playSgsCard(next, ai.id, duel.id, tgt.id);
  }

  // 7. Slash
  if (ai.slashesUsed < maxSlashesPerTurn(ai)) {
    const slash = ai.hand.find((c) => canUseAsSlash(ai, c));
    if (slash) {
      const cands = next.players.filter((t) => canSlashTarget(next, ai, t.id));
      const tgt = chooseAiTarget(next, ai, cands);
      if (tgt) return playSgsCard(next, ai.id, slash.id, tgt.id, true);
    }
  }

  // No more actions -> end play phase
  return endSgsPlayPhase(next);
}

export function stepAiSgsTurn(state: SgsState): SgsState {
  let next = cloneState(state);
  if (next.phase !== 'play') return next;
  const aiId = next.turn;
  const ai = next.players[aiId];
  if (!ai || ai.isHuman || !ai.alive) return next;

  for (let step = 0; step < 8; step++) {
    if (next.phase !== 'play' || next.turn !== aiId) return next;
    next = stepAiSgsAction(next);
  }

  if (next.phase === 'play' && next.turn === aiId) {
    next = endSgsPlayPhase(next);
  }
  return ensureSgsStateInvariant(next);
}

export function ensureSgsStateInvariant(state: SgsState, depth = 0): SgsState {
  if (depth > 8) return state;
  if (state.phase === 'over') {
    state.pending = null;
    return state;
  }
  if (checkWinner(state)) {
    return state;
  }
  if (state.pending) {
    const p = state.pending;
    let valid = true;
    if (p.type === 'pickTargetCard') {
      const actor = state.players[p.playerId];
      const target = state.players[p.targetId];
      valid = Boolean(actor && actor.alive && target && target.alive && countSgsPickableCards(target, true) > 0);
    } else if (p.type === 'fankui') {
      const simayi = state.players[p.playerId];
      const src = state.players[p.sourceId];
      valid = Boolean(simayi && simayi.alive && src && src.alive && countSgsPickableCards(src, false) > 0);
      if (!valid) {
        const resumeAoe = p.resumeAoe;
        state.pending = null;
        state.phase = 'play';
        if (resumeAoe && !isOver(state)) {
          processAoeQueue(state, resumeAoe.type, resumeAoe.sourceId, resumeAoe.sourceCard, [...resumeAoe.queue]);
        }
        return ensureSgsStateInvariant(state, depth + 1);
      }
    } else if (p.type === 'wugu') {
      valid = Array.isArray(p.pool) && p.pool.length > 0;
    } else if (p.type === 'dodge') {
      valid = Boolean(state.players[p.targetId]?.alive);
    } else if (p.type === 'bladeChase') {
      valid = Boolean(state.players[p.sourceId]?.alive && state.players[p.targetId]?.alive);
    } else if (p.type === 'aoeSlash' || p.type === 'aoeDodge') {
      valid = Boolean(state.players[p.targetId]?.alive);
      if (!valid) {
        const queue = [...p.queue];
        const aoeType = p.type;
        const sourceId = p.sourceId;
        const sourceCard = p.sourceCard;
        state.pending = null;
        state.phase = 'play';
        processAoeQueue(state, aoeType, sourceId, sourceCard, queue);
        return ensureSgsStateInvariant(state, depth + 1);
      }
    } else if (p.type === 'duel') {
      valid = Boolean(state.players[p.responderId]?.alive);
    } else if (p.type === 'guanxing') {
      valid = Boolean(state.players[p.playerId]?.alive);
    }
    if (!valid) {
      state.pending = null;
      state.phase = 'play';
    } else {
      state.phase = 'respond';
      return state;
    }
  }

  if (state.phase === 'respond') {
    state.phase = 'play';
  }

  if (state.phase === 'play' || state.phase === 'discard') {
    const cur = state.players[state.turn];
    if (!cur || !cur.alive) {
      advanceTurn(state);
      return ensureSgsStateInvariant(state, depth + 1);
    }
  }

  return state;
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
      (parsed.mode !== 'five' && parsed.mode !== 'eight' && parsed.mode !== '3v3' && parsed.mode !== 'duel')
    ) {
      return null;
    }
    return ensureSgsStateInvariant(parsed);
  } catch {
    return null;
  }
}
