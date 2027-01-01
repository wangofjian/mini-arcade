export type Suit = 'S' | 'H' | 'D' | 'C';
export type Rank = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export interface BaccaratCard {
  suit: Suit;
  rank: Rank;
}

export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];
export const SUIT_SYMBOL: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const RANK_LABEL: Record<Rank, string> = {
  1: 'A', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
  11: 'J', 12: 'Q', 13: 'K',
};

export function cardBaccaratValue(card: BaccaratCard): number {
  if (card.rank >= 10) return 0;
  return card.rank;
}

export function handBaccaratPoints(cards: readonly BaccaratCard[]): number {
  let sum = 0;
  for (const c of cards) sum += cardBaccaratValue(c);
  return sum % 10;
}

/** 创建 6 副牌牌靴（312 张） */
export function createShoe(decks = 6, rng: () => number = Math.random): BaccaratCard[] {
  const shoe: BaccaratCard[] = [];
  for (let d = 0; d < decks; d++) {
    for (const suit of SUITS) {
      for (let r = 1; r <= 13; r++) {
        shoe.push({ suit, rank: r as Rank });
      }
    }
  }
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}

/** 标准百家乐庄家是否补第三张牌的完整判定表 */
export function shouldBankerDraw(bankerPoints: number, playerThirdCardValue: number | null): boolean {
  // 闲家未补牌时，庄家 0-5 补牌，6-7 停牌
  if (playerThirdCardValue === null) {
    return bankerPoints <= 5;
  }
  switch (bankerPoints) {
    case 0:
    case 1:
    case 2:
      return true;
    case 3:
      return playerThirdCardValue !== 8;
    case 4:
      return playerThirdCardValue >= 2 && playerThirdCardValue <= 7;
    case 5:
      return playerThirdCardValue >= 4 && playerThirdCardValue <= 7;
    case 6:
      return playerThirdCardValue === 6 || playerThirdCardValue === 7;
    default:
      return false; // 7 点及以上停牌
  }
}

export type BaccaratWinner = 'banker' | 'player' | 'tie';

export interface BaccaratHandResult {
  playerCards: BaccaratCard[];
  bankerCards: BaccaratCard[];
  playerPoints: number;
  bankerPoints: number;
  natural: boolean;
  winner: BaccaratWinner;
  playerPair: boolean;
  bankerPair: boolean;
  remainingShoe: BaccaratCard[];
}

/** 按标准规则从牌靴发牌并完成第三张牌补牌判定 */
export function dealBaccaratHand(shoe: readonly BaccaratCard[]): BaccaratHandResult {
  const rest = shoe.slice();
  const draw = (): BaccaratCard => {
    const c = rest.shift();
    if (!c) throw new Error('牌靴已空');
    return c;
  };

  // 发牌顺序：闲1、庄1、闲2、庄2
  const p1 = draw();
  const b1 = draw();
  const p2 = draw();
  const b2 = draw();
  const playerCards = [p1, p2];
  const bankerCards = [b1, b2];

  const playerPair = p1.rank === p2.rank;
  const bankerPair = b1.rank === b2.rank;

  let pPts = handBaccaratPoints(playerCards);
  let bPts = handBaccaratPoints(bankerCards);
  const natural = pPts >= 8 || bPts >= 8;

  if (!natural) {
    let playerThirdVal: number | null = null;
    if (pPts <= 5) {
      const p3 = draw();
      playerCards.push(p3);
      playerThirdVal = cardBaccaratValue(p3);
      pPts = handBaccaratPoints(playerCards);
    }
    if (shouldBankerDraw(bPts, playerThirdVal)) {
      const b3 = draw();
      bankerCards.push(b3);
      bPts = handBaccaratPoints(bankerCards);
    }
  }

  const winner: BaccaratWinner =
    pPts > bPts ? 'player' : bPts > pPts ? 'banker' : 'tie';

  return {
    playerCards,
    bankerCards,
    playerPoints: pPts,
    bankerPoints: bPts,
    natural,
    winner,
    playerPair,
    bankerPair,
    remainingShoe: rest,
  };
}

export interface BaccaratBets {
  banker: number;     // 押庄 1:0.95（和局退本金）
  player: number;     // 押闲 1:1（和局退本金）
  tie: number;        // 押和 1:8
  bankerPair: number; // 庄对 1:11
  playerPair: number; // 闲对 1:11
}

export interface BaccaratSettleResult {
  totalStaked: number;
  totalReturn: number;
  netProfit: number;
}

export function settleBaccaratBets(bets: BaccaratBets, hand: BaccaratHandResult): BaccaratSettleResult {
  const totalStaked = bets.banker + bets.player + bets.tie + bets.bankerPair + bets.playerPair;
  let totalReturn = 0;

  if (hand.winner === 'banker') {
    totalReturn += Math.round(bets.banker * 1.95);
  } else if (hand.winner === 'player') {
    totalReturn += bets.player * 2;
  } else {
    // 和局：押和 1:8，押庄/押闲退还本金
    totalReturn += bets.tie * 9 + bets.banker + bets.player;
  }

  if (hand.bankerPair) totalReturn += bets.bankerPair * 12;
  if (hand.playerPair) totalReturn += bets.playerPair * 12;

  return {
    totalStaked,
    totalReturn,
    netProfit: totalReturn - totalStaked,
  };
}

export const BACCARAT_STORAGE_KEY = 'baccarat-match';
export const BACCARAT_START_CHIPS = 2000;
export const BACCARAT_CHIPS = [20, 50, 100, 200, 500];
