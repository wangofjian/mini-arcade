import { describe, expect, it } from 'vitest';
import { bankTradeRate, buyDevCard, createHexSettlers, HS_COSTS, hasResources } from './hexSettlers';

describe('六角拓荒加深', () => {
  it('默认银行汇率为 4，可购买发展卡', () => {
    let s = createHexSettlers('ai', 3, 42);
    expect(bankTradeRate(s, 0, 'wood')).toBe(4);
    // jump to action with resources
    s = {
      ...s,
      phase: 'action',
      turn: 0,
      players: s.players.map((p, i) =>
        i === 0
          ? { ...p, resources: { wood: 0, brick: 0, wool: 2, wheat: 2, ore: 2 } }
          : p,
      ),
    };
    expect(hasResources(s.players[0].resources, HS_COSTS.devcard)).toBe(true);
    const before = s.devDeck.length;
    s = buyDevCard(s);
    expect(s.devDeck.length).toBe(before - 1);
  });
});
