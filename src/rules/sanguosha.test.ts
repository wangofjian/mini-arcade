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
  resolveGuanxing,
  respondSgsPrompt,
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
});
