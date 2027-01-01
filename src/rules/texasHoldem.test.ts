import { describe, expect, it } from 'vitest';
import {
  applyHoldemAction,
  compareHandEvals,
  evaluateBestHand,
  evaluateFiveCards,
  startHoldemHand,
  type PokerCard,
} from './texasHoldem';

const c = (suit: PokerCard['suit'], rank: PokerCard['rank']): PokerCard => ({ suit, rank });

describe('德州扑克 7 选 5 评估与下注流程', () => {
  it('牌型顺序与 kicker 比较准确，支持 A-2-3-4-5 顺子', () => {
    const royal = evaluateFiveCards([c('S', 14), c('S', 13), c('S', 12), c('S', 11), c('S', 10)]);
    const sf = evaluateFiveCards([c('H', 9), c('H', 8), c('H', 7), c('H', 6), c('H', 5)]);
    const quads = evaluateFiveCards([c('S', 10), c('H', 10), c('D', 10), c('C', 10), c('S', 2)]);
    const fullHouse = evaluateFiveCards([c('S', 8), c('H', 8), c('D', 8), c('C', 3), c('S', 3)]);
    const flush = evaluateFiveCards([c('D', 14), c('D', 10), c('D', 7), c('D', 5), c('D', 2)]);
    const wheel = evaluateFiveCards([c('S', 14), c('H', 2), c('D', 3), c('C', 4), c('S', 5)]);
    const trips = evaluateFiveCards([c('S', 6), c('H', 6), c('D', 6), c('C', 13), c('S', 9)]);
    const twoPair = evaluateFiveCards([c('S', 11), c('H', 11), c('D', 4), c('C', 4), c('S', 14)]);
    const pairA = evaluateFiveCards([c('S', 14), c('H', 14), c('D', 13), c('C', 9), c('S', 2)]);
    const pairALowKicker = evaluateFiveCards([c('S', 14), c('H', 14), c('D', 12), c('C', 9), c('S', 2)]);
    const high = evaluateFiveCards([c('S', 14), c('H', 12), c('D', 9), c('C', 6), c('S', 3)]);

    expect(royal.label).toBe('皇家同花顺');
    expect(wheel.label).toBe('顺子');
    expect(wheel.tiebreakers).toEqual([5]);

    const ordered = [royal, sf, quads, fullHouse, flush, wheel, trips, twoPair, pairA, pairALowKicker, high];
    for (let i = 0; i < ordered.length - 1; i++) {
      expect(compareHandEvals(ordered[i], ordered[i + 1])).toBeGreaterThan(0);
    }
  });

  it('7 张牌正确挑出最佳 5 张牌型', () => {
    const seven = [
      c('S', 14), c('S', 13), // hole
      c('S', 12), c('S', 11), c('S', 10), c('H', 2), c('D', 2), // board
    ];
    const best = evaluateBestHand(seven);
    expect(best.label).toBe('皇家同花顺');
  });

  it('完整四轮下注能够顺利推进到河牌并摊牌结算，且筹码守恒', () => {
    let s = startHoldemHand([2000, 2000, 2000, 2000], 0, 1, () => 0.42);
    const totalInitial = s.players.reduce((acc, p) => acc + p.chips, 0) + s.pot;
    expect(totalInitial).toBe(8000);

    // 全部跟注 / 过牌走完四轮
    let guard = 0;
    while (s.street !== 'showdown' && guard < 40) {
      const p = s.players[s.turn];
      const toCall = s.currentBet - p.bet;
      s = applyHoldemAction(s, p.id, toCall > 0 ? 'call' : 'check');
      guard++;
    }
    expect(s.street).toBe('showdown');
    expect(s.community).toHaveLength(5);
    expect(s.winnerIds.length).toBeGreaterThan(0);
    const totalFinal = s.players.reduce((acc, p) => acc + p.chips, 0);
    expect(totalFinal).toBe(8000);
  });
});
