export type McDeckId = 'aggro' | 'arcane' | 'guardian';
export type McCardType = 'minion' | 'spell';

export interface McCardDef {
  id: string;
  name: string;
  type: McCardType;
  cost: number;
  atk?: number;
  hp?: number;
  taunt?: boolean;
  charge?: boolean;
  shield?: boolean;
  battlecry?: 'dmg2_enemy' | 'draw1' | 'heal3' | 'buff_ally_1_1';
  deathrattle?: 'draw1' | 'dmg2_hero' | 'summon_1_1';
  spellEffect?: 'dmg3_any' | 'aoe2_enemies' | 'draw2' | 'buff_ally_2_2' | 'dmg5_enemy';
  desc: string;
}

export interface McCardInstance {
  uid: number;
  defId: string;
}

export interface McMinion {
  uid: number;
  defId: string;
  name: string;
  atk: number;
  hp: number;
  maxHp: number;
  taunt: boolean;
  shield: boolean;
  canAttack: boolean;
  deathrattle?: McCardDef['deathrattle'];
}

export interface McPlayerState {
  name: string;
  deckId: McDeckId;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  deck: McCardInstance[];
  hand: McCardInstance[];
  board: McMinion[];
  fatigue: number;
}

export interface McState {
  players: [McPlayerState, McPlayerState]; // 0 = human, 1 = ai
  turn: 0 | 1;
  round: number;
  phase: 'play' | 'over';
  winner: 0 | 1 | null;
  nextUid: number;
  log: string[];
}

export const MC_STORAGE_KEY = 'mana-clash-match';

export const MC_DECK_META: Record<McDeckId, { name: string; desc: string; cards: string[] }> = {
  aggro: {
    name: '疾风快攻',
    desc: '低费冲锋与亡语直伤，节奏极快。',
    cards: [
      'windRunner', 'windRunner', 'emberImp', 'emberImp',
      'swiftWolf', 'swiftWolf', 'sparkBolt', 'sparkBolt',
      'warBanner', 'warBanner', 'flameKnight', 'flameKnight',
      'arcaneInsight', 'frostGuard', 'skyLancer', 'skyLancer',
      'ashBomber', 'ashBomber', 'fireball', 'fireball',
    ],
  },
  arcane: {
    name: '奥术控场',
    desc: '法术解场、过牌与高价值战吼随从。',
    cards: [
      'apprentice', 'apprentice', 'sparkBolt', 'sparkBolt',
      'frostGuard', 'frostGuard', 'starNova', 'starNova',
      'arcaneInsight', 'arcaneInsight', 'sageScholar', 'sageScholar',
      'fireball', 'fireball', 'crystalGolem', 'crystalGolem',
      'sunCleric', 'sunCleric', 'titanColossus', 'titanColossus',
    ],
  },
  guardian: {
    name: '圣盾厚阵',
    desc: '嘲讽、圣盾与随从增益，稳扎稳打。',
    cards: [
      'squireShield', 'squireShield', 'frostGuard', 'frostGuard',
      'sunCleric', 'sunCleric', 'warBanner', 'warBanner',
      'paladinGuard', 'paladinGuard', 'sageScholar', 'sageScholar',
      'bastionKnight', 'bastionKnight', 'starNova', 'starNova',
      'crystalGolem', 'crystalGolem', 'titanColossus', 'titanColossus',
    ],
  },
};

export const MC_CARDS: Record<string, McCardDef> = {
  windRunner: { id: 'windRunner', name: '疾风斥候', type: 'minion', cost: 1, atk: 2, hp: 1, charge: true, desc: '冲锋' },
  emberImp: { id: 'emberImp', name: '余烬小鬼', type: 'minion', cost: 1, atk: 2, hp: 2, deathrattle: 'dmg2_hero', desc: '亡语：对敌方英雄造成 2 点伤害' },
  squireShield: { id: 'squireShield', name: '持盾侍从', type: 'minion', cost: 1, atk: 1, hp: 2, shield: true, desc: '圣盾' },
  apprentice: { id: 'apprentice', name: '星术学徒', type: 'minion', cost: 2, atk: 2, hp: 2, battlecry: 'draw1', desc: '战吼：抽 1 张牌' },
  swiftWolf: { id: 'swiftWolf', name: '霜原快狼', type: 'minion', cost: 2, atk: 3, hp: 2, charge: true, desc: '冲锋' },
  frostGuard: { id: 'frostGuard', name: '霜盾卫士', type: 'minion', cost: 2, atk: 2, hp: 3, taunt: true, desc: '嘲讽' },
  sunCleric: { id: 'sunCleric', name: '晨光祭司', type: 'minion', cost: 3, atk: 2, hp: 3, battlecry: 'heal3', desc: '战吼：为己方英雄回复 3 点生命' },
  flameKnight: { id: 'flameKnight', name: '赤焰骑兵', type: 'minion', cost: 3, atk: 4, hp: 2, charge: true, desc: '冲锋' },
  paladinGuard: { id: 'paladinGuard', name: '圣印护卫', type: 'minion', cost: 3, atk: 2, hp: 4, taunt: true, shield: true, desc: '嘲讽、圣盾' },
  sageScholar: { id: 'sageScholar', name: '秘典贤者', type: 'minion', cost: 3, atk: 3, hp: 3, deathrattle: 'draw1', desc: '亡语：抽 1 张牌' },
  ashBomber: { id: 'ashBomber', name: '爆裂工兵', type: 'minion', cost: 3, atk: 3, hp: 2, battlecry: 'dmg2_enemy', desc: '战吼：对敌方英雄造成 2 点伤害' },
  skyLancer: { id: 'skyLancer', name: '长空枪骑', type: 'minion', cost: 4, atk: 4, hp: 3, shield: true, charge: true, desc: '冲锋、圣盾' },
  bastionKnight: { id: 'bastionKnight', name: '壁垒重骑', type: 'minion', cost: 4, atk: 3, hp: 5, taunt: true, battlecry: 'buff_ally_1_1', desc: '嘲讽；战吼：所有己方随从 +1/+1' },
  crystalGolem: { id: 'crystalGolem', name: '晶石魔像', type: 'minion', cost: 5, atk: 5, hp: 5, deathrattle: 'summon_1_1', desc: '亡语：召唤一个 1/1 嘲讽魔像' },
  titanColossus: { id: 'titanColossus', name: '古殿巨像', type: 'minion', cost: 6, atk: 6, hp: 6, taunt: true, shield: true, desc: '嘲讽、圣盾' },
  sparkBolt: { id: 'sparkBolt', name: '秘法飞弹', type: 'spell', cost: 2, spellEffect: 'dmg3_any', desc: '对选定敌方目标（随从或英雄）造成 3 点伤害' },
  warBanner: { id: 'warBanner', name: '战旗号令', type: 'spell', cost: 2, spellEffect: 'buff_ally_2_2', desc: '使一名己方随从获得 +2/+2' },
  arcaneInsight: { id: 'arcaneInsight', name: '奥术洞察', type: 'spell', cost: 3, spellEffect: 'draw2', desc: '抽 2 张牌' },
  starNova: { id: 'starNova', name: '星陨冲击', type: 'spell', cost: 4, spellEffect: 'aoe2_enemies', desc: '对所有敌方随从造成 2 点伤害' },
  fireball: { id: 'fireball', name: '炽炎火球', type: 'spell', cost: 4, spellEffect: 'dmg5_enemy', desc: '对选定敌方目标（随从或英雄）造成 5 点伤害' },
};

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function drawMcCard(state: McState, side: 0 | 1, count = 1) {
  const p = state.players[side];
  for (let i = 0; i < count; i++) {
    if (p.deck.length === 0) {
      p.fatigue += 1;
      p.hp = Math.max(0, p.hp - p.fatigue);
      state.log = [`${p.name}牌库已空，承受 ${p.fatigue} 点疲劳伤害。`, ...state.log].slice(0, 35);
      checkMcOver(state);
      continue;
    }
    const card = p.deck.pop()!;
    if (p.hand.length < 8) {
      p.hand.push(card);
    }
  }
}

function checkMcOver(state: McState) {
  if (state.players[1].hp <= 0) {
    state.phase = 'over';
    state.winner = 0;
  } else if (state.players[0].hp <= 0) {
    state.phase = 'over';
    state.winner = 1;
  }
}

function damageMinion(minion: McMinion, dmg: number) {
  if (dmg <= 0) return;
  if (minion.shield) {
    minion.shield = false;
    return;
  }
  minion.hp -= dmg;
}

function cleanupDeadMinions(state: McState) {
  for (const side of [0, 1] as const) {
    const p = state.players[side];
    const opp = state.players[side === 0 ? 1 : 0];
    const dead = p.board.filter((m) => m.hp <= 0);
    if (dead.length === 0) continue;
    p.board = p.board.filter((m) => m.hp > 0);
    for (const m of dead) {
      if (m.deathrattle === 'draw1') {
        drawMcCard(state, side, 1);
      } else if (m.deathrattle === 'dmg2_hero') {
        opp.hp = Math.max(0, opp.hp - 2);
        state.log = [`【${m.name}】亡语对${opp.name}造成 2 点伤害。`, ...state.log].slice(0, 35);
      } else if (m.deathrattle === 'summon_1_1' && p.board.length < 5) {
        p.board.push({
          uid: state.nextUid++,
          defId: 'token',
          name: '石核碎灵',
          atk: 1,
          hp: 1,
          maxHp: 1,
          taunt: true,
          shield: false,
          canAttack: false,
        });
      }
    }
  }
  checkMcOver(state);
}

export function createMcMatch(
  humanDeck: McDeckId = 'aggro',
  aiDeck?: McDeckId,
  rng: () => number = Math.random,
): McState {
  const aiPool = (['aggro', 'arcane', 'guardian'] as McDeckId[]).filter((d) => d !== humanDeck);
  const chosenAi = aiDeck ?? aiPool[Math.floor(rng() * aiPool.length)];
  let uid = 1;
  const buildDeck = (deckId: McDeckId) =>
    shuffle(
      MC_DECK_META[deckId].cards.map((defId) => ({ uid: uid++, defId })),
      rng,
    );

  const state: McState = {
    players: [
      {
        name: '你',
        deckId: humanDeck,
        hp: 25,
        maxHp: 25,
        mana: 1,
        maxMana: 1,
        deck: buildDeck(humanDeck),
        hand: [],
        board: [],
        fatigue: 0,
      },
      {
        name: `电脑（${MC_DECK_META[chosenAi].name}）`,
        deckId: chosenAi,
        hp: 25,
        maxHp: 25,
        mana: 0,
        maxMana: 0,
        deck: buildDeck(chosenAi),
        hand: [],
        board: [],
        fatigue: 0,
      },
    ],
    turn: 0,
    round: 1,
    phase: 'play',
    winner: null,
    nextUid: uid,
    log: [`对决开始！你选用【${MC_DECK_META[humanDeck].name}】迎战【${MC_DECK_META[chosenAi].name}】。`,],
  };

  drawMcCard(state, 0, 4);
  drawMcCard(state, 1, 4);
  return state;
}

export function playMcCard(
  prev: McState,
  side: 0 | 1,
  cardUid: number,
  target?: { type: 'hero' } | { type: 'enemy_minion'; uid: number } | { type: 'ally_minion'; uid: number },
): McState {
  if (prev.phase !== 'play' || prev.turn !== side) return prev;
  const state: McState = structuredClone(prev);
  const p = state.players[side];
  const opp = state.players[side === 0 ? 1 : 0];
  const idx = p.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return prev;
  const inst = p.hand[idx];
  const def = MC_CARDS[inst.defId];
  if (!def || def.cost > p.mana) return prev;

  if (def.type === 'minion') {
    if (p.board.length >= 5) return prev;
    p.mana -= def.cost;
    p.hand.splice(idx, 1);
    const m: McMinion = {
      uid: inst.uid,
      defId: def.id,
      name: def.name,
      atk: def.atk ?? 1,
      hp: def.hp ?? 1,
      maxHp: def.hp ?? 1,
      taunt: Boolean(def.taunt),
      shield: Boolean(def.shield),
      canAttack: Boolean(def.charge),
      deathrattle: def.deathrattle,
    };
    p.board.push(m);
    state.log = [`${p.name}召唤了【${m.name}】(${m.atk}/${m.hp})。`, ...state.log].slice(0, 35);

    if (def.battlecry === 'draw1') drawMcCard(state, side, 1);
    if (def.battlecry === 'heal3') p.hp = Math.min(p.maxHp, p.hp + 3);
    if (def.battlecry === 'dmg2_enemy') {
      opp.hp = Math.max(0, opp.hp - 2);
      checkMcOver(state);
    }
    if (def.battlecry === 'buff_ally_1_1') {
      for (const ally of p.board) {
        if (ally.uid !== m.uid) {
          ally.atk += 1;
          ally.hp += 1;
          ally.maxHp += 1;
        }
      }
    }
    return state;
  }

  // 法术牌
  if (def.spellEffect === 'buff_ally_2_2') {
    const ally =
      target?.type === 'ally_minion'
        ? p.board.find((m) => m.uid === target.uid)
        : p.board[0];
    if (!ally) return prev;
    p.mana -= def.cost;
    p.hand.splice(idx, 1);
    ally.atk += 2;
    ally.hp += 2;
    ally.maxHp += 2;
    state.log = [`${p.name}施放【${def.name}】，使【${ally.name}】获得 +2/+2。`, ...state.log].slice(0, 35);
    return state;
  }

  p.mana -= def.cost;
  p.hand.splice(idx, 1);

  if (def.spellEffect === 'draw2') {
    drawMcCard(state, side, 2);
    state.log = [`${p.name}施放【${def.name}】，抽了 2 张牌。`, ...state.log].slice(0, 35);
  } else if (def.spellEffect === 'aoe2_enemies') {
    for (const em of opp.board) damageMinion(em, 2);
    state.log = [`${p.name}施放【${def.name}】，清扫敌方随从。`, ...state.log].slice(0, 35);
    cleanupDeadMinions(state);
  } else if (def.spellEffect === 'dmg3_any' || def.spellEffect === 'dmg5_enemy') {
    const dmg = def.spellEffect === 'dmg5_enemy' ? 5 : 3;
    if (target?.type === 'enemy_minion') {
      const em = opp.board.find((m) => m.uid === target.uid);
      if (em) {
        damageMinion(em, dmg);
        state.log = [`${p.name}施放【${def.name}】，对【${em.name}】造成 ${dmg} 点伤害。`, ...state.log].slice(0, 35);
        cleanupDeadMinions(state);
      }
    } else {
      opp.hp = Math.max(0, opp.hp - dmg);
      state.log = [`${p.name}施放【${def.name}】，直击${opp.name} ${dmg} 点伤害。`, ...state.log].slice(0, 35);
      checkMcOver(state);
    }
  }
  return state;
}

export function attackWithMinion(
  prev: McState,
  side: 0 | 1,
  attackerUid: number,
  target: { type: 'hero' } | { type: 'enemy_minion'; uid: number },
): McState {
  if (prev.phase !== 'play' || prev.turn !== side) return prev;
  const state: McState = structuredClone(prev);
  const p = state.players[side];
  const opp = state.players[side === 0 ? 1 : 0];
  const attacker = p.board.find((m) => m.uid === attackerUid);
  if (!attacker || !attacker.canAttack) return prev;

  const hasTaunt = opp.board.some((m) => m.taunt);
  if (target.type === 'hero') {
    if (hasTaunt) return prev;
    attacker.canAttack = false;
    opp.hp = Math.max(0, opp.hp - attacker.atk);
    state.log = [`【${attacker.name}】攻击${opp.name}，造成 ${attacker.atk} 点伤害。`, ...state.log].slice(0, 35);
    checkMcOver(state);
    return state;
  }

  const defender = opp.board.find((m) => m.uid === target.uid);
  if (!defender) return prev;
  if (hasTaunt && !defender.taunt) return prev;

  attacker.canAttack = false;
  damageMinion(defender, attacker.atk);
  damageMinion(attacker, defender.atk);
  state.log = [
    `【${attacker.name}】与【${defender.name}】交锋。`,
    ...state.log,
  ].slice(0, 35);
  cleanupDeadMinions(state);
  return state;
}

export function endMcTurn(prev: McState): McState {
  if (prev.phase !== 'play') return prev;
  const state: McState = structuredClone(prev);
  const next: 0 | 1 = state.turn === 0 ? 1 : 0;
  state.turn = next;
  if (next === 0) state.round += 1;
  const np = state.players[next];
  np.maxMana = Math.min(10, np.maxMana + 1);
  np.mana = np.maxMana;
  for (const m of np.board) m.canAttack = true;
  drawMcCard(state, next, 1);
  return state;
}

export function stepAiMcTurn(prev: McState): McState {
  if (prev.phase !== 'play' || prev.turn !== 1) return prev;
  let state = prev;
  const ai = state.players[1];
  const human = state.players[0];

  // 1. 尝试出牌（优先按费用从高到低）
  const playable = ai.hand
    .map((c) => ({ c, def: MC_CARDS[c.defId] }))
    .filter(({ def }) => def && def.cost <= ai.mana)
    .sort((a, b) => b.def.cost - a.def.cost);

  for (const { c, def } of playable) {
    if (def.type === 'minion' && ai.board.length < 5) {
      return playMcCard(state, 1, c.uid);
    }
    if (def.spellEffect === 'aoe2_enemies' && human.board.length >= 2) {
      return playMcCard(state, 1, c.uid);
    }
    if (def.spellEffect === 'buff_ally_2_2' && ai.board.length > 0) {
      return playMcCard(state, 1, c.uid, { type: 'ally_minion', uid: ai.board[0].uid });
    }
    if (def.spellEffect === 'draw2' && ai.hand.length <= 5) {
      return playMcCard(state, 1, c.uid);
    }
    if (def.spellEffect === 'dmg3_any' || def.spellEffect === 'dmg5_enemy') {
      const dmg = def.spellEffect === 'dmg5_enemy' ? 5 : 3;
      if (human.hp <= dmg) return playMcCard(state, 1, c.uid, { type: 'hero' });
      const threat = human.board.find((m) => m.taunt || m.hp <= dmg);
      if (threat) return playMcCard(state, 1, c.uid, { type: 'enemy_minion', uid: threat.uid });
      return playMcCard(state, 1, c.uid, { type: 'hero' });
    }
  }

  // 2. 指挥随从攻击
  const ready = ai.board.find((m) => m.canAttack);
  if (ready) {
    const taunts = human.board.filter((m) => m.taunt);
    if (taunts.length > 0) {
      return attackWithMinion(state, 1, ready.uid, { type: 'enemy_minion', uid: taunts[0].uid });
    }
    const favorable = human.board.find((m) => m.hp <= ready.atk && m.atk < ready.hp);
    if (favorable && human.hp > ready.atk) {
      return attackWithMinion(state, 1, ready.uid, { type: 'enemy_minion', uid: favorable.uid });
    }
    return attackWithMinion(state, 1, ready.uid, { type: 'hero' });
  }

  return endMcTurn(state);
}

export function saveMcState(state: McState): void {
  try {
    localStorage.setItem(MC_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function loadMcState(): McState | null {
  try {
    const raw = localStorage.getItem(MC_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as McState;
    if (!parsed || !Array.isArray(parsed.players) || parsed.players.length !== 2) return null;
    return parsed;
  } catch {
    return null;
  }
}
