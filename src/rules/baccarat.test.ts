import { describe, expect, it } from 'vitest';
import {
  createShoe,
  dealBaccaratHand,
  settleBaccaratBets,
  shouldBankerDraw,
  type BaccaratCard,
} from './baccarat';

const c = (rank: BaccaratCard['rank'], suit: BaccaratCard['suit'] = 'S'): BaccaratCard => ({ suit, rank });

describe('百家乐补牌规则与结算', () => {
  it('6 副牌牌靴共 312 张', () => {
    expect(createShoe(6, () => 0.5)).toHaveLength(312);
  });

  it('天牌 8/9 立即停牌不补牌', () => {
    // 闲1=4, 庄1=5, 闲2=5 (9点天牌), 庄2=1 (6点)
    const shoe = [c(4), c(5), c(5), c(1), c(7), c(8)];
    const res = dealBaccaratHand(shoe);
    expect(res.natural).toBe(true);
    expect(res.playerCards).toHaveLength(2);
    expect(res.bankerCards).toHaveLength(2);
    expect(res.winner).toBe('player');
  });

  it('标准庄家补牌表全分支准确', () => {
    // 闲未补牌：庄 0-5 补，6-7 停
    expect(shouldBankerDraw(5, null)).toBe(true);
    expect(shouldBankerDraw(6, null)).toBe(false);

    // 庄 3 点：闲第三张非 8 补，是 8 停
    expect(shouldBankerDraw(3, 7)).toBe(true);
    expect(shouldBankerDraw(3, 8)).toBe(false);

    // 庄 4 点：闲第三张 2-7 补
    expect(shouldBankerDraw(4, 1)).toBe(false);
    expect(shouldBankerDraw(4, 2)).toBe(true);
    expect(shouldBankerDraw(4, 7)).toBe(true);
    expect(shouldBankerDraw(4, 8)).toBe(false);

    // 庄 5 点：闲第三张 4-7 补
    expect(shouldBankerDraw(5, 3)).toBe(false);
    expect(shouldBankerDraw(5, 4)).toBe(true);
    expect(shouldBankerDraw(5, 7)).toBe(true);
    expect(shouldBankerDraw(5, 8)).toBe(false);

    // 庄 6 点：闲第三张 6-7 补
    expect(shouldBankerDraw(6, 5)).toBe(false);
    expect(shouldBankerDraw(6, 6)).toBe(true);
    expect(shouldBankerDraw(6, 7)).toBe(true);
    expect(shouldBankerDraw(6, 8)).toBe(false);

    // 庄 7 点：始终停牌
    expect(shouldBankerDraw(7, 6)).toBe(false);
  });

  it('押庄 1:0.95、押闲 1:1、押和 1:8（和局庄闲退本金）、对子 1:11', () => {
    // 庄对 5+5=0, 闲 10+10=0 => 0 vs 0 和局且庄对+闲对
    const shoe = [c(10, 'S'), c(5, 'H'), c(10, 'D'), c(5, 'C'), c(10), c(10)];
    const hand = dealBaccaratHand(shoe);
    expect(hand.winner).toBe('tie');
    expect(hand.bankerPair).toBe(true);
    expect(hand.playerPair).toBe(true);

    const settle = settleBaccaratBets(
      { banker: 100, player: 100, tie: 50, bankerPair: 20, playerPair: 20 },
      hand,
    );
    // 庄100退 + 闲100退 + 和50*9(450) + 庄对20*12(240) + 闲对20*12(240) = 1130
    expect(settle.totalReturn).toBe(1130);
    expect(settle.netProfit).toBe(1130 - 290);
  });
});
