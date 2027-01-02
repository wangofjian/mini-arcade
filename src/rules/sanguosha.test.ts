import { describe, expect, it, beforeEach } from 'vitest';
import {
  SGS_GENERALS,
  SGS_STORAGE_KEY,
  applySgsDamage,
  attackRange,
  canPlaySgsCard,
  createSgsMatch,
  endSgsPlayPhase,
  loadSgsState,
  maxSlashesPerTurn,
  playSgsCard,
  canUseEquipAsWushengSlash,
  getDistanceDetail,
  getSelectableTargetCards,
  getTargetInvalidReason,
  resolveGuanxing,
  resolveSgsCardPick,
  resolveSgsWuguPick,
  discardSgsCard,
  stepAiSgsAction,
  stepAiSgsTurn,
  respondSgsPrompt,
  type SgsState,
  saveSgsState,
  seatDistance,
  useSgsActiveSkill,
  type SgsCard,
} from './sanguosha';

function makeCard(id: number, kind: SgsCard['kind'], suit: SgsCard['suit'] = 'spade', rank: SgsCard['rank'] = 7): SgsCard {
  return { id, kind, suit, rank };
}

describe('三国杀规则引擎', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => void store.set(k, v),
        removeItem: (k: string) => void store.delete(k),
        clear: () => void store.clear(),
      },
    });
  });

  it('初始化五人身份局与 1v1 单挑，12 位名将与主公血量 +1 正确', () => {
    expect(SGS_GENERALS).toHaveLength(12);
    const five = createSgsMatch('five', 'caocao', 42);
    expect(five.players).toHaveLength(5);
    const lord = five.players.find((p) => p.role === 'lord')!;
    expect(lord.maxHp).toBe(lord.general.maxHp + 1);
    expect(five.players.filter((p) => p.role === 'rebel')).toHaveLength(2);
    expect(five.players.filter((p) => p.role === 'loyalist')).toHaveLength(1);
    expect(five.players.filter((p) => p.role === 'renegade')).toHaveLength(1);

    const duel = createSgsMatch('duel', 'zhaoyun', 99);
    expect(duel.players).toHaveLength(2);
    expect(duel.players[0].general.id).toBe('zhaoyun');
  });

  it('曹操奸雄、司马懿反馈、郭嘉遗计在受伤时正确触发', () => {
    const s = createSgsMatch('duel', 'caocao', 11);
    const slash = makeCard(901, 'slash', 'spade', 9);
    s.discard.push(slash);
    const handBefore = s.players[0].hand.length;
    applySgsDamage(s, 0, 1, 1, slash);
    expect(s.players[0].hand.length).toBe(handBefore + 1);
    expect(s.players[0].hand.some((c) => c.id === 901)).toBe(true);

    const s2 = createSgsMatch('duel', 'simayi', 12);
    const aiBefore = s2.players[1].hand.length;
    const myBefore = s2.players[0].hand.length;
    applySgsDamage(s2, 0, 1, 1);
    // 来源有多张牌时，反馈会暂停让玩家亲手选牌
    expect(s2.pending?.type).toBe('fankui');
    const s2picked = resolveSgsCardPick(s2, { zone: 'hand', index: 0 });
    s2.players = s2picked.players;
    expect(s2.players[0].hand.length).toBe(myBefore + 1);
    expect(s2.players[1].hand.length).toBe(aiBefore - 1);

    const s3 = createSgsMatch('duel', 'guojia', 13);
    const gBefore = s3.players[0].hand.length;
    applySgsDamage(s3, 0, 1, 1);
    expect(s3.players[0].hand.length).toBe(gBefore + 2);
  });

  it('关羽武圣、张飞咆哮、吕布无双与诸葛亮空城+观星', () => {
    // 诸葛亮观星
    const zgl = createSgsMatch('duel', 'zhugeliang', 21);
    expect(zgl.phase).toBe('respond');
    expect(zgl.pending?.type).toBe('guanxing');
    const gxIds = zgl.pending?.type === 'guanxing' ? [zgl.pending.cards[0].id] : [];
    const afterGx = resolveGuanxing(zgl, gxIds);
    expect(afterGx.phase).toBe('play');
    // 空城：无手牌不能被杀
    afterGx.players[0].hand = [];
    afterGx.turn = 1;
    const aiSlash = makeCard(902, 'slash');
    afterGx.players[1].hand = [aiSlash];
    expect(canPlaySgsCard(afterGx, 1, aiSlash, 0)).toBe(false);

    // 关羽武圣：红桃桃/闪可当杀
    const gy = createSgsMatch('duel', 'guanyu', 22);
    const redDodge = makeCard(903, 'dodge', 'heart', 5);
    gy.players[0].hand = [redDodge];
    gy.players[1].hand = [];
    const afterGy = playSgsCard(gy, 0, 903, 1, true);
    expect(afterGy.players[1].hp).toBe(gy.players[1].hp - 1);

    // 张飞咆哮：无限出杀
    const zf = createSgsMatch('duel', 'zhangfei', 23);
    expect(maxSlashesPerTurn(zf.players[0])).toBeGreaterThan(10);

    // 吕布无双：目标只有 1 张闪仍会受伤
    const lb = createSgsMatch('duel', 'lvbu', 24);
    const lbSlash = makeCard(904, 'slash', 'spade', 10);
    lb.players[0].hand = [lbSlash];
    lb.players[1].hand = [makeCard(905, 'dodge', 'diamond', 2)];
    lb.players[1].equip.armor = null;
    const afterLb = playSgsCard(lb, 0, 904, 1);
    expect(afterLb.players[1].hp).toBe(lb.players[1].hp - 1);
  });

  it('孙权制衡、华佗青囊、刘备仁德与周瑜英姿', () => {
    const zy = createSgsMatch('duel', 'zhouyu', 31);
    // 初始 4 张 + 首回合英姿摸 3 张 = 7 张
    expect(zy.players[0].hand.length).toBe(7);

    const sq = createSgsMatch('duel', 'sunquan', 32);
    const beforeLen = sq.players[0].hand.length;
    const ids = sq.players[0].hand.slice(0, 2).map((c) => c.id);
    const afterSq = useSgsActiveSkill(sq, 0, { cardIds: ids });
    expect(afterSq.players[0].skillUsed).toBe(true);
    expect(afterSq.players[0].hand.length).toBe(beforeLen);

    const ht = createSgsMatch('duel', 'huatuo', 33);
    ht.players[0].hp = 1;
    const redCard = makeCard(906, 'slash', 'heart', 10);
    ht.players[0].hand.push(redCard);
    const afterHt = useSgsActiveSkill(ht, 0, { cardIds: [906], targetId: 0 });
    expect(afterHt.players[0].hp).toBe(2);
  });

  it('判定区：乐不思蜀（非红桃跳过出牌）与闪电（♠2-9 雷伤 / 否则传递）', () => {
    const s = createSgsMatch('duel', 'caocao', 41);
    s.players[0].hand = [];
    s.players[1].judges = [makeCard(910, 'indulgence', 'spade', 6)];
    // 放一张黑桃在牌堆顶（pop 取末尾）让乐不思蜀生效
    s.deck.push(makeCard(911, 'slash', 'spade', 8));
    // 接着再放两张摸牌（不会轮到 AI 出牌，直接跳过并回到玩家回合）
    const afterTurn = endSgsPlayPhase(s);
    expect(afterTurn.lastJudge?.reason).toBe('乐不思蜀判定');
    expect(afterTurn.lastJudge?.success).toBe(true);
    expect(afterTurn.turn).toBe(0);

    // 闪电命中 ♠5
    const s2 = createSgsMatch('duel', 'caocao', 42);
    s2.players[0].hand = [];
    s2.players[1].hp = 4;
    s2.players[1].maxHp = 4;
    s2.players[1].hand = [];
    s2.players[1].judges = [makeCard(912, 'lightning', 'spade', 1)];
    // 先摸牌的 2 张在下面，判定牌在最顶（末尾）
    s2.deck.push(makeCard(913, 'dodge', 'diamond', 2));
    s2.deck.push(makeCard(914, 'dodge', 'diamond', 3));
    s2.deck.push(makeCard(915, 'slash', 'spade', 5));
    const afterBolt = endSgsPlayPhase(s2);
    expect(afterBolt.lastJudge?.reason).toBe('闪电判定');
    expect(afterBolt.lastJudge?.success).toBe(true);
    expect(afterBolt.players[1].hp).toBe(1);

    // 闪电未命中（红桃），传递回玩家判定区
    const s3 = createSgsMatch('duel', 'caocao', 43);
    s3.players[0].hand = [];
    s3.players[1].hand = [];
    s3.players[1].judges = [makeCard(916, 'lightning', 'spade', 1)];
    s3.deck.push(makeCard(917, 'dodge', 'diamond', 2));
    s3.deck.push(makeCard(918, 'dodge', 'diamond', 3));
    s3.deck.push(makeCard(919, 'peach', 'heart', 4));
    const afterMiss = endSgsPlayPhase(s3);
    expect(afterMiss.lastJudge?.success).toBe(false);
    expect(afterMiss.players[0].judges.some((j) => j.kind === 'lightning')).toBe(true);
  });

  it('装备效果：诸葛连弩、青龙偃月刀追杀、八卦阵判定、赤兔与的卢距离', () => {
    const s = createSgsMatch('five', 'caocao', 51);
    s.turn = 0;
    s.phase = 'play';
    expect(seatDistance(s, 0, 2)).toBe(2);
    s.players[0].equip.atkHorse = makeCard(920, 'chitu', 'heart', 5);
    expect(seatDistance(s, 0, 2)).toBe(1);
    s.players[2].equip.defHorse = makeCard(921, 'dilu', 'club', 5);
    expect(seatDistance(s, 0, 2)).toBe(2);

    s.players[0].equip.weapon = makeCard(922, 'crossbow', 'club', 1);
    expect(maxSlashesPerTurn(s.players[0])).toBeGreaterThan(10);

    // 青龙偃月刀：范围 3，杀被闪触发追杀弹窗
    const d = createSgsMatch('duel', 'caocao', 52);
    d.players[0].equip.weapon = makeCard(923, 'blade', 'spade', 5);
    expect(attackRange(d.players[0])).toBe(3);
    d.players[0].hand = [makeCard(924, 'slash', 'spade', 7), makeCard(925, 'slash', 'club', 8)];
    d.players[1].hand = [makeCard(926, 'dodge', 'diamond', 2)];
    d.players[1].equip.armor = null;
    const afterFirst = playSgsCard(d, 0, 924, 1);
    expect(afterFirst.phase).toBe('respond');
    expect(afterFirst.pending?.type).toBe('bladeChase');
    const afterChase = respondSgsPrompt(afterFirst, 'play', 925);
    expect(afterChase.players[1].hp).toBe(d.players[1].hp - 1);

    // 八卦阵：判定红桃视为出闪
    const b = createSgsMatch('duel', 'caocao', 53);
    b.players[1].general = SGS_GENERALS.find((g) => g.id === 'liubei')!;
    b.players[0].equip.armor = makeCard(927, 'eightDiagram', 'spade', 2);
    b.players[0].hand = [];
    b.turn = 1;
    b.phase = 'play';
    b.players[1].hand = [makeCard(928, 'slash', 'spade', 9)];
    b.deck.push(makeCard(929, 'peach', 'heart', 6));
    const attacked = playSgsCard(b, 1, 928, 0);
    expect(attacked.phase).toBe('respond');
    const dodged = respondSgsPrompt(attacked, 'eightDiagram');
    expect(dodged.lastJudge?.reason).toBe('八卦阵判定');
    expect(dodged.lastJudge?.success).toBe(true);
    expect(dodged.phase).toBe('play');
    expect(dodged.players[0].hp).toBe(b.players[0].hp);
  });

  it('五人局胜负结算与本机存档恢复/损坏回退', () => {
    const s = createSgsMatch('five', 'caocao', 61);
    const lord = s.players.find((p) => p.role === 'lord')!;
    lord.hand = [];
    lord.hp = 1;
    for (const p of s.players) p.hand = [];
    applySgsDamage(s, lord.id, 1, null);
    expect(s.phase).toBe('over');
    expect(s.winnerText).toContain('反贼');

    saveSgsState(s);
    const loaded = loadSgsState();
    expect(loaded?.winnerText).toBe(s.winnerText);

    localStorage.setItem(SGS_STORAGE_KEY, '{corrupt json');
    expect(loadSgsState()).toBeNull();
  });

  it('距离公式校验：最短环距、最小距离 1、距离不够不能出杀、顺手不受青龙刀攻距影响', () => {
    const s = createSgsMatch('five', 'caocao', 71);
    s.turn = 0;
    s.phase = 'play';
    // 相邻基础距离 1，装备赤兔(-1)后最小距离仍为 1
    expect(seatDistance(s, 0, 1)).toBe(1);
    s.players[0].equip.atkHorse = makeCard(940, 'chitu', 'heart', 5);
    expect(seatDistance(s, 0, 1)).toBe(1);
    expect(getDistanceDetail(s, 0, 1)).toMatchObject({ base: 1, final: 1, atkHorseName: '赤兔' });

    // 卸下赤兔：距座位 2 为 2，无武器攻距 1 -> 不能出杀
    s.players[0].equip.atkHorse = null;
    s.players[0].equip.weapon = null;
    const slash = makeCard(941, 'slash', 'spade', 9);
    s.players[0].hand = [slash];
    expect(seatDistance(s, 0, 2)).toBe(2);
    expect(canPlaySgsCard(s, 0, slash, 2)).toBe(false);
    expect(getTargetInvalidReason(s, 0, slash, 2)).toContain('够不着');

    // 装备青龙偃月刀（攻距 3）后可杀座位 2，但顺手牵羊仍需实际距离 <= 1，不能顺座位 2
    s.players[0].equip.weapon = makeCard(942, 'blade', 'spade', 5);
    const snatch = makeCard(943, 'snatch', 'diamond', 3);
    s.players[0].hand = [slash, snatch];
    s.players[2].hand = [makeCard(944, 'dodge', 'heart', 2)];
    expect(canPlaySgsCard(s, 0, slash, 2)).toBe(true);
    expect(canPlaySgsCard(s, 0, snatch, 2)).toBe(false);
    expect(getTargetInvalidReason(s, 0, snatch, 2)).toContain('顺手需距 1');
  });

  it('孙权【制衡】可同时弃置手牌与装备区牌并摸等量牌', () => {
    const sq = createSgsMatch('duel', 'sunquan', 72);
    const h1 = makeCard(950, 'slash', 'spade', 7);
    const eqW = makeCard(951, 'crossbow', 'diamond', 1);
    const eqH = makeCard(952, 'chitu', 'heart', 5);
    sq.players[0].hand = [h1];
    sq.players[0].equip.weapon = eqW;
    sq.players[0].equip.atkHorse = eqH;
    const after = useSgsActiveSkill(sq, 0, { cardIds: [950, 951, 952] });
    expect(after.players[0].skillUsed).toBe(true);
    expect(after.players[0].equip.weapon).toBeNull();
    expect(after.players[0].equip.atkHorse).toBeNull();
    expect(after.players[0].hand.length).toBe(3);
  });

  it('关羽【武圣】可用装备区红牌出杀，且依赖该装备攻距或连弩次数时禁止打出', () => {
    const s = createSgsMatch('five', 'guanyu', 73);
    s.turn = 0;
    s.phase = 'play';
    // 1. 装备红桃赤兔：对相邻座位 1（基础距 1）卸下赤兔后仍距 1 <= 攻距 1 -> 允许武圣出杀
    const chitu = makeCard(955, 'chitu', 'heart', 5);
    s.players[0].equip.atkHorse = chitu;
    s.players[1].hand = [];
    expect(canUseEquipAsWushengSlash(s, s.players[0], 'atkHorse', 1).ok).toBe(true);
    // 对座位 2（基础距 2）卸下赤兔后距 2 > 攻距 1 -> 禁止！
    expect(canUseEquipAsWushengSlash(s, s.players[0], 'atkHorse', 2).ok).toBe(false);
    expect(canPlaySgsCard(s, 0, chitu, 2)).toBe(false);

    const hpBefore = s.players[1].hp;
    const afterSlash = playSgsCard(s, 0, 955, 1, true);
    expect(afterSlash.players[0].equip.atkHorse).toBeNull();
    expect(afterSlash.players[1].hp).toBe(hpBefore - 1);

    // 2. 装备方块诸葛连弩：已出过 1 张杀（slashesUsed=1）时不可把连弩当杀
    const xbow = makeCard(956, 'crossbow', 'diamond', 1);
    afterSlash.players[0].equip.weapon = xbow;
    expect(afterSlash.players[0].slashesUsed).toBe(1);
    expect(canUseEquipAsWushengSlash(afterSlash, afterSlash.players[0], 'weapon', 1).ok).toBe(false);
  });

  it('司马懿【反馈】可在受伤后选择获得对方装备牌', () => {
    const s = createSgsMatch('duel', 'simayi', 74);
    const armor = makeCard(960, 'eightDiagram', 'spade', 2);
    s.players[1].equip.armor = armor;
    s.players[1].hand = [makeCard(961, 'slash', 'club', 5)];
    applySgsDamage(s, 0, 1, 1);
    expect(s.phase).toBe('respond');
    expect(s.pending?.type).toBe('fankui');
    const picked = resolveSgsCardPick(s, { zone: 'equip', slot: 'armor' });
    expect(picked.phase).toBe('play');
    expect(picked.players[1].equip.armor).toBeNull();
    expect(picked.players[0].hand.some((c) => c.id === 960)).toBe(true);
  });

  it('华佗【青囊】可用任意黑牌手牌回血且不可用装备牌，回合外【急救】可用装备红牌自救', () => {
    const ht = createSgsMatch('duel', 'huatuo', 75);
    ht.players[0].hp = 1;
    const blackHand = makeCard(965, 'slash', 'spade', 8);
    const redEquip = makeCard(966, 'chitu', 'heart', 5);
    ht.players[0].hand = [blackHand];
    ht.players[0].equip.atkHorse = redEquip;

    // 尝试用装备牌发动青囊 -> 应被拒绝
    const bad = useSgsActiveSkill(ht, 0, { cardIds: [966], targetId: 0 });
    expect(bad.players[0].hp).toBe(1);
    expect(bad.players[0].skillUsed).toBe(false);

    // 用黑色手牌发动青囊 -> 成功回血
    const ok = useSgsActiveSkill(ht, 0, { cardIds: [965], targetId: 0 });
    expect(ok.players[0].hp).toBe(2);
    expect(ok.players[0].skillUsed).toBe(true);

    // 回合外濒死：无手牌，仅装备区有红桃赤兔 -> 触发【急救】自救
    ok.turn = 1;
    ok.players[0].hp = 1;
    ok.players[0].hand = [];
    applySgsDamage(ok, 0, 1, 1);
    expect(ok.players[0].alive).toBe(true);
    expect(ok.players[0].hp).toBe(1);
    expect(ok.players[0].equip.atkHorse).toBeNull();
  });

  it('【过河拆桥】与【顺手牵羊】可精确选择拆/顺目标装备区或判定区延时锦囊', () => {
    const s = createSgsMatch('duel', 'caocao', 76);
    const dism = makeCard(970, 'dismantle', 'spade', 3);
    const snatch = makeCard(971, 'snatch', 'diamond', 3);
    const targetArmor = makeCard(972, 'eightDiagram', 'spade', 2);
    const targetJudge = makeCard(973, 'indulgence', 'heart', 6);
    s.players[0].hand = [dism, snatch];
    s.players[1].hand = [makeCard(974, 'slash', 'club', 6)];
    s.players[1].equip.armor = targetArmor;
    s.players[1].judges = [targetJudge];

    expect(getSelectableTargetCards(s.players[1], true).length).toBe(3);

    // 过河拆桥精准拆判定区乐不思蜀
    const afterDism = playSgsCard(s, 0, 970, 1);
    expect(afterDism.phase).toBe('respond');
    expect(afterDism.pending?.type).toBe('pickTargetCard');
    const pickedJudge = resolveSgsCardPick(afterDism, { zone: 'judge', cardId: 973 });
    expect(pickedJudge.phase).toBe('play');
    expect(pickedJudge.players[1].judges).toHaveLength(0);
    expect(pickedJudge.discard.some((c) => c.id === 973)).toBe(true);

    // 顺手牵羊精准顺走装备区八卦阵
    const afterSnatch = playSgsCard(pickedJudge, 0, 971, 1);
    expect(afterSnatch.phase).toBe('respond');
    expect(afterSnatch.pending?.type).toBe('pickTargetCard');
    const pickedEquip = resolveSgsCardPick(afterSnatch, { zone: 'equip', slot: 'armor' });
    expect(pickedEquip.phase).toBe('play');
    expect(pickedEquip.players[1].equip.armor).toBeNull();
    expect(pickedEquip.players[0].hand.some((c) => c.id === 972)).toBe(true);
  });

  it('八人身份局初始化、8 人环距离、胜负判定与 3v3 阵营战、分步 AI 推进', () => {
    // 8 人身份局
    const eight = createSgsMatch('eight', 'caocao', 81);
    expect(eight.players).toHaveLength(8);
    expect(new Set(eight.players.map((p) => p.general.id)).size).toBe(8);
    expect(eight.players.filter((p) => p.role === 'lord')).toHaveLength(1);
    expect(eight.players.filter((p) => p.role === 'loyalist')).toHaveLength(2);
    expect(eight.players.filter((p) => p.role === 'rebel')).toHaveLength(4);
    expect(eight.players.filter((p) => p.role === 'renegade')).toHaveLength(1);
    const eightLord = eight.players.find((p) => p.role === 'lord')!;
    expect(eightLord.maxHp).toBe(eightLord.general.maxHp + 1);
    // 8 人环：座位 0 到座位 4 基础距离为 4，到座位 6 为 2
    expect(seatDistance(eight, 0, 4)).toBe(4);
    expect(seatDistance(eight, 0, 6)).toBe(2);

    // 3v3 阵营战
    const t3 = createSgsMatch('3v3', 'liubei', 82);
    expect(t3.players).toHaveLength(6);
    expect(t3.players.filter((p) => p.team === 'red')).toHaveLength(3);
    expect(t3.players.filter((p) => p.team === 'blue')).toHaveLength(3);
    const blueBoss = t3.players.find((p) => p.team === 'blue' && p.role === 'lord')!;
    expect(blueBoss.maxHp).toBe(blueBoss.general.maxHp + 1);
    for (const p of t3.players) p.hand = [];
    blueBoss.hp = 1;
    applySgsDamage(t3, blueBoss.id, 1, 0);
    expect(t3.phase).toBe('over');
    expect(t3.winnerText).toContain('红方');

    // 分步 AI 推进：每次 stepAiSgsAction 只执行 1 步，不瞬间结束整个回合
    const stepMatch = createSgsMatch('duel', 'caocao', 83);
    stepMatch.turn = 1;
    stepMatch.phase = 'play';
    stepMatch.aiStepsThisTurn = 0;
    stepMatch.players[1].hand = [
      makeCard(980, 'blade', 'spade', 5),
      makeCard(981, 'eightDiagram', 'spade', 2),
    ];
    const afterOne = stepAiSgsAction(stepMatch);
    expect(afterOne.turn).toBe(1);
    expect(afterOne.players[1].equip.weapon?.id).toBe(980);
    expect(afterOne.players[1].equip.armor).toBeNull();
    const afterTwo = stepAiSgsAction(afterOne);
    expect(afterTwo.players[1].equip.armor?.id).toBe(981);
  });
});

describe('三国杀选牌交互：五谷丰登 / 拆顺手牌索引 / 反馈', () => {
  function setup(general = 'caocao') {
    const s = createSgsMatch('five', general, 2027);
    s.turn = 0;
    s.phase = 'play';
    s.pending = null;
    for (const p of s.players) {
      p.alive = true;
      p.equip = { weapon: null, armor: null, atkHorse: null, defHorse: null };
      p.judges = [];
    }
    return s;
  }

  it('玩家打出【五谷丰登】：亮出存活人数张明牌并暂停让玩家先选，选完后电脑依次选完', () => {
    const s = setup();
    const alive = s.players.filter((p) => p.alive).length;
    s.players[0].hand = [makeCard(3001, 'harvest', 'heart', 3)];
    const revealed = [
      makeCard(3101, 'slash'),
      makeCard(3102, 'dodge', 'diamond', 2),
      makeCard(3103, 'peach', 'heart', 5),
      makeCard(3104, 'exnihilo', 'heart', 7),
      makeCard(3105, 'duel', 'spade', 1),
    ].slice(0, alive);
    // deck.pop() 为牌堆顶：最后放入的最先翻出
    s.deck.push(...[...revealed].reverse());
    const before = s.players.map((p) => p.hand.length);

    const after = playSgsCard(s, 0, 3001);
    expect(after.phase).toBe('respond');
    expect(after.pending?.type).toBe('wugu');
    if (after.pending?.type !== 'wugu') throw new Error('no wugu');
    expect(after.pending.pool.map((c) => c.id)).toEqual(revealed.map((c) => c.id));
    expect(after.pending.remainingOrder).toEqual(s.players.slice(1).filter((p) => p.alive).map((p) => p.id));

    // 存档可恢复 wugu pending
    saveSgsState(after);
    const loaded = loadSgsState();
    expect(loaded?.pending?.type).toBe('wugu');
    if (loaded?.pending?.type === 'wugu') expect(loaded.pending.pool).toHaveLength(alive);

    const done = resolveSgsWuguPick(after, 3103);
    expect(done.players[0].hand.some((c) => c.id === 3103)).toBe(true);
    expect(done.pending).toBeNull();
    expect(done.phase).toBe('play');
    expect(done.turn).toBe(0);
    // 玩家手牌：-1 五谷 +1 选牌
    expect(done.players[0].hand.length).toBe(before[0]);
    for (let i = 1; i < done.players.length; i++) {
      if (done.players[i].alive) expect(done.players[i].hand.length).toBe(before[i] + 1);
    }
    const ids = new Set([...done.players.flatMap((p) => p.hand.map((c) => c.id)), ...done.discard.map((c) => c.id)]);
    for (const c of revealed) expect(ids.has(c.id)).toBe(true);
    expect(done.log.some((l) => l.includes('通过【五谷丰登】选走了'))).toBe(true);
  });

  it('电脑打出【五谷丰登】：排在玩家前的电脑先选，轮到玩家暂停，玩家选后剩余电脑继续', () => {
    const s = setup();
    s.turn = 2;
    s.players[2].hand = [makeCard(3201, 'harvest', 'heart', 4)];
    const revealed = [
      makeCard(3301, 'slash'),
      makeCard(3302, 'dodge', 'diamond', 2),
      makeCard(3303, 'peach', 'heart', 5),
      makeCard(3304, 'exnihilo', 'heart', 7),
      makeCard(3305, 'duel', 'spade', 1),
    ];
    s.deck.push(...[...revealed].reverse());
    const ai2Before = s.players[2].hand.length;

    const after = playSgsCard(s, 2, 3201);
    expect(after.pending?.type).toBe('wugu');
    if (after.pending?.type !== 'wugu') throw new Error('no wugu');
    // 座位 2 先选，然后 3、4，然后 0（玩家）
    expect(after.players[2].hand.length).toBe(ai2Before - 1 + 1);
    expect(after.pending.pool).toHaveLength(2);
    expect(after.pending.remainingOrder).toEqual([1]);
    const chosen = after.pending.pool[1].id;

    const done = resolveSgsWuguPick(after, chosen);
    expect(done.players[0].hand.some((c) => c.id === chosen)).toBe(true);
    expect(done.pending).toBeNull();
    expect(done.phase).toBe('play');
    expect(done.turn).toBe(2);
    const left = revealed.filter((c) => done.deck.some((d) => d.id === c.id));
    expect(left).toHaveLength(0);
  });

  it('【过河拆桥】目标只有多张手牌时也暂停，可按手牌索引拆指定的那张', () => {
    const s = setup();
    s.players[0].hand = [makeCard(3401, 'dismantle')];
    s.players[1].hand = [makeCard(3411, 'slash'), makeCard(3412, 'dodge'), makeCard(3413, 'peach')];
    const after = playSgsCard(s, 0, 3401, 1);
    expect(after.phase).toBe('respond');
    expect(after.pending?.type).toBe('pickTargetCard');
    expect(getSelectableTargetCards(after.players[1], true)).toHaveLength(3);
    const picked = resolveSgsCardPick(after, { zone: 'hand', index: 1 });
    expect(picked.players[1].hand.map((c) => c.id)).toEqual([3411, 3413]);
    expect(picked.discard.some((c) => c.id === 3412)).toBe(true);
    expect(picked.phase).toBe('play');
  });

  it('【顺手牵羊】可按手牌索引顺走指定手牌，也可指定装备槽或判定牌', () => {
    const s = setup();
    s.players[0].hand = [makeCard(3501, 'snatch', 'diamond', 3), makeCard(3502, 'snatch', 'diamond', 4)];
    s.players[1].hand = [makeCard(3511, 'slash'), makeCard(3512, 'dodge')];
    s.players[1].equip.armor = makeCard(3513, 'eightDiagram', 'spade', 2);
    s.players[1].judges = [makeCard(3514, 'lightning', 'spade', 1)];
    const after = playSgsCard(s, 0, 3501, 1);
    expect(after.pending?.type).toBe('pickTargetCard');
    const p1 = resolveSgsCardPick(after, { zone: 'hand', index: 0 });
    expect(p1.players[0].hand.some((c) => c.id === 3511)).toBe(true);
    expect(p1.players[1].hand.map((c) => c.id)).toEqual([3512]);

    const again = playSgsCard(p1, 0, 3502, 1);
    expect(again.pending?.type).toBe('pickTargetCard');
    const p2 = resolveSgsCardPick(again, { zone: 'judge', cardId: 3514 });
    expect(p2.players[1].judges).toHaveLength(0);
    expect(p2.players[0].hand.some((c) => c.id === 3514)).toBe(true);
    expect(p2.players[1].equip.armor?.id).toBe(3513);
  });

  it('目标全身只有 1 张牌时直接生效，不弹选牌', () => {
    const s = setup();
    s.players[0].hand = [makeCard(3601, 'dismantle')];
    s.players[1].hand = [makeCard(3611, 'slash')];
    const after = playSgsCard(s, 0, 3601, 1);
    expect(after.pending).toBeNull();
    expect(after.players[1].hand).toHaveLength(0);
  });

  it('司马懿【反馈】来源只有多张手牌时也暂停，可按索引获得指定手牌', () => {
    const s = createSgsMatch('duel', 'simayi', 77);
    s.players[1].equip = { weapon: null, armor: null, atkHorse: null, defHorse: null };
    s.players[1].hand = [makeCard(3701, 'slash'), makeCard(3702, 'dodge'), makeCard(3703, 'peach')];
    applySgsDamage(s, 0, 1, 1);
    expect(s.pending?.type).toBe('fankui');
    const picked = resolveSgsCardPick(s, { zone: 'hand', index: 2 });
    expect(picked.players[0].hand.some((c) => c.id === 3703)).toBe(true);
    expect(picked.players[1].hand.map((c) => c.id)).toEqual([3701, 3702]);
  });
  it('复现修复：8人局电脑郭嘉打【南蛮入侵】玩家孙权承受1点伤害后必须回到 play 且可继续推进', () => {
    const s = createSgsMatch('eight', 'sunquan', 108);
    // 安排 3 号位电脑为郭嘉并轮到他出牌
    const guojia = SGS_GENERALS.find((g) => g.id === 'guojia')!;
    s.players[3].general = guojia;
    s.players[3].name = '郭嘉';
    s.turn = 3;
    s.phase = 'play';
    s.pending = null;
    s.players[0].hp = 4;
    s.players[0].hand = [makeCard(4001, 'blade', 'spade', 5), makeCard(4002, 'peach', 'heart', 6)];
    s.players[3].hand = [makeCard(4003, 'barbarians', 'spade', 7)];
    // 其他电脑手牌清空以便观察剩余 AOE 队列继续结算
    for (const p of s.players) {
      if (p.id !== 0 && p.id !== 3) p.hand = [];
    }

    const afterPlay = playSgsCard(s, 3, 4003);
    expect(afterPlay.phase).toBe('respond');
    expect(afterPlay.pending?.type).toBe('aoeSlash');

    // 玩家选择承受 1 点伤害（不打出杀）
    const afterSkip = respondSgsPrompt(afterPlay, 'skip');
    expect(afterSkip.players[0].hp).toBe(3);
    expect(afterSkip.pending).toBeNull();
    expect(afterSkip.phase).toBe('play');
    expect(afterSkip.turn).toBe(3);

    // 电脑郭嘉能够继续推进并结束本回合，绝不卡死
    const afterAi = stepAiSgsAction(afterSkip);
    expect(afterAi.phase === 'respond' && afterAi.pending === null).toBe(false);
    expect(afterAi.turn !== 3 || afterAi.phase === 'over').toBe(true);
  });

  it('【万箭齐发】承受伤害与【决斗】玩家出杀击伤电脑后均不卡在 respond', () => {
    const s = createSgsMatch('five', 'sunquan', 202);
    s.turn = 1;
    s.phase = 'play';
    s.pending = null;
    s.players[0].hand = [makeCard(4101, 'slash')];
    s.players[1].hand = [makeCard(4102, 'arrows', 'heart', 1)];
    const afterArchery = playSgsCard(s, 1, 4102);
    expect(afterArchery.pending?.type).toBe('aoeDodge');
    const afterSkipArchery = respondSgsPrompt(afterArchery, 'skip');
    expect(afterSkipArchery.pending).toBeNull();
    expect(afterSkipArchery.phase).toBe('play');

    // 决斗：电脑发动决斗，玩家有杀、电脑无杀
    const s2 = createSgsMatch('duel', 'sunquan', 203);
    s2.turn = 1;
    s2.phase = 'play';
    s2.pending = null;
    s2.players[0].hand = [makeCard(4201, 'slash')];
    s2.players[1].hand = [makeCard(4202, 'duel', 'spade', 1)];
    const afterDuel = playSgsCard(s2, 1, 4202, 0);
    expect(afterDuel.pending?.type).toBe('duel');
    const afterPlaySlash = respondSgsPrompt(afterDuel, 'play', 4201);
    expect(afterPlaySlash.pending).toBeNull();
    expect(afterPlaySlash.phase).toBe('play');
    expect(afterPlaySlash.players[1].hp).toBe(s2.players[1].hp - 1);
  });

  it('司马懿在【南蛮入侵】承受伤害触发【反馈】选牌后，继续完成剩余 AOE 队列并回到 play', () => {
    const s = createSgsMatch('five', 'simayi', 250);
    s.turn = 1;
    s.phase = 'play';
    s.pending = null;
    s.players[0].hand = [makeCard(4251, 'peach')];
    s.players[1].hand = [makeCard(4252, 'barbarians', 'spade', 7), makeCard(4253, 'slash'), makeCard(4254, 'dodge')];
    for (const p of s.players) {
      if (p.id !== 0 && p.id !== 1) p.hand = [];
    }
    const afterAoe = playSgsCard(s, 1, 4252);
    expect(afterAoe.pending?.type).toBe('aoeSlash');
    const afterDamage = respondSgsPrompt(afterAoe, 'skip');
    expect(afterDamage.phase).toBe('respond');
    expect(afterDamage.pending?.type).toBe('fankui');
    const afterFankui = resolveSgsCardPick(afterDamage, { zone: 'hand', index: 0 });
    expect(afterFankui.pending).toBeNull();
    expect(afterFankui.phase).toBe('play');
    expect(afterFankui.turn).toBe(1);
  });

  it('判定阶段【闪电】劈死当前回合者但游戏未结束时，自动切到下一名存活角色', () => {
    const s = createSgsMatch('five', 'caocao', 301);
    s.turn = 0;
    s.phase = 'play';
    s.players[0].hand = [];
    // 让 1 号位（非主公且不是唯一反贼，避免劈死即结束）只有 1 血且头顶闪电
    const target = s.players[1];
    target.role = 'rebel';
    s.players[2].role = 'rebel';
    s.players[3].role = 'loyalist';
    s.players[4].role = 'lord';
    target.hp = 1;
    target.hand = [];
    target.judges = [makeCard(4301, 'lightning', 'spade', 1)];
    // 牌堆顶放黑桃 5 必定触发闪电
    s.deck.push(makeCard(4302, 'slash', 'spade', 5));

    const next = endSgsPlayPhase(s);
    expect(next.players[1].alive).toBe(false);
    expect(next.phase).not.toBe('over');
    expect(next.turn).not.toBe(1);
    expect(next.players[next.turn].alive).toBe(true);
  });

  it('loadSgsState 能自动修复卡在 phase=respond 且 pending=null 的旧存档', () => {
    const broken = createSgsMatch('eight', 'sunquan', 404);
    broken.turn = 3;
    broken.phase = 'respond';
    broken.pending = null;
    saveSgsState(broken);

    const healed = loadSgsState();
    expect(healed).not.toBeNull();
    expect(healed?.phase).toBe('play');
    expect(healed?.pending).toBeNull();
    expect(healed?.players[healed!.turn].alive).toBe(true);
  });

  it('多局随机自动对局压力测试（8人/5人/3v3/1v1）：全程严格满足状态机不变量且不卡死', () => {
    const assertInvariant = (st: SgsState) => {
      if (st.phase === 'over') {
        expect(st.pending).toBeNull();
        return;
      }
      if (st.phase === 'respond') {
        expect(st.pending).not.toBeNull();
      } else {
        expect(st.pending).toBeNull();
        expect(st.players[st.turn]?.alive).toBe(true);
      }
    };

    const modes = ['eight', 'five', '3v3', 'duel'] as const;
    for (let i = 0; i < 36; i++) {
      const mode = modes[i % modes.length];
      const gen = SGS_GENERALS[i % SGS_GENERALS.length].id;
      let st = createSgsMatch(mode, gen, 1000 + i * 17);
      assertInvariant(st);

      for (let step = 0; step < 180 && st.phase !== 'over'; step++) {
        if (st.phase === 'respond' && st.pending) {
          const p = st.pending;
          if (p.type === 'wugu') {
            st = resolveSgsWuguPick(st, p.pool[0].id);
          } else if (p.type === 'guanxing') {
            st = resolveGuanxing(st, [p.cards[0].id]);
          } else if (p.type === 'pickTargetCard') {
            const opts = getSelectableTargetCards(st.players[p.targetId], true);
            st = resolveSgsCardPick(st, opts.length > 0 ? opts[0].pick : 'skip');
          } else if (p.type === 'fankui') {
            const opts = getSelectableTargetCards(st.players[p.sourceId], false);
            st = resolveSgsCardPick(st, opts.length > 0 ? opts[0].pick : 'skip');
          } else {
            // 交替模拟玩家「承受伤害/放弃」和「出牌响应」，确保覆盖 AOE 承受伤害分支
            st = respondSgsPrompt(st, step % 2 === 0 ? 'skip' : 'play');
          }
        } else if (st.phase === 'discard') {
          const human = st.players[st.turn];
          st = discardSgsCard(st, human.hand[0].id);
        } else if (st.phase === 'play') {
          const cur = st.players[st.turn];
          if (cur.isHuman) {
            const playable = cur.hand.find((c) => canPlaySgsCard(st, cur.id, c));
            if (playable && step % 3 !== 0) {
              const tgt = st.players.find((t) => t.alive && t.id !== cur.id && canPlaySgsCard(st, cur.id, playable, t.id));
              st = playSgsCard(st, cur.id, playable.id, tgt?.id);
            } else {
              st = endSgsPlayPhase(st);
            }
          } else {
            st = step % 2 === 0 ? stepAiSgsAction(st) : stepAiSgsTurn(st);
          }
        }
        assertInvariant(st);
      }
    }
  });
});

