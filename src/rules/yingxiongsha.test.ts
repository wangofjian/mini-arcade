import { describe, expect, it, beforeEach } from 'vitest';
import {
  YXS_HEROES,
  YXS_STORAGE_KEY,
  applyYxsDamage,
  createYxsMatch,
  endYxsPlayPhase,
  loadYxsState,
  playYxsCard,
  respondYxsPrompt,
  saveYxsState,
  useYxsActiveSkill,
  yxsAttackRange,
  yxsHandLimit,
  yxsMaxSlashes,
  yxsSeatDistance,
  type YxsCard,
} from './yingxiongsha';

function makeCard(id: number, kind: YxsCard['kind'], suit: YxsCard['suit'] = 'spade', rank: YxsCard['rank'] = 7): YxsCard {
  return { id, kind, suit, rank };
}

describe('英雄杀规则引擎', () => {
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

  it('初始化 3v3 阵营对抗与五人身份局，12 位跨朝代英雄齐全', () => {
    expect(YXS_HEROES).toHaveLength(12);
    const team = createYxsMatch('team3v3', 'yingzheng', 101);
    expect(team.players).toHaveLength(6);
    expect(team.players.filter((p) => p.team === 'red')).toHaveLength(3);
    expect(team.players.filter((p) => p.team === 'blue')).toHaveLength(3);
    expect(team.players[0].role).toBe('redLeader');
    expect(team.players[0].maxHp).toBe(team.players[0].hero.maxHp + 1);
    // 嬴政集权：初始4 + 摸3 = 7，手牌上限 hp + 1
    expect(team.players[0].hand.length).toBe(7);
    expect(yxsHandLimit(team.players[0])).toBe(team.players[0].hp + 1);

    const five = createYxsMatch('five', 'liubang', 102);
    expect(five.players).toHaveLength(5);
  });

  it('项羽霸王、刘邦驭人、韩信兵仙、武则天迁都、李世民控局、扁鹊回春', () => {
    // 项羽：需 2 闪 + 低血增伤
    const xy = createYxsMatch('team3v3', 'xiangyu', 111);
    xy.players[0].hp = 2;
    xy.players[0].hand = [makeCard(801, 'slash')];
    xy.players[1].hand = [makeCard(802, 'dodge', 'diamond', 2)];
    xy.players[1].equip.armor = null;
    const afterXy = playYxsCard(xy, 0, 801, 1);
    expect(afterXy.players[1].hp).toBe(xy.players[1].hp - 2);

    // 刘邦驭人：弃 1 摸 2
    const lb = createYxsMatch('team3v3', 'liubang', 112);
    const lenBefore = lb.players[0].hand.length;
    const afterLb = useYxsActiveSkill(lb, 0, { cardId: lb.players[0].hand[0].id });
    expect(afterLb.players[0].hand.length).toBe(lenBefore + 1);

    // 韩信兵仙：黑牌当釜底抽薪
    const hx = createYxsMatch('team3v3', 'hanxin', 113);
    const blk = makeCard(803, 'slash', 'club', 4);
    hx.players[0].hand.push(blk);
    const targetCardsBefore = hx.players[1].hand.length;
    const afterHx = useYxsActiveSkill(hx, 0, { cardId: 803, targetId: 1 });
    expect(afterHx.players[1].hand.length).toBe(targetCardsBefore - 1);

    // 武则天迁都：交换手牌
    const wzt = createYxsMatch('team3v3', 'wuzetian', 114);
    const myCard = makeCard(804, 'slash', 'spade', 9);
    const enemyCard = makeCard(805, 'medicine', 'heart', 4);
    wzt.players[0].hand = [myCard];
    wzt.players[1].hand = [enemyCard];
    const afterWzt = useYxsActiveSkill(wzt, 0, { cardId: 804, targetId: 1 });
    expect(afterWzt.players[0].hand[0].id).toBe(805);
    expect(afterWzt.players[1].hand[0].id).toBe(804);

    // 李世民控局：回合结束手牌不足 3 张补至 3 张
    const lsm = createYxsMatch('team3v3', 'lishimin', 115);
    lsm.players[0].hand = [makeCard(806, 'dodge', 'diamond', 3)];
    const afterLsm = endYxsPlayPhase(lsm);
    expect(afterLsm.players[0].hand.length).toBe(3);

    // 扁鹊回春：弃红牌回 1 血
    const bq = createYxsMatch('team3v3', 'bianque', 116);
    bq.players[0].hp = 2;
    bq.players[0].hand.push(makeCard(807, 'dodge', 'heart', 2));
    const afterBq = useYxsActiveSkill(bq, 0, { cardId: 807, targetId: 0 });
    expect(afterBq.players[0].hp).toBe(3);
  });

  it('岳飞精忠、花木兰替父、荆轲刺秦、程咬金三板斧、穆桂英破阵', () => {
    // 岳飞精忠：受杀前红牌判定减伤 1
    const yf = createYxsMatch('team3v3', 'yuefei', 121);
    yf.deck.push(makeCard(810, 'medicine', 'heart', 7));
    const hpBefore = yf.players[0].hp;
    applyYxsDamage(yf, 0, 1, 1, true);
    expect(yf.players[0].hp).toBe(hpBefore);
    expect(yf.lastJudge?.reason).toBe('岳飞·精忠判定');

    // 花木兰替父：闪当杀且首杀命中摸 1 牌
    const hml = createYxsMatch('team3v3', 'huamulan', 122);
    hml.players[0].hand = [makeCard(811, 'dodge', 'diamond', 5)];
    hml.players[1].hand = [];
    hml.players[1].equip.armor = null;
    const afterHml = playYxsCard(hml, 0, 811, 1);
    expect(afterHml.players[1].hp).toBe(hml.players[1].hp - 1);
    expect(afterHml.players[0].hand.length).toBe(1);

    // 荆轲刺秦：无视防御马与玉如意，目标无手牌伤害 +1
    const jk = createYxsMatch('team3v3', 'jingke', 123);
    jk.players[0].hand = [makeCard(812, 'slash')];
    jk.players[1].hand = [];
    jk.players[1].equip.defHorse = makeCard(813, 'defHorse', 'spade', 5);
    jk.players[1].equip.armor = makeCard(814, 'jadeRuyi', 'spade', 2);
    const afterJk = playYxsCard(jk, 0, 812, 1);
    expect(afterJk.players[1].hp).toBe(jk.players[1].hp - 2);

    // 程咬金三板斧：命中触发二选一
    const cyj = createYxsMatch('team3v3', 'chengyaojin', 124);
    cyj.players[0].hand = [makeCard(815, 'slash')];
    cyj.players[1].hand = [];
    cyj.players[1].equip.armor = null;
    const hitPrompt = playYxsCard(cyj, 0, 815, 1);
    expect(hitPrompt.phase).toBe('respond');
    expect(hitPrompt.pending?.type).toBe('sanbanfu');
    const afterExtra = respondYxsPrompt(hitPrompt, 'extraDmg');
    expect(afterExtra.players[1].hp).toBe(cyj.players[1].hp - 2);

    // 穆桂英破阵：装备区有牌时攻击范围 +1 且可出 2 杀
    const mgy = createYxsMatch('team3v3', 'muguiying', 125);
    expect(yxsAttackRange(mgy.players[0])).toBe(1);
    expect(yxsMaxSlashes(mgy.players[0])).toBe(1);
    mgy.players[0].equip.armor = makeCard(816, 'jadeRuyi', 'club', 2);
    expect(yxsAttackRange(mgy.players[0])).toBe(2);
    expect(yxsMaxSlashes(mgy.players[0])).toBe(2);
  });

  it('判定区（画地为牢/天雷）与装备（虎符/龙鳞刀/玉如意/马匹）', () => {
    const s = createYxsMatch('team3v3', 'liubang', 131);
    expect(yxsSeatDistance(s, 0, 2)).toBe(2);
    s.players[0].equip.atkHorse = makeCard(820, 'atkHorse', 'heart', 5);
    expect(yxsSeatDistance(s, 0, 2)).toBe(1);
    s.players[0].equip.weapon = makeCard(821, 'hufu', 'club', 1);
    expect(yxsMaxSlashes(s.players[0])).toBeGreaterThan(10);

    // 龙鳞刀命中弃目标装备
    s.players[0].equip.weapon = makeCard(822, 'dragonBlade', 'spade', 5);
    expect(yxsAttackRange(s.players[0])).toBe(3);
    s.players[0].hand = [makeCard(823, 'slash')];
    s.players[1].hand = [];
    s.players[1].equip.armor = null;
    s.players[1].equip.defHorse = makeCard(824, 'defHorse', 'spade', 5);
    const afterDragon = playYxsCard(s, 0, 823, 1);
    expect(afterDragon.players[1].equip.defHorse).toBeNull();

    // 画地为牢非红桃跳过出牌
    const p = createYxsMatch('team3v3', 'liubang', 132);
    p.players[0].hand = [];
    p.players[1].judges = [makeCard(825, 'prison', 'spade', 6)];
    p.deck.push(makeCard(826, 'slash', 'club', 9));
    const afterPrison = endYxsPlayPhase(p);
    expect(afterPrison.lastJudge?.reason).toBe('画地为牢判定');
    expect(afterPrison.lastJudge?.success).toBe(true);
    expect(afterPrison.turn).toBe(2);

    // 天雷命中 ♠7 造成 3 点伤害
    const t = createYxsMatch('team3v3', 'liubang', 133);
    t.players[0].hand = [];
    t.players[1].hp = 4;
    t.players[1].maxHp = 4;
    t.players[1].hand = [];
    t.players[1].judges = [makeCard(827, 'thunder', 'spade', 1)];
    t.deck.push(makeCard(828, 'dodge', 'diamond', 2));
    t.deck.push(makeCard(829, 'dodge', 'diamond', 3));
    t.deck.push(makeCard(830, 'slash', 'spade', 7));
    const afterThunder = endYxsPlayPhase(t);
    expect(afterThunder.lastJudge?.reason).toBe('天雷判定');
    expect(afterThunder.lastJudge?.success).toBe(true);
    expect(afterThunder.players[1].hp).toBe(1);
  });

  it('3v3 击破蓝方主帅红方获胜，且支持 localStorage 存档恢复与损坏回退', () => {
    const s = createYxsMatch('team3v3', 'yingzheng', 141);
    const blueLeader = s.players.find((p) => p.role === 'blueLeader')!;
    for (const p of s.players) p.hand = [];
    blueLeader.hp = 1;
    applyYxsDamage(s, blueLeader.id, 1, 0, false);
    expect(s.phase).toBe('over');
    expect(s.winnerText).toContain('红方');

    saveYxsState(s);
    const loaded = loadYxsState();
    expect(loaded?.winnerText).toBe(s.winnerText);

    localStorage.setItem(YXS_STORAGE_KEY, 'not-valid-json');
    expect(loadYxsState()).toBeNull();
  });
});
