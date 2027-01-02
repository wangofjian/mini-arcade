import { describe, expect, it, beforeEach } from 'vitest';
import {
  YXS_HEROES,
  YXS_STORAGE_KEY,
  applyYxsDamage,
  canPlayYxsCard,
  createYxsMatch,
  discardYxsCard,
  endYxsPlayPhase,
  loadYxsState,
  playYxsCard,
  resolveYxsCardPick,
  resolveYxsWuguPick,
  respondYxsPrompt,
  saveYxsState,
  stepAiYxsTurn,
  useYxsActiveSkill,
  yxsAttackRange,
  yxsHandLimit,
  yxsMaxSlashes,
  yxsSeatDistance,
  type YxsCard,
  type YxsState,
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
    let afterHx = useYxsActiveSkill(hx, 0, { cardId: 803, targetId: 1 });
    // 目标有多张牌时，兵仙当釜底抽薪会暂停让玩家亲手选牌
    if (afterHx.pending?.type === 'pickTargetCard') {
      afterHx = resolveYxsCardPick(afterHx, { zone: 'hand', index: 0 });
    }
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

describe('英雄杀选牌交互：五谷丰登 / 釜底抽薪 / 探囊取物 / 兵仙', () => {
  function setup(hero = 'yingzheng') {
    const s = createYxsMatch('five', hero, 2027);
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

  it('玩家打出【五谷丰登】：暂停让玩家从明牌池选牌，选完电脑依次选完', () => {
    const s = setup();
    s.players[0].hand = [makeCard(4001, 'harvest', 'heart', 3)];
    const revealed = [
      makeCard(4101, 'slash'),
      makeCard(4102, 'dodge', 'diamond', 2),
      makeCard(4103, 'medicine', 'heart', 5),
      makeCard(4104, 'exnihilo', 'heart', 7),
      makeCard(4105, 'duel', 'spade', 1),
    ];
    s.deck.push(...[...revealed].reverse());
    const after = playYxsCard(s, 0, 4001);
    expect(after.phase).toBe('respond');
    expect(after.pending?.type).toBe('wugu');
    if (after.pending?.type !== 'wugu') throw new Error('no wugu');
    expect(after.pending.pool.map((c) => c.id)).toEqual(revealed.map((c) => c.id));
    saveYxsState(after);
    expect(loadYxsState()?.pending?.type).toBe('wugu');

    const done = resolveYxsWuguPick(after, 4104);
    expect(done.players[0].hand.some((c) => c.id === 4104)).toBe(true);
    expect(done.pending).toBeNull();
    expect(done.phase).toBe('play');
    expect(done.turn).toBe(0);
    for (let i = 1; i < 5; i++) expect(done.players[i].hand.some((c) => revealed.some((r) => r.id === c.id))).toBe(true);
  });

  it('电脑打出【五谷丰登】：轮到玩家时暂停，玩家选后剩余电脑继续', () => {
    const s = setup();
    s.turn = 3;
    s.players[3].hand = [makeCard(4201, 'harvest', 'heart', 4)];
    const revealed = [
      makeCard(4301, 'slash'),
      makeCard(4302, 'dodge', 'diamond', 2),
      makeCard(4303, 'medicine', 'heart', 5),
      makeCard(4304, 'exnihilo', 'heart', 7),
      makeCard(4305, 'duel', 'spade', 1),
    ];
    s.deck.push(...[...revealed].reverse());
    const after = playYxsCard(s, 3, 4201);
    expect(after.pending?.type).toBe('wugu');
    if (after.pending?.type !== 'wugu') throw new Error('no wugu');
    expect(after.pending.pool).toHaveLength(3);
    expect(after.pending.remainingOrder).toEqual([1, 2]);
    const chosen = after.pending.pool[2].id;
    const done = resolveYxsWuguPick(after, chosen);
    expect(done.players[0].hand.some((c) => c.id === chosen)).toBe(true);
    expect(done.pending).toBeNull();
    expect(done.phase).toBe('play');
    expect(done.turn).toBe(3);
  });

  it('【釜底抽薪】目标只有多张手牌时暂停，可按索引弃置指定手牌', () => {
    const s = setup();
    s.players[0].hand = [makeCard(4401, 'fudi')];
    s.players[2].hand = [makeCard(4411, 'slash'), makeCard(4412, 'dodge'), makeCard(4413, 'medicine')];
    const after = playYxsCard(s, 0, 4401, 2);
    expect(after.phase).toBe('respond');
    expect(after.pending?.type).toBe('pickTargetCard');
    const picked = resolveYxsCardPick(after, { zone: 'hand', index: 2 });
    expect(picked.players[2].hand.map((c) => c.id)).toEqual([4411, 4412]);
    expect(picked.discard.some((c) => c.id === 4413)).toBe(true);
    expect(picked.phase).toBe('play');
  });

  it('【探囊取物】可指定装备槽或判定牌', () => {
    const s = setup();
    s.players[0].hand = [makeCard(4501, 'tannang', 'diamond', 3)];
    s.players[1].hand = [makeCard(4511, 'slash'), makeCard(4512, 'dodge')];
    s.players[1].equip.armor = makeCard(4513, 'jadeRuyi', 'spade', 2);
    s.players[1].judges = [makeCard(4514, 'prison', 'spade', 6)];
    const after = playYxsCard(s, 0, 4501, 1);
    expect(after.pending?.type).toBe('pickTargetCard');
    const p1 = resolveYxsCardPick(after, { zone: 'equip', slot: 'armor' });
    expect(p1.players[1].equip.armor).toBeNull();
    expect(p1.players[0].hand.some((c) => c.id === 4513)).toBe(true);

    p1.players[0].hand.push(makeCard(4502, 'tannang', 'diamond', 4));
    const again = playYxsCard(p1, 0, 4502, 1);
    const p2 = resolveYxsCardPick(again, { zone: 'judge', cardId: 4514 });
    expect(p2.players[1].judges).toHaveLength(0);
    expect(p2.players[0].hand.some((c) => c.id === 4514)).toBe(true);
  });

  it('韩信【兵仙】当釜底抽薪时同样弹出选牌', () => {
    const s = setup('hanxin');
    s.players[0].hand = [makeCard(4601, 'slash', 'club', 4)];
    s.players[1].hand = [makeCard(4611, 'slash')];
    s.players[1].equip.weapon = makeCard(4612, 'hufu', 'diamond', 1);
    const after = useYxsActiveSkill(s, 0, { cardId: 4601, targetId: 1 });
    expect(after.pending?.type).toBe('pickTargetCard');
    const picked = resolveYxsCardPick(after, { zone: 'equip', slot: 'weapon' });
    expect(picked.players[1].equip.weapon).toBeNull();
    expect(picked.players[1].hand).toHaveLength(1);
    expect(picked.players[0].skillUsed).toBe(true);
  });
  it('【三板斧】选择弃对方牌且目标有多张牌时必须处于 phase=respond 且可选牌结算', () => {
    const s = setup('chengyaojin');
    s.players[0].hand = [makeCard(4701, 'slash', 'spade', 7)];
    s.players[1].hand = [makeCard(4711, 'slash'), makeCard(4712, 'medicine')];
    const afterSlash = playYxsCard(s, 0, 4701, 1);
    expect(afterSlash.phase).toBe('respond');
    expect(afterSlash.pending?.type).toBe('sanbanfu');

    const afterDropChoice = respondYxsPrompt(afterSlash, 'dropCard');
    expect(afterDropChoice.phase).toBe('respond');
    expect(afterDropChoice.pending?.type).toBe('pickTargetCard');

    const picked = resolveYxsCardPick(afterDropChoice, { zone: 'hand', index: 0 });
    expect(picked.phase).toBe('play');
    expect(picked.pending).toBeNull();
    expect(picked.players[1].hand).toHaveLength(1);
  });

  it('【烽火狼烟】/【万箭齐发】承受伤害、决斗及 loadYxsState 旧存档自愈不卡死', () => {
    const s = setup();
    s.turn = 1;
    s.phase = 'play';
    s.pending = null;
    s.players[0].hand = [makeCard(4801, 'medicine')];
    s.players[1].hand = [makeCard(4802, 'beacon', 'spade', 7)];
    const afterBeacon = playYxsCard(s, 1, 4802);
    expect(afterBeacon.pending?.type).toBe('aoeSlash');
    const afterSkip = respondYxsPrompt(afterBeacon, 'skip');
    expect(afterSkip.pending).toBeNull();
    expect(afterSkip.phase).toBe('play');

    // 旧存档自愈
    const broken = createYxsMatch('five', 'yingzheng', 505);
    broken.turn = 2;
    broken.phase = 'respond';
    broken.pending = null;
    saveYxsState(broken);
    const healed = loadYxsState();
    expect(healed?.phase).toBe('play');
    expect(healed?.pending).toBeNull();
  });

  it('多局随机自动对局压力测试（5人身份/3v3）：全程满足状态机不变量且不卡死', () => {
    const assertInvariant = (st: YxsState) => {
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

    const modes = ['five', 'team3v3'] as const;
    for (let i = 0; i < 20; i++) {
      const mode = modes[i % modes.length];
      const hero = YXS_HEROES[i % YXS_HEROES.length].id;
      let st = createYxsMatch(mode, hero, 2000 + i * 19);
      assertInvariant(st);

      for (let step = 0; step < 150 && st.phase !== 'over'; step++) {
        if (st.phase === 'respond' && st.pending) {
          const p = st.pending;
          if (p.type === 'wugu') {
            st = resolveYxsWuguPick(st, p.pool[0].id);
          } else if (p.type === 'pickTargetCard') {
            const target = st.players[p.targetId];
            if (p.action === 'dragonBlade') {
              const slot = (['armor', 'weapon', 'defHorse', 'atkHorse'] as const).find((k) => target.equip[k]);
              if (slot) st = resolveYxsCardPick(st, { zone: 'equip', slot });
            } else if (target.hand.length > 0) {
              st = resolveYxsCardPick(st, { zone: 'hand', index: 0 });
            } else {
              const slot = (['armor', 'weapon', 'defHorse', 'atkHorse'] as const).find((k) => target.equip[k]);
              if (slot) st = resolveYxsCardPick(st, { zone: 'equip', slot });
              else if (target.judges.length > 0) st = resolveYxsCardPick(st, { zone: 'judge', cardId: target.judges[0].id });
            }
          } else if (p.type === 'sanbanfu') {
            st = respondYxsPrompt(st, step % 2 === 0 ? 'dropCard' : 'extraDmg');
          } else {
            st = respondYxsPrompt(st, step % 2 === 0 ? 'skip' : 'play');
          }
        } else if (st.phase === 'discard') {
          const human = st.players[st.turn];
          st = discardYxsCard(st, human.hand[0].id);
        } else if (st.phase === 'play') {
          const cur = st.players[st.turn];
          if (cur.isHuman) {
            const playable = cur.hand.find((c) => canPlayYxsCard(st, cur.id, c));
            if (playable && step % 3 !== 0) {
              const tgt = st.players.find((t) => t.alive && t.id !== cur.id && canPlayYxsCard(st, cur.id, playable, t.id));
              st = playYxsCard(st, cur.id, playable.id, tgt?.id);
            } else {
              st = endYxsPlayPhase(st);
            }
          } else {
            st = stepAiYxsTurn(st);
          }
        }
        assertInvariant(st);
      }
    }
  });
});

