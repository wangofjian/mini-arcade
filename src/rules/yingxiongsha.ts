export type YxsSuit = 'spade' | 'heart' | 'club' | 'diamond';
export type YxsRank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
export type YxsEra = 'qinhan' | 'tangsong' | 'heroine' | 'chivalry';
export type YxsRole = 'lord' | 'loyalist' | 'rebel' | 'renegade' | 'redLeader' | 'redWing' | 'blueLeader' | 'blueWing';
export type YxsTeam = 'red' | 'blue' | null;
export type YxsMode = 'five' | 'team3v3';

export type YxsCardKind =
  | 'slash'
  | 'dodge'
  | 'medicine'
  | 'fudi'
  | 'tannang'
  | 'exnihilo'
  | 'duel'
  | 'beacon'
  | 'arrows'
  | 'rest'
  | 'harvest'
  | 'nullify'
  | 'prison'
  | 'thunder'
  | 'hufu'
  | 'dragonBlade'
  | 'jadeRuyi'
  | 'atkHorse'
  | 'defHorse';

export type YxsCardCategory = 'basic' | 'trick' | 'delay' | 'equip';
export type YxsEquipSlot = 'weapon' | 'armor' | 'atkHorse' | 'defHorse';

export interface YxsCard {
  id: number;
  kind: YxsCardKind;
  suit: YxsSuit;
  rank: YxsRank;
}

export interface YxsHero {
  id: string;
  name: string;
  era: YxsEra;
  maxHp: number;
  skillName: string;
  skillDesc: string;
}

export interface YxsEquip {
  weapon: YxsCard | null;
  armor: YxsCard | null;
  atkHorse: YxsCard | null;
  defHorse: YxsCard | null;
}

export interface YxsPlayer {
  id: number;
  name: string;
  isHuman: boolean;
  role: YxsRole;
  team: YxsTeam;
  roleRevealed: boolean;
  hero: YxsHero;
  hp: number;
  maxHp: number;
  alive: boolean;
  hand: YxsCard[];
  equip: YxsEquip;
  judges: YxsCard[];
  slashesUsed: number;
  slashHitsThisTurn: number;
  skillUsed: boolean;
}

export interface YxsJudgeRecord {
  playerId: number;
  playerName: string;
  reason: string;
  card: YxsCard;
  success: boolean;
  detail: string;
}

export type YxsPending =
  | {
      type: 'dodge';
      sourceId: number;
      targetId: number;
      needed: number;
      dodgedSoFar: number;
      damage: number;
      ignoreArmor: boolean;
      usedJadeRuyi: boolean;
    }
  | {
      type: 'sanbanfu';
      sourceId: number;
      targetId: number;
      baseDamage: number;
    }
  | {
      type: 'aoeSlash';
      sourceId: number;
      targetId: number;
      queue: number[];
    }
  | {
      type: 'aoeDodge';
      sourceId: number;
      targetId: number;
      queue: number[];
      usedJadeRuyi: boolean;
    }
  | {
      type: 'duel';
      sourceId: number;
      targetId: number;
      responderId: number;
    }
  | {
      type: 'pickTargetCard';
      action: 'fudi' | 'tannang' | 'sanbanfu' | 'dragonBlade';
      playerId: number;
      targetId: number;
      /** 三板斧 / 龙鳞刀：本次【杀】的基础伤害，选牌后继续结算 */
      baseDamage?: number;
      slashSourceId?: number | null;
    }
  | {
      type: 'wugu';
      sourceId: number;
      pool: YxsCard[];
      remainingOrder: number[];
    };

export type YxsPhase = 'play' | 'respond' | 'discard' | 'over';

export interface YxsState {
  mode: YxsMode;
  round: number;
  turn: number;
  phase: YxsPhase;
  players: YxsPlayer[];
  deck: YxsCard[];
  discard: YxsCard[];
  pending: YxsPending | null;
  lastJudge: YxsJudgeRecord | null;
  log: string[];
  winnerText: string | null;
  rngState: number;
}

export const YXS_STORAGE_KEY = 'yingxiongsha-match';

export const YXS_ERA_LABEL: Record<YxsEra, string> = {
  qinhan: '秦汉',
  tangsong: '唐宋',
  heroine: '巾帼',
  chivalry: '侠义',
};

export const YXS_ROLE_LABEL: Record<YxsRole, string> = {
  lord: '主公',
  loyalist: '忠臣',
  rebel: '反贼',
  renegade: '内奸',
  redLeader: '红方主帅',
  redWing: '红方先锋',
  blueLeader: '蓝方主帅',
  blueWing: '蓝方先锋',
};

export const YXS_HEROES: YxsHero[] = [
  { id: 'yingzheng', name: '嬴政', era: 'qinhan', maxHp: 4, skillName: '集权', skillDesc: '摸牌阶段多摸 1 张牌（共 3 张），手牌上限 +1。' },
  { id: 'xiangyu', name: '项羽', era: 'qinhan', maxHp: 4, skillName: '霸王', skillDesc: '打出的【杀】需两张【闪】抵消；血量 ≤2 时【杀】伤害 +1。' },
  { id: 'liubang', name: '刘邦', era: 'qinhan', maxHp: 4, skillName: '驭人', skillDesc: '出牌阶段每回合限一次：弃 1 张手牌，摸 2 张牌。' },
  { id: 'hanxin', name: '韩信', era: 'qinhan', maxHp: 3, skillName: '兵仙', skillDesc: '出牌阶段每回合限一次：将 1 张黑色牌（♠/♣）当【釜底抽薪】使用。' },
  { id: 'lishimin', name: '李世民', era: 'tangsong', maxHp: 4, skillName: '控局', skillDesc: '回合结束时若你的手牌不足 3 张，自动补摸至 3 张。' },
  { id: 'wuzetian', name: '武则天', era: 'tangsong', maxHp: 3, skillName: '迁都', skillDesc: '出牌阶段每回合限一次：与任意 1 名有手牌的角色交换 1 张手牌。' },
  { id: 'yuefei', name: '岳飞', era: 'tangsong', maxHp: 4, skillName: '精忠', skillDesc: '受到【杀】伤害前自动判定，若为红色牌则令此【杀】伤害 -1。' },
  { id: 'huamulan', name: '花木兰', era: 'heroine', maxHp: 3, skillName: '替父', skillDesc: '【闪】可当【杀】打出；回合内首次出【杀】命中摸 1 张牌。' },
  { id: 'bianque', name: '扁鹊', era: 'chivalry', maxHp: 3, skillName: '回春', skillDesc: '出牌阶段每回合限一次：弃 1 张红色牌为自己或友方回 1 点体力。' },
  { id: 'jingke', name: '荆轲', era: 'chivalry', maxHp: 3, skillName: '刺秦', skillDesc: '出【杀】无视目标防具与防御马；若目标无手牌则此【杀】伤害 +1。' },
  { id: 'chengyaojin', name: '程咬金', era: 'tangsong', maxHp: 4, skillName: '三板斧', skillDesc: '出【杀】命中时可二选一：令目标弃 1 张牌，或本次伤害 +1。' },
  { id: 'muguiying', name: '穆桂英', era: 'heroine', maxHp: 4, skillName: '破阵', skillDesc: '装备区有牌时，攻击距离 +1 且每回合可多出 1 张【杀】。' },
];

export const YXS_CARD_META: Record<
  YxsCardKind,
  { name: string; category: YxsCardCategory; desc: string; slot?: YxsEquipSlot }
> = {
  slash: { name: '杀', category: 'basic', desc: '对攻击范围内 1 名角色造成 1 点伤害（每回合限 1 次）。' },
  dodge: { name: '闪', category: 'basic', desc: '抵消一次【杀】或【万箭齐发】的伤害。' },
  medicine: { name: '药', category: 'basic', desc: '回复 1 点体力；濒死时自动救命。' },
  fudi: { name: '釜底抽薪', category: 'trick', desc: '弃置任意 1 名其他角色的 1 张手牌、装备或判定牌。' },
  tannang: { name: '探囊取物', category: 'trick', desc: '顺走距离 1 以内 1 名其他角色的 1 张牌。' },
  exnihilo: { name: '无中生有', category: 'trick', desc: '立即摸 2 张牌。' },
  duel: { name: '决斗', category: 'trick', desc: '与目标轮流出【杀】，先不出者受 1 点伤害。' },
  beacon: { name: '烽火狼烟', category: 'trick', desc: '所有其他角色需打出【杀】，否则受 1 点伤害。' },
  arrows: { name: '万箭齐发', category: 'trick', desc: '所有其他角色需打出【闪】，否则受 1 点伤害。' },
  rest: { name: '休养生息', category: 'trick', desc: '所有存活且受伤的角色各回复 1 点体力。' },
  harvest: { name: '五谷丰登', category: 'trick', desc: '亮出等同于存活人数的牌，从使用者开始依次各挑选 1 张。' },
  nullify: { name: '无懈可击', category: 'trick', desc: '抵消一次锦囊牌或延时锦囊对自己的生效。' },
  prison: { name: '画地为牢', category: 'delay', desc: '置入目标判定区：其回合判定非♥则跳过出牌阶段。' },
  thunder: { name: '天雷', category: 'delay', desc: '置入自己判定区：判定♠2–9受 3 点雷伤，否则传给下家。' },
  hufu: { name: '虎符', category: 'equip', slot: 'weapon', desc: '武器（范围 1）：出牌阶段使用【杀】无次数限制。' },
  dragonBlade: { name: '龙鳞刀', category: 'equip', slot: 'weapon', desc: '武器（范围 3）：【杀】命中后可弃置目标 1 件装备。' },
  jadeRuyi: { name: '玉如意', category: 'equip', slot: 'armor', desc: '防具：需打出【闪】时可先判定，红色牌视为打出【闪】。' },
  atkHorse: { name: '奔雷驹', category: 'equip', slot: 'atkHorse', desc: '进攻马（-1）：计算你与其他角色的距离 -1。' },
  defHorse: { name: '照夜白', category: 'equip', slot: 'defHorse', desc: '防御马（+1）：其他角色计算与你的距离 +1。' },
};

const AI_NAMES = ['Alex', 'Maya', 'Leo', 'Chloe', 'Sam', 'Nina', 'Max', 'Ruby', 'Ben', 'Zoe', 'Jack', 'Lily'];

export function isYxsRed(suit: YxsSuit): boolean {
  return suit === 'heart' || suit === 'diamond';
}

export function yxsSuitText(suit: YxsSuit): string {
  switch (suit) {
    case 'spade': return '♠';
    case 'heart': return '♥';
    case 'club': return '♣';
    case 'diamond': return '♦';
  }
}

export function yxsRankText(rank: YxsRank): string {
  if (rank === 1) return 'A';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  return String(rank);
}

export function yxsCardLabel(card: YxsCard): string {
  return `${yxsSuitText(card.suit)}${yxsRankText(card.rank)} ${YXS_CARD_META[card.kind].name}`;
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

export function buildYxsDeck(rng: { rngState: number }): YxsCard[] {
  const spec: Array<[YxsCardKind, YxsSuit, YxsRank]> = [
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
    // 药 (8)
    ['medicine', 'heart', 3], ['medicine', 'heart', 4], ['medicine', 'heart', 6], ['medicine', 'heart', 7],
    ['medicine', 'heart', 8], ['medicine', 'heart', 9], ['medicine', 'heart', 12], ['medicine', 'diamond', 12],
    // 锦囊
    ['fudi', 'spade', 3], ['fudi', 'spade', 4], ['fudi', 'spade', 12],
    ['fudi', 'club', 3], ['fudi', 'club', 4], ['fudi', 'heart', 12],
    ['tannang', 'spade', 3], ['tannang', 'spade', 4], ['tannang', 'spade', 11],
    ['tannang', 'diamond', 3], ['tannang', 'diamond', 4],
    ['exnihilo', 'heart', 7], ['exnihilo', 'heart', 8], ['exnihilo', 'heart', 9], ['exnihilo', 'heart', 11],
    ['duel', 'spade', 1], ['duel', 'club', 1], ['duel', 'diamond', 1],
    ['beacon', 'spade', 7], ['beacon', 'spade', 13], ['beacon', 'club', 7],
    ['arrows', 'heart', 1], ['arrows', 'heart', 1],
    ['rest', 'heart', 1], ['rest', 'heart', 1],
    ['harvest', 'heart', 3], ['harvest', 'heart', 4],
    ['nullify', 'spade', 11], ['nullify', 'club', 12], ['nullify', 'club', 13], ['nullify', 'diamond', 12],
    // 延时锦囊
    ['prison', 'spade', 6], ['prison', 'club', 6], ['prison', 'heart', 6],
    ['thunder', 'spade', 1], ['thunder', 'heart', 12],
    // 装备
    ['hufu', 'club', 1], ['hufu', 'diamond', 1],
    ['dragonBlade', 'spade', 5], ['dragonBlade', 'spade', 5],
    ['jadeRuyi', 'spade', 2], ['jadeRuyi', 'club', 2],
    ['atkHorse', 'heart', 5], ['atkHorse', 'diamond', 5],
    ['defHorse', 'club', 5], ['defHorse', 'spade', 5],
  ];
  const cards: YxsCard[] = spec.map(([kind, suit, rank], idx) => ({
    id: idx + 1,
    kind,
    suit,
    rank,
  }));
  return shuffleWith(cards, rng);
}

function isOver(state: YxsState): boolean {
  return state.phase === 'over';
}

function pushLog(state: YxsState, line: string): void {
  state.log = [line, ...state.log].slice(0, 60);
}

export function drawYxsCards(state: YxsState, player: YxsPlayer, count: number): YxsCard[] {
  const drawn: YxsCard[] = [];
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

export function drawYxsJudgeCard(state: YxsState): YxsCard | null {
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = shuffleWith(state.discard, state);
    state.discard = [];
  }
  const card = state.deck.pop() ?? null;
  if (card) state.discard.push(card);
  return card;
}

export function hasEquip(p: YxsPlayer): boolean {
  return Boolean(p.equip.weapon || p.equip.armor || p.equip.atkHorse || p.equip.defHorse);
}

export function yxsSeatDistance(state: YxsState, fromId: number, toId: number, ignoreDefHorse = false): number {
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
  if (to.equip.defHorse && !ignoreDefHorse) dist += 1;
  return Math.max(1, dist);
}

export function yxsAttackRange(player: YxsPlayer): number {
  let range = player.equip.weapon?.kind === 'dragonBlade' ? 3 : 1;
  if (player.hero.id === 'muguiying' && hasEquip(player)) {
    range += 1;
  }
  return range;
}

export function yxsMaxSlashes(player: YxsPlayer): number {
  if (player.equip.weapon?.kind === 'hufu') return 99;
  if (player.hero.id === 'muguiying' && hasEquip(player)) return 2;
  return 1;
}

export function yxsHandLimit(player: YxsPlayer): number {
  const bonus = player.hero.id === 'yingzheng' ? 1 : 0;
  return Math.max(0, player.hp + bonus);
}

export function canYxsUseAsSlash(player: YxsPlayer, card: YxsCard): boolean {
  if (card.kind === 'slash') return true;
  if (player.hero.id === 'huamulan' && card.kind === 'dodge') return true;
  return false;
}

export function isYxsAlly(state: YxsState, a: YxsPlayer, b: YxsPlayer): boolean {
  if (a.id === b.id) return true;
  if (state.mode === 'team3v3') {
    return a.team !== null && a.team === b.team;
  }
  if (a.role === 'lord' && b.role === 'loyalist') return true;
  if (a.role === 'loyalist' && b.role === 'lord') return true;
  if (a.role === 'rebel' && b.role === 'rebel') return true;
  return false;
}

export function hasAnyYxsFieldCard(p: YxsPlayer): boolean {
  return p.hand.length > 0 || hasEquip(p) || p.judges.length > 0;
}

function canSlashTarget(state: YxsState, p: YxsPlayer, targetId: number): boolean {
  if (p.slashesUsed >= yxsMaxSlashes(p)) return false;
  const t = state.players[targetId];
  if (!t || !t.alive || t.id === p.id) return false;
  const ignoreDef = p.hero.id === 'jingke';
  return yxsSeatDistance(state, p.id, t.id, ignoreDef) <= yxsAttackRange(p);
}

export function canPlayYxsCard(state: YxsState, playerId: number, card: YxsCard, targetId?: number): boolean {
  if (state.phase !== 'play' || state.turn !== playerId) return false;
  const p = state.players[playerId];
  if (!p || !p.alive) return false;

  if (card.kind === 'medicine') return p.hp < p.maxHp;
  if (card.kind === 'nullify') return false;
  if (card.kind === 'dodge') {
    if (p.hero.id === 'huamulan') {
      return targetId === undefined
        ? state.players.some((t) => canSlashTarget(state, p, t.id))
        : canSlashTarget(state, p, targetId);
    }
    return false;
  }
  if (card.kind === 'exnihilo' || card.kind === 'beacon' || card.kind === 'arrows' || card.kind === 'rest' || card.kind === 'harvest') {
    return true;
  }
  if (card.kind === 'thunder') {
    return !p.judges.some((j) => j.kind === 'thunder');
  }
  if (YXS_CARD_META[card.kind].category === 'equip') return true;

  if (card.kind === 'slash') {
    return targetId === undefined
      ? state.players.some((t) => canSlashTarget(state, p, t.id))
      : canSlashTarget(state, p, targetId);
  }
  if (card.kind === 'fudi') {
    if (targetId === undefined) return state.players.some((t) => t.alive && t.id !== playerId && hasAnyYxsFieldCard(t));
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId && hasAnyYxsFieldCard(t));
  }
  if (card.kind === 'tannang') {
    if (targetId === undefined) {
      return state.players.some(
        (t) => t.alive && t.id !== playerId && yxsSeatDistance(state, playerId, t.id) <= 1 && hasAnyYxsFieldCard(t),
      );
    }
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId && yxsSeatDistance(state, playerId, t.id) <= 1 && hasAnyYxsFieldCard(t));
  }
  if (card.kind === 'duel') {
    if (targetId === undefined) return state.players.some((t) => t.alive && t.id !== playerId);
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId);
  }
  if (card.kind === 'prison') {
    if (targetId === undefined) {
      return state.players.some((t) => t.alive && t.id !== playerId && !t.judges.some((j) => j.kind === 'prison'));
    }
    const t = state.players[targetId];
    return Boolean(t && t.alive && t.id !== playerId && !t.judges.some((j) => j.kind === 'prison'));
  }
  return false;
}

function removeFromHand(player: YxsPlayer, cardId: number): YxsCard | null {
  const idx = player.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return null;
  const [card] = player.hand.splice(idx, 1);
  return card;
}

function cloneState(state: YxsState): YxsState {
  return JSON.parse(JSON.stringify(state)) as YxsState;
}

function checkYxsWinner(state: YxsState): boolean {
  const alive = state.players.filter((p) => p.alive);
  if (state.mode === 'team3v3') {
    const redLeader = state.players.find((p) => p.role === 'redLeader');
    const blueLeader = state.players.find((p) => p.role === 'blueLeader');
    const redAlive = alive.filter((p) => p.team === 'red').length;
    const blueAlive = alive.filter((p) => p.team === 'blue').length;

    if (!blueLeader?.alive || blueAlive === 0) {
      state.phase = 'over';
      state.pending = null;
      state.winnerText = '红方阵营凯旋！成功击破蓝方主帅！';
      pushLog(state, state.winnerText);
      return true;
    }
    if (!redLeader?.alive || redAlive === 0) {
      state.phase = 'over';
      state.pending = null;
      state.winnerText = '蓝方阵营获胜，红方主帅已阵亡。';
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
      state.winnerText = `内奸（${alive[0].name}·${alive[0].hero.name}）一统江山！`;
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

export function applyYxsDamage(
  state: YxsState,
  targetId: number,
  amount: number,
  sourceId: number | null,
  fromSlash = false,
): void {
  const target = state.players[targetId];
  if (!target || !target.alive || amount <= 0) return;

  let finalDmg = amount;
  // 岳飞【精忠】：受到【杀】伤害前自动判定，红色则伤害 -1
  if (fromSlash && target.hero.id === 'yuefei') {
    const judged = drawYxsJudgeCard(state);
    if (judged) {
      const ok = isYxsRed(judged.suit);
      state.lastJudge = {
        playerId: target.id,
        playerName: target.name,
        reason: '岳飞·精忠判定',
        card: judged,
        success: ok,
        detail: ok ? `判定 ${yxsCardLabel(judged)}（红色），精忠减伤 1 点！` : `判定 ${yxsCardLabel(judged)}（黑色），未能减伤。`,
      };
      pushLog(state, `${target.name}【精忠】${state.lastJudge.detail}`);
      if (ok) finalDmg = Math.max(0, finalDmg - 1);
    }
  }

  if (finalDmg <= 0) {
    pushLog(state, `${target.name} 凭借【精忠】完全化解了此次伤害！`);
    return;
  }

  target.hp -= finalDmg;
  pushLog(state, `${target.name}（${target.hero.name}）受到 ${finalDmg} 点伤害（剩余体力 ${target.hp}）。`);

  // 花木兰【替父】：回合内首次出【杀】命中摸 1 张牌
  if (fromSlash && sourceId !== null) {
    const attacker = state.players[sourceId];
    if (attacker && attacker.alive) {
      if (attacker.hero.id === 'huamulan' && attacker.slashHitsThisTurn === 0) {
        drawYxsCards(state, attacker, 1);
        pushLog(state, `${attacker.name} 发动【替父】，首次出杀命中摸 1 张牌。`);
      }
      attacker.slashHitsThisTurn += 1;

      // 龙鳞刀：杀命中后可弃置目标 1 件装备
      if (attacker.equip.weapon?.kind === 'dragonBlade' && hasEquip(target)) {
        if (attacker.isHuman && countYxsPickableCards(target, false, true) >= 2) {
          state.phase = 'respond';
          state.pending = {
            type: 'pickTargetCard',
            action: 'dragonBlade',
            playerId: attacker.id,
            targetId: target.id,
            slashSourceId: sourceId,
          };
          pushLog(state, `${attacker.name}【龙鳞刀】：请选择斩落 ${target.name} 的哪一件装备。`);
          return;
        }
        for (const slot of ['armor', 'weapon', 'defHorse', 'atkHorse'] as const) {
          if (target.equip[slot]) {
            const dropped = target.equip[slot]!;
            target.equip[slot] = null;
            state.discard.push(dropped);
            pushLog(state, `${attacker.name}【龙鳞刀】斩落了 ${target.name} 的【${YXS_CARD_META[dropped.kind].name}】！`);
            break;
          }
        }
      }
    }
  }

  resolveYxsDying(state, targetId, sourceId);
}

function resolveYxsDying(state: YxsState, targetId: number, sourceId: number | null): void {
  const target = state.players[targetId];
  if (!target || !target.alive) return;
  while (target.hp <= 0) {
    const medIdx = target.hand.findIndex((c) => c.kind === 'medicine');
    if (medIdx !== -1) {
      const [med] = target.hand.splice(medIdx, 1);
      state.discard.push(med);
      target.hp += 1;
      pushLog(state, `${target.name} 濒死服【药】，回复 1 点体力。`);
      continue;
    }
    const rescuer = state.players.find(
      (p) => p.alive && p.id !== target.id && isYxsAlly(state, p, target) && p.hand.some((c) => c.kind === 'medicine'),
    );
    if (rescuer) {
      const mIdx = rescuer.hand.findIndex((c) => c.kind === 'medicine');
      const [med] = rescuer.hand.splice(mIdx, 1);
      state.discard.push(med);
      target.hp += 1;
      pushLog(state, `${rescuer.name} 及时送【药】救回 ${target.name}！`);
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
    pushLog(state, `${target.name}（${target.hero.name} · ${YXS_ROLE_LABEL[target.role]}）阵亡！`);

    if (sourceId !== null && state.mode === 'five') {
      const killer = state.players[sourceId];
      if (killer && killer.alive) {
        if (target.role === 'rebel') {
          drawYxsCards(state, killer, 3);
          pushLog(state, `${killer.name} 击杀反贼，奖励摸 3 张牌。`);
        } else if (target.role === 'loyalist' && killer.role === 'lord') {
          state.discard.push(...killer.hand);
          killer.hand = [];
          pushLog(state, '主公误杀忠臣，弃置全部手牌！');
        }
      }
    }
    checkYxsWinner(state);
  }
}

function tryAiNullify(state: YxsState, targetId: number, trickName: string): boolean {
  const target = state.players[targetId];
  if (!target || !target.alive || target.isHuman) return false;
  const idx = target.hand.findIndex((c) => c.kind === 'nullify');
  if (idx === -1) return false;
  const [card] = target.hand.splice(idx, 1);
  state.discard.push(card);
  pushLog(state, `${target.name} 打出【无懈可击】，抵消了【${trickName}】！`);
  return true;
}

function takeOneFieldCard(state: YxsState, target: YxsPlayer): YxsCard | null {
  if (target.judges.length > 0) return target.judges.pop() ?? null;
  for (const slot of ['armor', 'weapon', 'defHorse', 'atkHorse'] as const) {
    if (target.equip[slot]) {
      const c = target.equip[slot]!;
      target.equip[slot] = null;
      return c;
    }
  }
  if (target.hand.length > 0) {
    const idx = Math.floor(nextRand(state) * target.hand.length);
    return target.hand.splice(idx, 1)[0] ?? null;
  }
  return null;
}


export const YXS_EQUIP_SLOTS: YxsEquipSlot[] = ['weapon', 'armor', 'atkHorse', 'defHorse'];
export const YXS_EQUIP_SLOT_LABEL: Record<YxsEquipSlot, string> = {
  weapon: '武器',
  armor: '防具',
  atkHorse: '进攻马(-1)',
  defHorse: '防御马(+1)',
};

export type YxsCardZonePick =
  | { zone: 'hand'; index?: number }
  | { zone: 'equip'; slot: YxsEquipSlot }
  | { zone: 'judge'; cardId: number };

export function countYxsPickableCards(target: YxsPlayer, includeJudges = true, equipOnly = false): number {
  let n = equipOnly ? 0 : target.hand.length;
  for (const slot of YXS_EQUIP_SLOTS) if (target.equip[slot]) n += 1;
  if (includeJudges && !equipOnly) n += target.judges.length;
  return n;
}

function executeYxsCardPick(
  state: YxsState,
  target: YxsPlayer,
  pick: YxsCardZonePick,
): { card: YxsCard; zoneLabel: string } | null {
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
    return { card: eq, zoneLabel: `装备区(${YXS_EQUIP_SLOT_LABEL[pick.slot]})` };
  }
  const idx = target.judges.findIndex((j) => j.id === pick.cardId);
  if (idx === -1) return null;
  const [card] = target.judges.splice(idx, 1);
  return { card, zoneLabel: '判定区' };
}

/** 只有 1 张牌时直接取走那一张。 */
function onlyYxsCardPick(target: YxsPlayer, equipOnly = false): YxsCardZonePick | null {
  if (!equipOnly) {
    if (target.hand.length > 0) return { zone: 'hand', index: 0 };
    if (target.judges.length > 0) return { zone: 'judge', cardId: target.judges[0].id };
  }
  for (const slot of YXS_EQUIP_SLOTS) if (target.equip[slot]) return { zone: 'equip', slot };
  return null;
}

function yxsPickedText(taken: { card: YxsCard; zoneLabel: string }): string {
  return taken.zoneLabel === '手牌' ? '手牌 1 张' : `${taken.zoneLabel} ${yxsCardLabel(taken.card)}`;
}

function drawOneYxsFromDeck(state: YxsState): YxsCard | null {
  if (state.deck.length === 0) {
    if (state.discard.length === 0) return null;
    state.deck = shuffleWith(state.discard, state);
    state.discard = [];
    pushLog(state, '牌堆已空，重新洗入弃牌堆。');
  }
  return state.deck.pop() ?? null;
}

function aiYxsWuguScore(ai: YxsPlayer, card: YxsCard): number {
  const meta = YXS_CARD_META[card.kind];
  if (card.kind === 'medicine') return ai.hp < ai.maxHp ? 100 : 70;
  if (meta.category === 'equip') return meta.slot && !ai.equip[meta.slot] ? 80 : 45;
  if (card.kind === 'dodge') return 65;
  if (card.kind === 'slash') return 60;
  if (card.kind === 'exnihilo') return 75;
  if (meta.category === 'trick') return 50;
  return 30;
}

function aiPickYxsWugu(state: YxsState, ai: YxsPlayer, pool: YxsCard[]): void {
  if (pool.length === 0) return;
  let best = 0;
  for (let i = 1; i < pool.length; i++) {
    if (aiYxsWuguScore(ai, pool[i]) > aiYxsWuguScore(ai, pool[best])) best = i;
  }
  const [card] = pool.splice(best, 1);
  ai.hand.push(card);
  pushLog(state, `${ai.name} 通过【五谷丰登】选走了 ${yxsCardLabel(card)}。`);
}

function finishYxsHarvest(state: YxsState, pool: YxsCard[]): void {
  if (pool.length > 0) {
    state.discard.push(...pool);
    pushLog(state, `【五谷丰登】剩余 ${pool.length} 张明牌置入弃牌堆。`);
  }
  pool.length = 0;
  state.pending = null;
  if (state.phase !== 'over') state.phase = 'play';
}

function continueYxsHarvest(state: YxsState, sourceId: number, pool: YxsCard[], order: number[]): void {
  for (let i = 0; i < order.length; i++) {
    if (pool.length === 0) break;
    const pl = state.players[order[i]];
    if (!pl || !pl.alive) continue;
    if (pl.isHuman) {
      state.phase = 'respond';
      state.pending = { type: 'wugu', sourceId, pool: [...pool], remainingOrder: order.slice(i + 1) };
      pushLog(state, '【五谷丰登】轮到你，请从明牌中挑选 1 张。');
      return;
    }
    aiPickYxsWugu(state, pl, pool);
  }
  finishYxsHarvest(state, pool);
}

function startYxsHarvest(state: YxsState, p: YxsPlayer): void {
  const order: number[] = [];
  const n = state.players.length;
  for (let step = 0; step < n; step++) {
    const pl = state.players[(p.id + step) % n];
    if (pl.alive) order.push(pl.id);
  }
  const pool: YxsCard[] = [];
  for (let i = 0; i < order.length; i++) {
    const c = drawOneYxsFromDeck(state);
    if (!c) break;
    pool.push(c);
  }
  pushLog(state, `${p.name} 使用【五谷丰登】，亮出 ${pool.length} 张牌：${pool.map(yxsCardLabel).join('、')}。`);
  continueYxsHarvest(state, p.id, pool, order);
}

export function resolveYxsWuguPick(state: YxsState, cardId: number): YxsState {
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
  pushLog(next, `你通过【五谷丰登】选走了 ${yxsCardLabel(card)}。`);
  next.pending = null;
  next.phase = 'play';
  continueYxsHarvest(next, pending.sourceId, pool, [...pending.remainingOrder]);
  return ensureYxsStateInvariant(next);
}

/** 人类使用者对目标拆/顺：总牌数 ≥ 2 时暂停让玩家亲手选牌，否则直接处理唯一的一张。 */
function humanYxsTakeFromTarget(
  state: YxsState,
  actor: YxsPlayer,
  target: YxsPlayer,
  action: 'fudi' | 'tannang',
  viaSkill: boolean,
): void {
  if (countYxsPickableCards(target) >= 2) {
    state.phase = 'respond';
    state.pending = { type: 'pickTargetCard', action, playerId: actor.id, targetId: target.id };
    pushLog(state, `${actor.name}${viaSkill ? ' 发动【兵仙】（当【釜底抽薪】）' : ''}，请选择 ${target.name} 的 1 张牌。`);
    return;
  }
  const pick = onlyYxsCardPick(target);
  const taken = pick ? executeYxsCardPick(state, target, pick) : null;
  if (!taken) return;
  const verb = viaSkill ? '发动【兵仙】，以黑牌当【釜底抽薪】' : action === 'fudi' ? '使用【釜底抽薪】，' : '使用【探囊取物】，';
  if (action === 'fudi') {
    state.discard.push(taken.card);
    pushLog(state, `${actor.name} 对 ${target.name} ${verb}弃置了${yxsPickedText(taken)}。`);
  } else {
    actor.hand.push(taken.card);
    pushLog(state, `${actor.name} 对 ${target.name} ${verb}顺走了${yxsPickedText(taken)}。`);
  }
}

function applyYxsPickedTake(
  state: YxsState,
  actor: YxsPlayer,
  target: YxsPlayer,
  action: 'fudi' | 'tannang' | 'sanbanfu' | 'dragonBlade',
  pick: YxsCardZonePick,
): boolean {
  const taken = executeYxsCardPick(state, target, pick);
  if (!taken) return false;
  if (action === 'tannang') {
    actor.hand.push(taken.card);
    pushLog(state, `${actor.name} 对 ${target.name} 使用【探囊取物】，顺走了${yxsPickedText(taken)}。`);
  } else if (action === 'fudi') {
    state.discard.push(taken.card);
    pushLog(state, `${actor.name} 对 ${target.name} 弃置了${yxsPickedText(taken)}。`);
  } else if (action === 'sanbanfu') {
    state.discard.push(taken.card);
    pushLog(state, `${actor.name}【三板斧】弃置了 ${target.name} 的${yxsPickedText(taken)}！`);
  } else {
    state.discard.push(taken.card);
    pushLog(state, `${actor.name}【龙鳞刀】斩落了 ${target.name} 的【${YXS_CARD_META[taken.card.kind].name}】！`);
  }
  return true;
}

export function resolveYxsCardPick(state: YxsState, pick: YxsCardZonePick): YxsState {
  const next = cloneState(state);
  const pending = next.pending;
  if (!pending || pending.type !== 'pickTargetCard' || next.phase !== 'respond') return next;
  const actor = next.players[pending.playerId];
  const target = next.players[pending.targetId];
  if (!actor || !target) return next;
  if (pending.action === 'dragonBlade' && pick.zone !== 'equip') return next;
  const ok = applyYxsPickedTake(next, actor, target, pending.action, pick);
  if (!ok) return next;
  next.pending = null;
  next.phase = 'play';
  if (pending.action === 'sanbanfu') {
    applyYxsDamage(next, target.id, pending.baseDamage ?? 1, actor.id, true);
  } else if (pending.action === 'dragonBlade') {
    resolveYxsDying(next, target.id, pending.slashSourceId ?? null);
  }
  return ensureYxsStateInvariant(next);
}

export function createYxsMatch(mode: YxsMode, humanHeroId = 'yingzheng', seed?: number): YxsState {
  const rng = { rngState: (seed ?? Date.now()) >>> 0 || 987654321 };
  const deck = buildYxsDeck(rng);
  const humanHero = YXS_HEROES.find((h) => h.id === humanHeroId) ?? YXS_HEROES[0];
  const othersPool = shuffleWith(YXS_HEROES.filter((h) => h.id !== humanHero.id), rng);
  const namesPool = shuffleWith(AI_NAMES, rng);

  const players: YxsPlayer[] = [];
  if (mode === 'team3v3') {
    const layout: Array<{ role: YxsRole; team: 'red' | 'blue' }> = [
      { role: 'redLeader', team: 'red' },
      { role: 'blueWing', team: 'blue' },
      { role: 'redWing', team: 'red' },
      { role: 'blueLeader', team: 'blue' },
      { role: 'redWing', team: 'red' },
      { role: 'blueWing', team: 'blue' },
    ];
    for (let i = 0; i < 6; i++) {
      const hero = i === 0 ? humanHero : othersPool[i - 1];
      const { role, team } = layout[i];
      const isLeader = role === 'redLeader' || role === 'blueLeader';
      const maxHp = isLeader ? hero.maxHp + 1 : hero.maxHp;
      players.push({
        id: i,
        name: i === 0 ? '你' : namesPool[i - 1],
        isHuman: i === 0,
        role,
        team,
        roleRevealed: true,
        hero,
        hp: maxHp,
        maxHp,
        alive: true,
        hand: [],
        equip: { weapon: null, armor: null, atkHorse: null, defHorse: null },
        judges: [],
        slashesUsed: 0,
        slashHitsThisTurn: 0,
        skillUsed: false,
      });
    }
  } else {
    const roles: YxsRole[] = shuffleWith(['lord', 'loyalist', 'rebel', 'rebel', 'renegade'] as YxsRole[], rng);
    for (let i = 0; i < 5; i++) {
      const hero = i === 0 ? humanHero : othersPool[i - 1];
      const role = roles[i];
      const maxHp = role === 'lord' ? hero.maxHp + 1 : hero.maxHp;
      players.push({
        id: i,
        name: i === 0 ? '你' : namesPool[i - 1],
        isHuman: i === 0,
        role,
        team: null,
        roleRevealed: i === 0 || role === 'lord',
        hero,
        hp: maxHp,
        maxHp,
        alive: true,
        hand: [],
        equip: { weapon: null, armor: null, atkHorse: null, defHorse: null },
        judges: [],
        slashesUsed: 0,
        slashHitsThisTurn: 0,
        skillUsed: false,
      });
    }
  }

  const startTurn = mode === 'five' ? Math.max(0, players.findIndex((p) => p.role === 'lord')) : 0;
  const state: YxsState = {
    mode,
    round: 1,
    turn: startTurn,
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
    drawYxsCards(state, p, 4);
  }
  pushLog(
    state,
    mode === 'team3v3'
      ? `3v3 阵营对抗开战！你是【红方主帅】${players[0].hero.name}，率先行动。`
      : `五人身份局开战！你是【${YXS_ROLE_LABEL[players[0].role]}】${players[0].hero.name}，主公 ${players[startTurn].name} 先手。`,
  );

  beginYxsTurn(state, startTurn);
  return state;
}

function runYxsJudgePhase(state: YxsState, player: YxsPlayer): { skipPlay: boolean } {
  let skipPlay = false;
  while (player.judges.length > 0 && player.alive && state.phase !== 'over') {
    const delayCard = player.judges.pop()!;
    if (delayCard.kind === 'thunder') {
      const judged = drawYxsJudgeCard(state);
      if (!judged) {
        state.discard.push(delayCard);
        continue;
      }
      const hit = judged.suit === 'spade' && judged.rank >= 2 && judged.rank <= 9;
      state.lastJudge = {
        playerId: player.id,
        playerName: player.name,
        reason: '天雷判定',
        card: judged,
        success: hit,
        detail: hit ? `判定 ${yxsCardLabel(judged)}（♠2-9），天雷劈中受 3 点伤害！` : `判定 ${yxsCardLabel(judged)}，安然无恙，天雷传给下家。`,
      };
      pushLog(state, `${player.name}【天雷】${state.lastJudge.detail}`);
      if (hit) {
        state.discard.push(delayCard);
        applyYxsDamage(state, player.id, 3, null, false);
      } else {
        const n = state.players.length;
        let passed = false;
        for (let step = 1; step < n; step++) {
          const next = state.players[(player.id + step) % n];
          if (next.alive && !next.judges.some((j) => j.kind === 'thunder')) {
            next.judges.push(delayCard);
            passed = true;
            break;
          }
        }
        if (!passed) state.discard.push(delayCard);
      }
    } else if (delayCard.kind === 'prison') {
      if (!player.isHuman && tryAiNullify(state, player.id, '画地为牢')) {
        state.discard.push(delayCard);
        continue;
      }
      const judged = drawYxsJudgeCard(state);
      state.discard.push(delayCard);
      if (!judged) continue;
      const escaped = judged.suit === 'heart';
      state.lastJudge = {
        playerId: player.id,
        playerName: player.name,
        reason: '画地为牢判定',
        card: judged,
        success: !escaped,
        detail: escaped ? `判定 ${yxsCardLabel(judged)}（红桃），画地为牢失效！` : `判定 ${yxsCardLabel(judged)}（非红桃），跳过出牌阶段。`,
      };
      pushLog(state, `${player.name}【画地为牢】${state.lastJudge.detail}`);
      if (!escaped) skipPlay = true;
    }
  }
  return { skipPlay };
}

function beginYxsTurn(state: YxsState, turnIdx: number): void {
  if (state.phase === 'over') return;
  const p = state.players[turnIdx];
  if (!p || !p.alive) return;
  p.slashesUsed = 0;
  p.slashHitsThisTurn = 0;
  p.skillUsed = false;

  const { skipPlay } = runYxsJudgePhase(state, p);
  if (isOver(state)) return;
  if (!p.alive) {
    advanceYxsTurn(state);
    return;
  }

  const drawCount = p.hero.id === 'yingzheng' ? 3 : 2;
  drawYxsCards(state, p, drawCount);
  if (p.hero.id === 'yingzheng') {
    pushLog(state, `${p.name} 发动【集权】，多摸 1 张牌（共摸 3 张）。`);
  }

  if (skipPlay) {
    finishYxsTurn(state, p);
    return;
  }
  state.phase = 'play';
}

function autoDiscardToLimit(state: YxsState, p: YxsPlayer): void {
  const limit = yxsHandLimit(p);
  while (p.hand.length > limit) {
    const idx = p.hand.findIndex((c) => c.kind !== 'medicine' && c.kind !== 'dodge');
    const [dropped] = p.hand.splice(idx >= 0 ? idx : 0, 1);
    state.discard.push(dropped);
  }
}

function applyEndTurnSkills(state: YxsState, p: YxsPlayer): void {
  if (!p.alive || isOver(state)) return;
  // 李世民【控局】：回合结束手牌不足 3 张时补至 3 张
  if (p.hero.id === 'lishimin' && p.hand.length < 3) {
    const need = 3 - p.hand.length;
    drawYxsCards(state, p, need);
    pushLog(state, `${p.name} 发动【控局】，将手牌补至 3 张。`);
  }
}

function finishYxsTurn(state: YxsState, p: YxsPlayer): void {
  if (p.isHuman && p.hand.length > yxsHandLimit(p)) {
    state.phase = 'discard';
    return;
  }
  autoDiscardToLimit(state, p);
  applyEndTurnSkills(state, p);
  advanceYxsTurn(state);
}

function advanceYxsTurn(state: YxsState): void {
  if (state.phase === 'over') return;
  const n = state.players.length;
  for (let step = 1; step <= n; step++) {
    const idx = (state.turn + step) % n;
    if (idx <= state.turn) state.round += 1;
    if (state.players[idx].alive) {
      state.turn = idx;
      beginYxsTurn(state, idx);
      return;
    }
  }
}

function resolveYxsSlashHit(state: YxsState, attacker: YxsPlayer, target: YxsPlayer, damage: number): void {
  // 程咬金【三板斧】：命中时可二选一（弃牌或 +1 伤害）
  if (attacker.hero.id === 'chengyaojin') {
    if (attacker.isHuman) {
      state.phase = 'respond';
      state.pending = {
        type: 'sanbanfu',
        sourceId: attacker.id,
        targetId: target.id,
        baseDamage: damage,
      };
      return;
    }
    if (target.hp <= damage + 1 || !hasAnyYxsFieldCard(target)) {
      pushLog(state, `${attacker.name} 发动【三板斧】，强攻追加 +1 伤害！`);
      applyYxsDamage(state, target.id, damage + 1, attacker.id, true);
    } else {
      const removed = takeOneFieldCard(state, target);
      if (removed) state.discard.push(removed);
      pushLog(state, `${attacker.name} 发动【三板斧】，顺势弃置 ${target.name} 1 张牌！`);
      applyYxsDamage(state, target.id, damage, attacker.id, true);
    }
    return;
  }

  applyYxsDamage(state, target.id, damage, attacker.id, true);
}

function resolveYxsSlash(state: YxsState, attacker: YxsPlayer, target: YxsPlayer): void {
  const needed = attacker.hero.id === 'xiangyu' ? 2 : 1;
  let damage = 1;
  if (attacker.hero.id === 'xiangyu' && attacker.hp <= 2) {
    damage += 1;
    pushLog(state, `${attacker.name} 血战【霸王】，本次【杀】伤害 +1！`);
  }
  if (attacker.hero.id === 'jingke' && target.hand.length === 0) {
    damage += 1;
    pushLog(state, `${attacker.name} 发动【刺秦】，目标无手牌伤害 +1！`);
  }
  const ignoreArmor = attacker.hero.id === 'jingke';

  if (target.isHuman) {
    state.phase = 'respond';
    state.pending = {
      type: 'dodge',
      sourceId: attacker.id,
      targetId: target.id,
      needed,
      dodgedSoFar: 0,
      damage,
      ignoreArmor,
      usedJadeRuyi: false,
    };
    return;
  }

  let dodged = 0;
  if (!ignoreArmor && target.equip.armor?.kind === 'jadeRuyi' && dodged < needed) {
    const judged = drawYxsJudgeCard(state);
    if (judged) {
      const ok = isYxsRed(judged.suit);
      state.lastJudge = {
        playerId: target.id,
        playerName: target.name,
        reason: '玉如意判定',
        card: judged,
        success: ok,
        detail: ok ? `判定 ${yxsCardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${yxsCardLabel(judged)}（黑色），玉如意失效。`,
      };
      pushLog(state, `${target.name}【玉如意】${state.lastJudge.detail}`);
      if (ok) dodged += 1;
    }
  }

  while (dodged < needed) {
    const dIdx = target.hand.findIndex((c) => c.kind === 'dodge');
    if (dIdx === -1) break;
    const [dCard] = target.hand.splice(dIdx, 1);
    state.discard.push(dCard);
    dodged += 1;
    pushLog(state, `${target.name} 打出【闪】抵消。`);
  }

  if (dodged >= needed) {
    pushLog(state, `${attacker.name} 的【杀】被 ${target.name} 闪避。`);
  } else {
    resolveYxsSlashHit(state, attacker, target, damage);
  }
}

export function playYxsCard(state: YxsState, playerId: number, cardId: number, targetId?: number): SgsOrYxs<YxsState> {
  const next = cloneState(state);
  const p = next.players[playerId];
  if (!p || !p.alive || next.phase !== 'play' || next.turn !== playerId) return next;
  const card = p.hand.find((c) => c.id === cardId);
  if (!card || !canPlayYxsCard(next, playerId, card, targetId)) return next;

  removeFromHand(p, cardId);

  if ((card.kind === 'slash' || (card.kind === 'dodge' && p.hero.id === 'huamulan')) && targetId !== undefined) {
    const target = next.players[targetId];
    p.slashesUsed += 1;
    next.discard.push(card);
    const via = card.kind === 'dodge' ? '（替父）' : '';
    pushLog(next, `${p.name} 对 ${target.name} 打出【杀】${via}（${yxsCardLabel(card)}）。`);
    resolveYxsSlash(next, p, target);
    return next;
  }

  const meta = YXS_CARD_META[card.kind];
  if (meta.category === 'equip' && meta.slot) {
    const old = p.equip[meta.slot];
    if (old) next.discard.push(old);
    p.equip[meta.slot] = card;
    pushLog(next, `${p.name} 装备了【${meta.name}】（${yxsCardLabel(card)}）。`);
    return next;
  }

  if (card.kind === 'medicine') {
    p.hp = Math.min(p.maxHp, p.hp + 1);
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【药】，回复 1 点体力（${p.hp}/${p.maxHp}）。`);
    return next;
  }

  if (card.kind === 'exnihilo') {
    next.discard.push(card);
    drawYxsCards(next, p, 2);
    pushLog(next, `${p.name} 使用【无中生有】，摸 2 张牌。`);
    return next;
  }

  if (card.kind === 'rest') {
    next.discard.push(card);
    pushLog(next, `${p.name} 使用【休养生息】，受伤角色各回 1 点体力。`);
    for (const pl of next.players) {
      if (pl.alive && pl.hp < pl.maxHp) pl.hp += 1;
    }
    return next;
  }

  if (card.kind === 'harvest') {
    next.discard.push(card);
    startYxsHarvest(next, p);
    return next;
  }

  if (card.kind === 'fudi' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '釜底抽薪')) return next;
    if (p.isHuman) {
      humanYxsTakeFromTarget(next, p, target, 'fudi', false);
      return next;
    }
    const removed = takeOneFieldCard(next, target);
    if (removed) {
      next.discard.push(removed);
      pushLog(next, `${p.name} 对 ${target.name} 使用【釜底抽薪】，弃置了【${YXS_CARD_META[removed.kind].name}】。`);
    }
    return next;
  }

  if (card.kind === 'tannang' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '探囊取物')) return next;
    if (p.isHuman) {
      humanYxsTakeFromTarget(next, p, target, 'tannang', false);
      return next;
    }
    const stolen = takeOneFieldCard(next, target);
    if (stolen) {
      p.hand.push(stolen);
      pushLog(next, `${p.name} 对 ${target.name} 使用【探囊取物】，顺走了 1 张牌。`);
    }
    return next;
  }

  if (card.kind === 'prison' && targetId !== undefined) {
    const target = next.players[targetId];
    target.judges.push(card);
    pushLog(next, `${p.name} 对 ${target.name} 置入【画地为牢】。`);
    return next;
  }

  if (card.kind === 'thunder') {
    p.judges.push(card);
    pushLog(next, `${p.name} 在判定区置入【天雷】。`);
    return next;
  }

  if (card.kind === 'duel' && targetId !== undefined) {
    const target = next.players[targetId];
    next.discard.push(card);
    if (tryAiNullify(next, target.id, '决斗')) return next;
    pushLog(next, `${p.name} 向 ${target.name} 发起【决斗】！`);
    resolveYxsDuelStep(next, p.id, target.id, target.id);
    return next;
  }

  if (card.kind === 'beacon') {
    next.discard.push(card);
    pushLog(next, `${p.name} 发动【烽火狼烟】！所有其他角色需打出【杀】。`);
    const queue = getOtherAliveIds(next, p.id);
    processYxsAoeQueue(next, 'aoeSlash', p.id, queue);
    return next;
  }

  if (card.kind === 'arrows') {
    next.discard.push(card);
    pushLog(next, `${p.name} 发动【万箭齐发】！所有其他角色需打出【闪】。`);
    const queue = getOtherAliveIds(next, p.id);
    processYxsAoeQueue(next, 'aoeDodge', p.id, queue);
    return next;
  }

  next.discard.push(card);
  return ensureYxsStateInvariant(next);
}

type SgsOrYxs<T> = T;

function getOtherAliveIds(state: YxsState, fromId: number): number[] {
  const ids: number[] = [];
  const n = state.players.length;
  for (let step = 1; step < n; step++) {
    const idx = (fromId + step) % n;
    if (state.players[idx].alive) ids.push(idx);
  }
  return ids;
}

function processYxsAoeQueue(state: YxsState, type: 'aoeSlash' | 'aoeDodge', sourceId: number, queue: number[]): void {
  while (queue.length > 0 && state.phase !== 'over') {
    const tid = queue.shift()!;
    const target = state.players[tid];
    if (!target || !target.alive) continue;

    if (target.isHuman) {
      state.phase = 'respond';
      state.pending =
        type === 'aoeSlash'
          ? { type: 'aoeSlash', sourceId, targetId: tid, queue }
          : { type: 'aoeDodge', sourceId, targetId: tid, queue, usedJadeRuyi: false };
      return;
    }

    if (tryAiNullify(state, tid, type === 'aoeSlash' ? '烽火狼烟' : '万箭齐发')) continue;

    if (type === 'aoeSlash') {
      const idx = target.hand.findIndex((c) => canYxsUseAsSlash(target, c));
      if (idx !== -1) {
        const [c] = target.hand.splice(idx, 1);
        state.discard.push(c);
        pushLog(state, `${target.name} 打出【${YXS_CARD_META[c.kind].name}】抵挡烽火狼烟。`);
      } else {
        applyYxsDamage(state, tid, 1, sourceId, false);
      }
    } else {
      let ok = false;
      if (target.equip.armor?.kind === 'jadeRuyi') {
        const judged = drawYxsJudgeCard(state);
        if (judged) {
          ok = isYxsRed(judged.suit);
          state.lastJudge = {
            playerId: target.id,
            playerName: target.name,
            reason: '玉如意判定',
            card: judged,
            success: ok,
            detail: ok ? `判定 ${yxsCardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${yxsCardLabel(judged)}（黑色），玉如意失效。`,
          };
          pushLog(state, `${target.name}【玉如意】${state.lastJudge.detail}`);
        }
      }
      if (!ok) {
        const idx = target.hand.findIndex((c) => c.kind === 'dodge');
        if (idx !== -1) {
          const [c] = target.hand.splice(idx, 1);
          state.discard.push(c);
          pushLog(state, `${target.name} 打出【闪】躲过万箭齐发。`);
          ok = true;
        }
      }
      if (!ok) applyYxsDamage(state, tid, 1, sourceId, false);
    }
  }

  if (!isOver(state)) {
    state.pending = null;
    state.phase = 'play';
  }
}

function resolveYxsDuelStep(state: YxsState, sourceId: number, targetId: number, responderId: number): void {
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
    state.pending = { type: 'duel', sourceId, targetId, responderId };
    return;
  }

  const idx = responder.hand.findIndex((c) => canYxsUseAsSlash(responder, c));
  if (idx !== -1) {
    const [c] = responder.hand.splice(idx, 1);
    state.discard.push(c);
    pushLog(state, `${responder.name} 在决斗中打出【${YXS_CARD_META[c.kind].name}】。`);
    resolveYxsDuelStep(state, sourceId, targetId, otherId);
  } else {
    pushLog(state, `${responder.name} 无【杀】可出，决斗落败！`);
    applyYxsDamage(state, responderId, 1, otherId, false);
    if (!isOver(state)) {
      state.pending = null;
      state.phase = 'play';
    }
  }
}

export function respondYxsPrompt(
  state: YxsState,
  action: 'play' | 'skip' | 'jadeRuyi' | 'nullify' | 'extraDmg' | 'dropCard',
): YxsState {
  const next = cloneState(state);
  const pending = next.pending;
  if (!pending || next.phase !== 'respond') return next;

  if (pending.type === 'sanbanfu') {
    const attacker = next.players[pending.sourceId];
    const target = next.players[pending.targetId];
    next.pending = null;
    next.phase = 'play';
    if (action === 'dropCard' && hasAnyYxsFieldCard(target)) {
      if (countYxsPickableCards(target) >= 2) {
        next.phase = 'respond';
        next.pending = {
          type: 'pickTargetCard',
          action: 'sanbanfu',
          playerId: attacker.id,
          targetId: target.id,
          baseDamage: pending.baseDamage,
        };
        pushLog(next, `${attacker.name}【三板斧】：请选择弃置 ${target.name} 的哪 1 张牌。`);
        return ensureYxsStateInvariant(next);
      }
      const only = onlyYxsCardPick(target);
      const taken = only ? executeYxsCardPick(next, target, only) : null;
      if (taken) next.discard.push(taken.card);
      pushLog(next, `${attacker.name}【三板斧】弃置了 ${target.name} 的${taken ? yxsPickedText(taken) : ' 1 张牌'}！`);
      applyYxsDamage(next, target.id, pending.baseDamage, attacker.id, true);
    } else {
      pushLog(next, `${attacker.name}【三板斧】追加 +1 点伤害！`);
      applyYxsDamage(next, target.id, pending.baseDamage + 1, attacker.id, true);
    }
    return next;
  }

  if (pending.type === 'dodge') {
    const target = next.players[pending.targetId];
    const attacker = next.players[pending.sourceId];

    if (action === 'jadeRuyi' && !pending.ignoreArmor && target.equip.armor?.kind === 'jadeRuyi' && !pending.usedJadeRuyi) {
      pending.usedJadeRuyi = true;
      const judged = drawYxsJudgeCard(next);
      if (judged) {
        const ok = isYxsRed(judged.suit);
        next.lastJudge = {
          playerId: target.id,
          playerName: target.name,
          reason: '玉如意判定',
          card: judged,
          success: ok,
          detail: ok ? `判定 ${yxsCardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${yxsCardLabel(judged)}（黑色），玉如意失效。`,
        };
        pushLog(next, `你触发【玉如意】${next.lastJudge.detail}`);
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
      const idx = target.hand.findIndex((c) => c.kind === 'dodge');
      if (idx !== -1) {
        const [dCard] = target.hand.splice(idx, 1);
        next.discard.push(dCard);
        pending.dodgedSoFar += 1;
        pushLog(next, '你打出【闪】抵消。');
        if (pending.dodgedSoFar >= pending.needed) {
          next.pending = null;
          next.phase = 'play';
        }
        return next;
      }
    }

    next.pending = null;
    next.phase = 'play';
    resolveYxsSlashHit(next, attacker, target, pending.damage);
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
        pushLog(next, '你打出【无懈可击】，抵消了烽火狼烟！');
        next.pending = null;
        next.phase = 'play';
        processYxsAoeQueue(next, 'aoeSlash', pending.sourceId, queue);
        return ensureYxsStateInvariant(next);
      }
    }
    if (action === 'play') {
      const idx = target.hand.findIndex((c) => canYxsUseAsSlash(target, c));
      if (idx !== -1) {
        const [c] = target.hand.splice(idx, 1);
        next.discard.push(c);
        pushLog(next, `你打出【${YXS_CARD_META[c.kind].name}】抵挡烽火狼烟。`);
        next.pending = null;
        next.phase = 'play';
        processYxsAoeQueue(next, 'aoeSlash', pending.sourceId, queue);
        return ensureYxsStateInvariant(next);
      }
    }
    next.pending = null;
    next.phase = 'play';
    applyYxsDamage(next, target.id, 1, pending.sourceId, false);
    if (!isOver(next) && (next.phase as YxsPhase) !== 'respond') {
      processYxsAoeQueue(next, 'aoeSlash', pending.sourceId, queue);
    }
    return ensureYxsStateInvariant(next);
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
        next.phase = 'play';
        processYxsAoeQueue(next, 'aoeDodge', pending.sourceId, queue);
        return ensureYxsStateInvariant(next);
      }
    }
    if (action === 'jadeRuyi' && target.equip.armor?.kind === 'jadeRuyi' && !pending.usedJadeRuyi) {
      pending.usedJadeRuyi = true;
      const judged = drawYxsJudgeCard(next);
      if (judged) {
        const ok = isYxsRed(judged.suit);
        next.lastJudge = {
          playerId: target.id,
          playerName: target.name,
          reason: '玉如意判定',
          card: judged,
          success: ok,
          detail: ok ? `判定 ${yxsCardLabel(judged)}（红色），视为打出【闪】！` : `判定 ${yxsCardLabel(judged)}（黑色），玉如意失效。`,
        };
        pushLog(next, `你触发【玉如意】${next.lastJudge.detail}`);
        if (ok) {
          next.pending = null;
          next.phase = 'play';
          processYxsAoeQueue(next, 'aoeDodge', pending.sourceId, queue);
        }
      }
      return ensureYxsStateInvariant(next);
    }
    if (action === 'play') {
      const idx = target.hand.findIndex((c) => c.kind === 'dodge');
      if (idx !== -1) {
        const [c] = target.hand.splice(idx, 1);
        next.discard.push(c);
        pushLog(next, '你打出【闪】躲过万箭齐发。');
        next.pending = null;
        next.phase = 'play';
        processYxsAoeQueue(next, 'aoeDodge', pending.sourceId, queue);
        return ensureYxsStateInvariant(next);
      }
    }
    next.pending = null;
    next.phase = 'play';
    applyYxsDamage(next, target.id, 1, pending.sourceId, false);
    if (!isOver(next) && (next.phase as YxsPhase) !== 'respond') {
      processYxsAoeQueue(next, 'aoeDodge', pending.sourceId, queue);
    }
    return ensureYxsStateInvariant(next);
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
      const idx = responder.hand.findIndex((c) => canYxsUseAsSlash(responder, c));
      if (idx !== -1) {
        const [c] = responder.hand.splice(idx, 1);
        next.discard.push(c);
        pushLog(next, `你在决斗中打出【${YXS_CARD_META[c.kind].name}】。`);
        next.pending = null;
        next.phase = 'play';
        resolveYxsDuelStep(next, pending.sourceId, pending.targetId, otherId);
        return ensureYxsStateInvariant(next);
      }
    }
    next.pending = null;
    next.phase = 'play';
    applyYxsDamage(next, responder.id, 1, otherId, false);
    return ensureYxsStateInvariant(next);
  }

  return next;
}

export function useYxsActiveSkill(
  state: YxsState,
  playerId: number,
  options?: { cardId?: number; targetId?: number },
): YxsState {
  const next = cloneState(state);
  if (next.phase !== 'play' || next.turn !== playerId) return next;
  const p = next.players[playerId];
  if (!p || !p.alive || p.skillUsed) return next;

  if (p.hero.id === 'liubang') {
    const cid = options?.cardId ?? p.hand[0]?.id;
    if (cid === undefined) return next;
    const dropped = removeFromHand(p, cid);
    if (!dropped) return next;
    next.discard.push(dropped);
    drawYxsCards(next, p, 2);
    p.skillUsed = true;
    pushLog(next, `${p.name} 发动【驭人】，弃 ${yxsCardLabel(dropped)} 摸 2 张牌。`);
    return next;
  }

  if (p.hero.id === 'hanxin') {
    const cid = options?.cardId ?? p.hand.find((c) => !isYxsRed(c.suit))?.id;
    const targetId = options?.targetId;
    if (cid === undefined || targetId === undefined || targetId === playerId) return next;
    const card = p.hand.find((c) => c.id === cid);
    const target = next.players[targetId];
    if (!card || isYxsRed(card.suit) || !target || !target.alive || !hasAnyYxsFieldCard(target)) return next;
    removeFromHand(p, cid);
    next.discard.push(card);
    p.skillUsed = true;
    if (tryAiNullify(next, target.id, '釜底抽薪')) return next;
    if (p.isHuman) {
      humanYxsTakeFromTarget(next, p, target, 'fudi', true);
      return next;
    }
    const removed = takeOneFieldCard(next, target);
    if (removed) {
      next.discard.push(removed);
      pushLog(next, `${p.name} 发动【兵仙】，以黑牌当【釜底抽薪】弃置 ${target.name} 的【${YXS_CARD_META[removed.kind].name}】。`);
    }
    return next;
  }

  if (p.hero.id === 'wuzetian') {
    const targetId = options?.targetId;
    if (targetId === undefined || targetId === playerId) return next;
    const target = next.players[targetId];
    if (!target || !target.alive || target.hand.length === 0) return next;
    const tIdx = Math.floor(nextRand(next) * target.hand.length);
    const [fromTarget] = target.hand.splice(tIdx, 1);
    if (p.hand.length > 0) {
      const pCardId = options?.cardId ?? p.hand[0].id;
      const fromMe = removeFromHand(p, pCardId) ?? p.hand.shift()!;
      target.hand.push(fromMe);
      p.hand.push(fromTarget);
      pushLog(next, `${p.name} 发动【迁都】，与 ${target.name} 交换了 1 张手牌。`);
    } else {
      p.hand.push(fromTarget);
      pushLog(next, `${p.name} 发动【迁都】，从 ${target.name} 处换取了 1 张手牌。`);
    }
    p.skillUsed = true;
    return next;
  }

  if (p.hero.id === 'bianque') {
    const cid = options?.cardId ?? p.hand.find((c) => isYxsRed(c.suit))?.id;
    const target = next.players[options?.targetId ?? playerId];
    if (cid === undefined || !target || !target.alive || target.hp >= target.maxHp) return next;
    const card = p.hand.find((c) => c.id === cid);
    if (!card || !isYxsRed(card.suit)) return next;
    removeFromHand(p, cid);
    next.discard.push(card);
    target.hp = Math.min(target.maxHp, target.hp + 1);
    p.skillUsed = true;
    pushLog(next, `${p.name} 发动【回春】，弃 ${yxsCardLabel(card)} 为 ${target.name} 回复 1 点体力。`);
    return next;
  }

  return next;
}

export function endYxsPlayPhase(state: YxsState): YxsState {
  const next = cloneState(state);
  if (next.phase !== 'play') return next;
  const p = next.players[next.turn];
  finishYxsTurn(next, p);
  return ensureYxsStateInvariant(next);
}

export function discardYxsCard(state: YxsState, cardId: number): YxsState {
  const next = cloneState(state);
  if (next.phase !== 'discard') return next;
  const p = next.players[next.turn];
  const c = removeFromHand(p, cardId);
  if (!c) return next;
  next.discard.push(c);
  pushLog(next, `${p.name} 弃置【${YXS_CARD_META[c.kind].name}】。`);
  if (p.hand.length <= yxsHandLimit(p)) {
    applyEndTurnSkills(next, p);
    advanceYxsTurn(next);
  }
  return ensureYxsStateInvariant(next);
}

function chooseAiYxsTarget(state: YxsState, ai: YxsPlayer, candidates: YxsPlayer[]): YxsPlayer | null {
  if (candidates.length === 0) return null;
  const enemies = candidates.filter((c) => !isYxsAlly(state, ai, c));
  if (enemies.length === 0) return null;
  if (state.mode === 'team3v3') {
    const enemyLeader = enemies.find((c) => c.role === 'redLeader' || c.role === 'blueLeader');
    if (enemyLeader && enemyLeader.hp <= 2) return enemyLeader;
  } else if (ai.role === 'rebel') {
    const lord = enemies.find((c) => c.role === 'lord');
    if (lord) return lord;
  }
  return [...enemies].sort((a, b) => a.hp - b.hp)[0];
}

export function stepAiYxsTurn(state: YxsState): YxsState {
  let next = cloneState(state);
  if (next.phase !== 'play') return next;
  const ai = next.players[next.turn];
  if (!ai || ai.isHuman || !ai.alive) return next;

  // Active skills for AI
  if (!ai.skillUsed) {
    if (ai.hero.id === 'liubang' && ai.hand.length > 0) {
      next = useYxsActiveSkill(next, ai.id, { cardId: ai.hand[0].id });
    } else if (ai.hero.id === 'bianque' && ai.hand.some((c) => isYxsRed(c.suit))) {
      const woundedAlly = next.players.find((p) => p.alive && isYxsAlly(next, ai, p) && p.hp < p.maxHp);
      if (woundedAlly) next = useYxsActiveSkill(next, ai.id, { targetId: woundedAlly.id });
    } else if (ai.hero.id === 'hanxin' && ai.hand.some((c) => !isYxsRed(c.suit))) {
      const cands = next.players.filter((t) => t.alive && t.id !== ai.id && hasAnyYxsFieldCard(t));
      const tgt = chooseAiYxsTarget(next, ai, cands);
      if (tgt) next = useYxsActiveSkill(next, ai.id, { targetId: tgt.id });
    } else if (ai.hero.id === 'wuzetian') {
      const cands = next.players.filter((t) => t.alive && t.id !== ai.id && t.hand.length > 0);
      const tgt = chooseAiYxsTarget(next, ai, cands);
      if (tgt) next = useYxsActiveSkill(next, ai.id, { targetId: tgt.id });
    }
  }

  for (let step = 0; step < 6; step++) {
    if (next.phase !== 'play' || next.turn !== ai.id) return next;
    const curAi = next.players[ai.id];
    if (!curAi.alive) return next;

    const med = curAi.hand.find((c) => c.kind === 'medicine' && curAi.hp < curAi.maxHp);
    if (med) {
      next = playYxsCard(next, curAi.id, med.id);
      continue;
    }

    const util = curAi.hand.find(
      (c) => c.kind === 'exnihilo' || c.kind === 'harvest' || (c.kind === 'rest' && curAi.hp < curAi.maxHp),
    );
    if (util) {
      next = playYxsCard(next, curAi.id, util.id);
      continue;
    }

    const equip = curAi.hand.find((c) => YXS_CARD_META[c.kind].category === 'equip');
    if (equip) {
      next = playYxsCard(next, curAi.id, equip.id);
      continue;
    }

    const prison = curAi.hand.find((c) => c.kind === 'prison');
    if (prison) {
      const cands = next.players.filter((t) => t.alive && t.id !== curAi.id && !t.judges.some((j) => j.kind === 'prison'));
      const tgt = chooseAiYxsTarget(next, curAi, cands);
      if (tgt) {
        next = playYxsCard(next, curAi.id, prison.id, tgt.id);
        continue;
      }
    }

    const tannang = curAi.hand.find((c) => c.kind === 'tannang');
    if (tannang) {
      const cands = next.players.filter(
        (t) => t.alive && t.id !== curAi.id && yxsSeatDistance(next, curAi.id, t.id) <= 1 && hasAnyYxsFieldCard(t),
      );
      const tgt = chooseAiYxsTarget(next, curAi, cands);
      if (tgt) {
        next = playYxsCard(next, curAi.id, tannang.id, tgt.id);
        continue;
      }
    }

    const fudi = curAi.hand.find((c) => c.kind === 'fudi');
    if (fudi) {
      const cands = next.players.filter((t) => t.alive && t.id !== curAi.id && hasAnyYxsFieldCard(t));
      const tgt = chooseAiYxsTarget(next, curAi, cands);
      if (tgt) {
        next = playYxsCard(next, curAi.id, fudi.id, tgt.id);
        continue;
      }
    }

    const aoe = curAi.hand.find((c) => c.kind === 'beacon' || c.kind === 'arrows');
    if (aoe) {
      next = playYxsCard(next, curAi.id, aoe.id);
      if (next.phase !== 'play') return next;
      continue;
    }

    const duel = curAi.hand.find((c) => c.kind === 'duel');
    if (duel && curAi.hand.some((c) => canYxsUseAsSlash(curAi, c))) {
      const cands = next.players.filter((t) => t.alive && t.id !== curAi.id);
      const tgt = chooseAiYxsTarget(next, curAi, cands);
      if (tgt) {
        next = playYxsCard(next, curAi.id, duel.id, tgt.id);
        if (next.phase !== 'play') return next;
        continue;
      }
    }

    if (curAi.slashesUsed < yxsMaxSlashes(curAi)) {
      const slash = curAi.hand.find((c) => canYxsUseAsSlash(curAi, c));
      if (slash) {
        const cands = next.players.filter((t) => canSlashTarget(next, curAi, t.id));
        const tgt = chooseAiYxsTarget(next, curAi, cands);
        if (tgt) {
          next = playYxsCard(next, curAi.id, slash.id, tgt.id);
          if (next.phase !== 'play') return next;
          continue;
        }
      }
    }

    break;
  }

  if (next.phase === 'play' && next.turn === ai.id) {
    next = endYxsPlayPhase(next);
  }
  return ensureYxsStateInvariant(next);
}

export function ensureYxsStateInvariant(state: YxsState, depth = 0): YxsState {
  if (depth > 8) return state;
  if (state.phase === 'over') {
    state.pending = null;
    return state;
  }
  if (checkYxsWinner(state)) {
    return state;
  }
  if (state.pending) {
    const p = state.pending;
    let valid = true;
    if (p.type === 'pickTargetCard') {
      const actor = state.players[p.playerId];
      const target = state.players[p.targetId];
      const equipOnly = p.action === 'dragonBlade';
      valid = Boolean(actor && actor.alive && target && target.alive && countYxsPickableCards(target, !equipOnly, equipOnly) > 0);
    } else if (p.type === 'wugu') {
      valid = Array.isArray(p.pool) && p.pool.length > 0;
    } else if (p.type === 'sanbanfu') {
      valid = Boolean(state.players[p.sourceId]?.alive && state.players[p.targetId]?.alive);
    } else if (p.type === 'dodge') {
      valid = Boolean(state.players[p.targetId]?.alive);
    } else if (p.type === 'aoeSlash' || p.type === 'aoeDodge') {
      valid = Boolean(state.players[p.targetId]?.alive);
      if (!valid) {
        const queue = [...p.queue];
        const aoeType = p.type;
        const sourceId = p.sourceId;
        state.pending = null;
        state.phase = 'play';
        processYxsAoeQueue(state, aoeType, sourceId, queue);
        return ensureYxsStateInvariant(state, depth + 1);
      }
    } else if (p.type === 'duel') {
      valid = Boolean(state.players[p.responderId]?.alive);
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
      advanceYxsTurn(state);
      return ensureYxsStateInvariant(state, depth + 1);
    }
  }

  return state;
}

export function saveYxsState(state: YxsState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(YXS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function loadYxsState(): YxsState | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(YXS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as YxsState;
    if (
      !parsed ||
      !Array.isArray(parsed.players) ||
      parsed.players.length < 5 ||
      !Array.isArray(parsed.deck) ||
      !Array.isArray(parsed.log) ||
      (parsed.mode !== 'five' && parsed.mode !== 'team3v3')
    ) {
      return null;
    }
    return ensureYxsStateInvariant(parsed);
  } catch {
    return null;
  }
}
