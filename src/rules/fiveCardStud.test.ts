import { describe, expect, it } from 'vitest';
import {
  applyStudAction,
  findHighUpPlayer,
  scoreUpCards,
  startStudHand,
} from './fiveCardStud';

describe('五张梭哈规则与流程', () => {
  it('明牌最大者先说话（对子高于高牌）', () => {
    const pairScore = scoreUpCards([
      { suit: 'S', rank: 5 },
      { suit: 'H', rank: 5 },
    ]);
    const highScore = scoreUpCards([
      { suit: 'S', rank: 14 },
      { suit: 'H', rank: 13 },
    ]);
    expect(pairScore[0]).toBeGreaterThan(highScore[0]);
  });

  it('完整发至 5 张牌并亮底牌结算，筹码守恒', () => {
    let s = startStudHand([2000, 2000, 2000], 1, () => 0.31);
    const totalStart = s.players.reduce((acc, p) => acc + p.chips, 0) + s.pot;
    expect(totalStart).toBe(6000);
    expect(s.street).toBe(2);
    expect(s.turn).toBe(findHighUpPlayer(s.players));

    let guard = 0;
    while (s.phase === 'playing' && guard < 30) {
      const p = s.players[s.turn];
      s = applyStudAction(s, p.id, s.currentBet > p.bet ? 'call' : 'check');
      guard++;
    }
    expect(s.phase).toBe('showdown');
    expect(s.street).toBe(5);
    expect(s.winnerIds.length).toBeGreaterThan(0);
    expect(s.players.reduce((acc, p) => acc + p.chips, 0)).toBe(6000);
  });
});
