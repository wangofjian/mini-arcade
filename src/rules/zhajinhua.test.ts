import { describe, expect, it } from 'vitest';
import {
  allInShowdown,
  callBet,
  compareWithTarget,
  compareZjhHands,
  evaluateZjhHand,
  foldPlayer,
  lookAtCards,
  raiseBet,
  startZjhHand,
  type ZjhCard,
} from './zhajinhua';

const c = (suit: ZjhCard['suit'], rank: ZjhCard['rank']): ZjhCard => ({ suit, rank });

describe('炸金花牌型与比较', () => {
  it('牌型顺序：豹子 > 顺金 > 金花 > 顺子 > 对子 > 单张', () => {
    const leopard = [c('S', 7), c('H', 7), c('D', 7)];
    const straightFlush = [c('S', 14), c('S', 13), c('S', 12)];
    const flush = [c('H', 14), c('H', 11), c('H', 4)];
    const straight = [c('S', 10), c('H', 9), c('D', 8)];
    const pair = [c('S', 14), c('H', 14), c('C', 2)];
    const high = [c('S', 14), c('H', 12), c('D', 9)];

    expect(evaluateZjhHand(leopard).category).toBe('leopard');
    expect(evaluateZjhHand(straightFlush).category).toBe('straight-flush');
    expect(evaluateZjhHand(flush).category).toBe('flush');
    expect(evaluateZjhHand(straight).category).toBe('straight');
    expect(evaluateZjhHand(pair).category).toBe('pair');
    expect(evaluateZjhHand(high).category).toBe('high');

    expect(compareZjhHands(leopard, straightFlush)).toBeGreaterThan(0);
    expect(compareZjhHands(straightFlush, flush)).toBeGreaterThan(0);
    expect(compareZjhHands(flush, straight)).toBeGreaterThan(0);
    expect(compareZjhHands(straight, pair)).toBeGreaterThan(0);
    expect(compareZjhHands(pair, high)).toBeGreaterThan(0);
  });

  it('顺子 A-K-Q 最大，A-2-3 最小顺子；特殊不同花 2-3-5 克制豹子', () => {
    const akq = [c('S', 14), c('H', 13), c('D', 12)];
    const a23 = [c('S', 14), c('H', 2), c('D', 3)];
    const s432 = [c('S', 4), c('H', 3), c('D', 2)];
    expect(compareZjhHands(akq, s432)).toBeGreaterThan(0);
    expect(compareZjhHands(s432, a23)).toBeGreaterThan(0);

    const special235 = [c('S', 2), c('H', 3), c('D', 5)];
    const aaa = [c('S', 14), c('H', 14), c('D', 14)];
    const pair2 = [c('S', 2), c('H', 2), c('C', 9)];
    expect(evaluateZjhHand(special235).isSpecial235).toBe(true);
    expect(compareZjhHands(special235, aaa)).toBeGreaterThan(0);
    expect(compareZjhHands(special235, pair2)).toBeLessThan(0);
  });

  it('闷牌 1 倍、看牌 2 倍、加注、比牌、弃牌与孤注一掷流程正常', () => {
    let s = startZjhHand([2000, 2000, 2000, 2000], 3, 1, () => 0.25);
    expect(s.turn).toBe(0);
    expect(s.pot).toBe(80);

    // 闷牌跟注 20
    s = callBet(s, 0);
    expect(s.players[0].contributed).toBe(40);
    expect(s.pot).toBe(100);

    // 玩家 1 看牌并加注至 40（看牌出 80）
    s = lookAtCards(s, 1);
    expect(s.players[1].seen).toBe(true);
    s = raiseBet(s, 1, 40);
    expect(s.unitBet).toBe(40);
    expect(s.players[1].contributed).toBe(100);

    // 玩家 2 弃牌
    s = foldPlayer(s, 2);
    expect(s.players[2].folded).toBe(true);

    // 玩家 3 与玩家 1 比牌，必有一人 out
    s = compareWithTarget(s, 3, 1);
    expect(s.players[3].out || s.players[1].out).toBe(true);

    // 剩余玩家发动孤注一掷立即结算
    if (s.phase === 'playing') {
      s = allInShowdown(s, s.turn);
    }
    expect(s.phase).toBe('settled');
    expect(s.winnerIds.length).toBeGreaterThan(0);
  });
});
