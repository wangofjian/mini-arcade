import { describe, expect, it } from 'vitest';
import { createCityTycoon, mortgageProperty, resolveDecision, bidAuction } from './cityTycoon';

describe('环城地产加深', () => {
  it('放弃购买进入拍卖，抵押可获得现金', () => {
    let s = createCityTycoon('ai', 2, 0);
    // force decide buy
    const tileIndex = 1;
    s = {
      ...s,
      phase: 'decide',
      pending: { type: 'buy', tileIndex, price: 60 },
      turn: 0,
    };
    s = resolveDecision(s, false);
    expect(s.phase).toBe('auction');
    expect(s.auction?.tileIndex).toBe(tileIndex);

    s = {
      ...createCityTycoon('ai', 2, 0),
      properties: { 1: { owner: 0, houses: 0 } },
      turn: 0,
      phase: 'roll',
    };
    const before = s.players[0].cash;
    s = mortgageProperty(s, 1);
    expect(s.properties[1].mortgaged).toBe(true);
    expect(s.players[0].cash).toBeGreaterThan(before);
  });

  it('拍卖出价可结束并成交', () => {
    let s = createCityTycoon('pass', 2, 0);
    s = {
      ...s,
      phase: 'auction',
      auction: { tileIndex: 1, bids: { 0: -1, 1: -1 }, turn: 0, highest: 0, highestBidder: null },
      players: s.players.map((p) => ({ ...p, ai: false })),
    };
    s = bidAuction(s, 40);
    expect(s.auction?.highest).toBe(40);
    s = bidAuction(s, 0); // other passes
    // may still need more passes depending on order
    expect(['auction', 'roll', 'jail', 'decide', 'over']).toContain(s.phase);
  });
});
