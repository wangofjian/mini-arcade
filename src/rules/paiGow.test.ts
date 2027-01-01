import { describe, expect, it } from 'vitest';
import {
  allPaiGowSplits,
  comparePaiGowPair,
  createPaiGowDeck,
  evaluatePaiGowPair,
  recommendPaiGowSplit,
  settlePaiGow,
  type DominoTile,
} from './paiGow';

describe('骨牌牌九规则与牌型', () => {
  const deck = createPaiGowDeck();
  const byId = (id: string): DominoTile => {
    const t = deck.find((d) => d.id === id);
    if (!t) throw new Error('missing ' + id);
    return t;
  };

  it('32 张传统骨牌：22 张文牌 + 10 张武牌', () => {
    expect(deck).toHaveLength(32);
    expect(deck.filter((d) => d.suit === 'civil')).toHaveLength(22);
    expect(deck.filter((d) => d.suit === 'military')).toHaveLength(10);
  });

  it('特殊牌型顺序：至尊宝 > 双天 > 双地 > 杂九 > 天王 > 地王 > 天杠 > 地杠 > 天高九 > 地高九 > 9点', () => {
    const supreme = evaluatePaiGowPair(byId('ding3'), byId('er4'));
    const shuangTian = evaluatePaiGowPair(byId('tian-1'), byId('tian-2'));
    const shuangDi = evaluatePaiGowPair(byId('di-1'), byId('di-2'));
    const za9 = evaluatePaiGowPair(byId('za9-a'), byId('za9-b'));
    const tianWang = evaluatePaiGowPair(byId('tian-1'), byId('za9-a'));
    const diWang = evaluatePaiGowPair(byId('di-1'), byId('za9-b'));
    const tianGang = evaluatePaiGowPair(byId('tian-1'), byId('ren-1'));
    const diGang = evaluatePaiGowPair(byId('di-1'), byId('za8-a'));
    const tianGao9 = evaluatePaiGowPair(byId('tian-1'), byId('za7-a'));
    const diGao9 = evaluatePaiGowPair(byId('di-1'), byId('gaojiao-1'));
    const ninePts = evaluatePaiGowPair(byId('e-1'), byId('za5-a')); // 4 + 5 = 9

    expect(supreme.label).toBe('至尊宝');
    expect(shuangTian.label).toBe('双天');
    expect(tianWang.label).toBe('天王');
    expect(diGang.label).toBe('地杠');
    expect(tianGao9.label).toBe('天高九');
    expect(ninePts.label).toBe('9 点');

    const tiers = [supreme, shuangTian, shuangDi, za9, tianWang, diWang, tianGang, diGang, tianGao9, diGao9, ninePts].map((x) => x.tier);
    for (let i = 0; i < tiers.length - 1; i++) {
      expect(tiers[i]).toBeGreaterThan(tiers[i + 1]);
    }
  });

  it('同点比最大单牌大小，0 点蔽十归庄', () => {
    // 5+3=8 (天牌不在，用人牌4-4=8 + 梅花5-5=10 => 8点 vs 杂八2-6=8 + 梅花5-5=10 => 8点)
    const cmp = comparePaiGowPair([byId('ren-1'), byId('mei-1')], [byId('za8-a'), byId('mei-2')]);
    expect(cmp).toBeGreaterThan(0); // 人牌单牌 > 杂八

    // 0 点蔽十 vs 0 点蔽十 => 0 (归庄)
    const zeroCmp = comparePaiGowPair([byId('mei-1'), byId('mei-2')], [byId('mei-1'), byId('mei-2')]);
    expect(zeroCmp).toBe(0);
    const zeroNormal = comparePaiGowPair([byId('bandeng-1'), byId('linglin-1')], [byId('e-1'), byId('er4')]); // 4+6=10(0) vs 4+6=10(0)
    expect(zeroNormal).toBe(0);
  });

  it('4 张牌产生 3 种配牌方案，全胜赢、全负输、一胜一负和局', () => {
    const four = [byId('tian-1'), byId('tian-2'), byId('di-1'), byId('di-2')];
    expect(allPaiGowSplits(four)).toHaveLength(3);
    const rec = recommendPaiGowSplit(four);
    expect(rec.backEval.tier).toBeGreaterThanOrEqual(rec.frontEval.tier);

    const pWin = settlePaiGow(
      allPaiGowSplits([byId('tian-1'), byId('tian-2'), byId('ren-1'), byId('ren-2')])[0],
      allPaiGowSplits([byId('bandeng-1'), byId('za5-a'), byId('ding3'), byId('za7-a')])[0],
      100,
    );
    expect(pWin.outcome).toBe('win');
    expect(pWin.delta).toBe(100);

    // 构造一胜一负：头道闲胜、尾道庄胜
    const pSplit = {
      front: [byId('di-1'), byId('di-2')] as [DominoTile, DominoTile],
      back: [byId('ren-1'), byId('ren-2')] as [DominoTile, DominoTile],
      frontEval: evaluatePaiGowPair(byId('di-1'), byId('di-2')),
      backEval: evaluatePaiGowPair(byId('ren-1'), byId('ren-2')),
    };
    const bSplit = {
      front: [byId('bandeng-1'), byId('za5-a')] as [DominoTile, DominoTile],
      back: [byId('tian-1'), byId('tian-2')] as [DominoTile, DominoTile],
      frontEval: evaluatePaiGowPair(byId('bandeng-1'), byId('za5-a')),
      backEval: evaluatePaiGowPair(byId('tian-1'), byId('tian-2')),
    };
    const push = settlePaiGow(pSplit, bSplit, 100);
    expect(push.outcome).toBe('push');
    expect(push.delta).toBe(0);
  });
});
