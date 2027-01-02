import { describe, expect, it } from 'vitest';
import {
  JP_CHARMS,
  JP_STAGES,
  JP_STORAGE_KEY,
  buyJpShopItem,
  classifyPokerHand,
  createJpRun,
  discardJpCards,
  evaluateJpPlay,
  loadJpState,
  nextJpStage,
  playJpCards,
  saveJpState,
  sellJpCharm,
} from './jokerPoker';

function makeRng(seed = 19) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('小丑牌规则', () => {
  it('标准扑克牌型判定准确', () => {
    expect(JP_STAGES).toHaveLength(8);
    expect(JP_CHARMS.length).toBeGreaterThanOrEqual(12);
    expect(
      classifyPokerHand([
        { id: 1, suit: 'H', rank: 10 },
        { id: 2, suit: 'H', rank: 11 },
        { id: 3, suit: 'H', rank: 12 },
        { id: 4, suit: 'H', rank: 13 },
        { id: 5, suit: 'H', rank: 14 },
      ]),
    ).toBe('straight_flush');
    expect(
      classifyPokerHand([
        { id: 1, suit: 'S', rank: 9 },
        { id: 2, suit: 'H', rank: 9 },
        { id: 3, suit: 'C', rank: 9 },
        { id: 4, suit: 'D', rank: 4 },
        { id: 5, suit: 'S', rank: 4 },
      ]),
    ).toBe('full_house');
  });

  it('奇牌倍率叠乘与弃牌补牌正常', () => {
    const run = createJpRun(makeRng(1));
    expect(run.hand).toHaveLength(8);
    run.charms = ['copper-abacus', 'prism-lens'];
    const sample = [
      { id: 101, suit: 'H' as const, rank: 14 },
      { id: 102, suit: 'D' as const, rank: 14 },
    ];
    const br = evaluateJpPlay(run, sample);
    expect(br.handType).toBe('pair');
    expect(br.chips).toBe(20 + 11 + 11 + 40);
    expect(br.mult).toBe(3);
    expect(br.total).toBe(br.chips * br.mult);

    const afterDiscard = discardJpCards(run, [run.hand[0].id, run.hand[1].id]);
    expect(afterDiscard.discardsLeft).toBe(2);
    expect(afterDiscard.hand).toHaveLength(8);
  });

  it('通关进商店购买奇牌/秘卷、出售奇牌并进入下一关', () => {
    const run = createJpRun(makeRng(2));
    run.score = 270;
    const cleared = playJpCards(run, [run.hand[0].id], makeRng(3));
    expect(cleared.phase).toBe('shop');
    expect(cleared.shopItems.length).toBeGreaterThanOrEqual(4);

    const rich = { ...cleared, gold: 30 };
    const bought = buyJpShopItem(rich, 0);
    expect(bought.charms).toHaveLength(1);
    const sold = sellJpCharm(bought, 0);
    expect(sold.charms).toHaveLength(0);

    const stage2 = nextJpStage(sold, makeRng(4));
    expect(stage2.stage).toBe(2);
    expect(stage2.phase).toBe('play');
  });

  it('存档读写与损坏回退', () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
      configurable: true,
    });
    const run = createJpRun(makeRng(5));
    saveJpState(run);
    expect(loadJpState()?.stage).toBe(1);
    store.set(JP_STORAGE_KEY, 'broken');
    expect(loadJpState()).toBeNull();
  });
});
