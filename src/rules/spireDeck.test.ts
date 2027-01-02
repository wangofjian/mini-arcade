import { describe, expect, it } from 'vitest';
import {
  SPIRE_STORAGE_KEY,
  calcAttackDamage,
  campRestOrUpgrade,
  createSpireRun,
  endSpireTurn,
  loadSpireState,
  pickSpireReward,
  playSpireCard,
  saveSpireState,
  shopBuyCard,
  shopRemoveCard,
} from './spireDeck';

function makeRng(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('杀戮尖塔规则', () => {
  it('双职业初始牌库与遗物生效', () => {
    const iron = createSpireRun('ironclad', makeRng(1));
    expect(iron.maxHp).toBe(75);
    expect(iron.block).toBe(4); // 玄铁护腕
    expect(iron.hand).toHaveLength(5);

    const blade = createSpireRun('blade', makeRng(2));
    expect(blade.maxHp).toBe(65);
    expect(blade.hand).toHaveLength(6); // 翠羽匕鞘额外抽 1
  });

  it('易伤与虚弱伤害倍率计算正确', () => {
    expect(calcAttackDamage(10, 2, 0, 1)).toBe(18);
    expect(calcAttackDamage(8, 0, 1, 0)).toBe(6);
  });

  it('出牌消耗能量、护盾吸收与中毒结算、过关三选一', () => {
    const run = createSpireRun('blade', makeRng(3));
    const venom = run.hand.find((c) => c.defId === 'venomDart') ?? run.hand[0];
    const afterPlay = playSpireCard(run, venom.uid, makeRng(4));
    expect(afterPlay.energy).toBeLessThanOrEqual(run.energy);

    // 击杀小怪进入 reward
    const nearlyDead = structuredClone(afterPlay);
    nearlyDead.enemy!.hp = 1;
    nearlyDead.enemy!.poison = 2;
    const rewarded = endSpireTurn(nearlyDead, makeRng(5));
    expect(rewarded.phase).toBe('reward');
    expect(rewarded.rewardChoices).toHaveLength(3);

    const floor2 = pickSpireReward(rewarded, rewarded.rewardChoices[0], makeRng(6));
    expect(floor2.floor).toBe(2);
    expect(floor2.deck.length).toBe(run.deck.length + 1);
  });

  it('营地升级与商店买牌/删牌', () => {
    const run = createSpireRun('ironclad', makeRng(10));
    run.phase = 'camp';
    run.floor = 3;
    const upgraded = campRestOrUpgrade(run, { type: 'upgrade', cardUid: run.deck[0].uid }, makeRng(11));
    expect(upgraded.deck[0].upgraded).toBe(true);
    expect(upgraded.floor).toBe(4);

    const shopRun = createSpireRun('ironclad', makeRng(12));
    shopRun.phase = 'shop';
    shopRun.floor = 5;
    shopRun.gold = 200;
    shopRun.shopOffers = [{ defId: 'cleave', price: 50, sold: false }];
    const bought = shopBuyCard(shopRun, 0);
    expect(bought.gold).toBe(150);
    expect(bought.deck.length).toBe(shopRun.deck.length + 1);

    const removed = shopRemoveCard(bought, bought.deck[0].uid);
    expect(removed.gold).toBe(110);
    expect(removed.deck.length).toBe(shopRun.deck.length);
  });

  it('存档损坏自动回退', () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
      configurable: true,
    });
    const run = createSpireRun('ironclad', makeRng(20));
    saveSpireState(run);
    expect(loadSpireState()?.classId).toBe('ironclad');
    store.set(SPIRE_STORAGE_KEY, 'bad-json');
    expect(loadSpireState()).toBeNull();
  });
});
