import { describe, expect, it } from 'vitest';
import { createHgLevel, hgBuy, hgLeaveShop } from './hookGold';

describe('黄金矿工商店', () => {
  it('商店可购买怀表并带入下一关', () => {
    let s = createHgLevel(0, 500);
    s = { ...s, phase: 'shop', coins: 500, buffs: { extraTime: 0, strength: 0, lucky: 0, bombs: 0 } };
    s = hgBuy(s, 'clock');
    expect(s.buffs.extraTime).toBe(1);
    expect(s.coins).toBeLessThan(500);
    const next = hgLeaveShop(s);
    expect(next.level).toBe(1);
    expect(next.timeLeft).toBeGreaterThan(50);
  });
});
