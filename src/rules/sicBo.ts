export type SicBoBetKind =
  | 'big'        // 大 11-17（豹子通吃） 1:1
  | 'small'      // 小 4-10（豹子通吃） 1:1
  | 'odd'        // 单（豹子通吃） 1:1
  | 'even'       // 双（豹子通吃） 1:1
  | 'any-triple' // 任意豹子 1:30
  | 'triple'     // 指定豹子 1..6 1:150
  | 'total'      // 总点数 4..17
  | 'single';    // 单点数 1..6（出现 1/2/3 次赔 1:1 / 1:2 / 1:3）

export interface SicBoBet {
  key: string;
  kind: SicBoBetKind;
  target?: number; // triple: 1..6, total: 4..17, single: 1..6
  label: string;
  amount: number;
}

export const TOTAL_PAYOUTS: Record<number, number> = {
  4: 60,
  5: 30,
  6: 17,
  7: 12,
  8: 8,
  9: 6,
  10: 6,
  11: 6,
  12: 6,
  13: 8,
  14: 12,
  15: 17,
  16: 30,
  17: 60,
};

export function rollThreeDice(rng: () => number = Math.random): [number, number, number] {
  return [
    Math.floor(rng() * 6) + 1,
    Math.floor(rng() * 6) + 1,
    Math.floor(rng() * 6) + 1,
  ];
}

export function isTriple(dice: readonly [number, number, number]): boolean {
  return dice[0] === dice[1] && dice[1] === dice[2];
}

/** 返回该注赢得的净赔率倍数（0 表示未中奖） */
export function sicBoWinMultiplier(bet: SicBoBet, dice: readonly [number, number, number]): number {
  const sum = dice[0] + dice[1] + dice[2];
  const triple = isTriple(dice);

  switch (bet.kind) {
    case 'big':
      return !triple && sum >= 11 && sum <= 17 ? 1 : 0;
    case 'small':
      return !triple && sum >= 4 && sum <= 10 ? 1 : 0;
    case 'odd':
      return !triple && sum % 2 === 1 ? 1 : 0;
    case 'even':
      return !triple && sum % 2 === 0 ? 1 : 0;
    case 'any-triple':
      return triple ? 30 : 0;
    case 'triple':
      return triple && dice[0] === bet.target ? 150 : 0;
    case 'total':
      return bet.target === sum ? (TOTAL_PAYOUTS[sum] ?? 0) : 0;
    case 'single': {
      const count = dice.filter((d) => d === bet.target).length;
      return count; // 0 -> 0, 1 -> 1:1, 2 -> 1:2, 3 -> 1:3
    }
  }
}

export interface SicBoSettleResult {
  dice: [number, number, number];
  sum: number;
  triple: boolean;
  totalStaked: number;
  totalReturn: number;
  netProfit: number;
  winningKeys: string[];
}

export function settleSicBo(bets: readonly SicBoBet[], dice: [number, number, number]): SicBoSettleResult {
  let totalStaked = 0;
  let totalReturn = 0;
  const winningKeys: string[] = [];

  for (const b of bets) {
    totalStaked += b.amount;
    const mult = sicBoWinMultiplier(b, dice);
    if (mult > 0) {
      totalReturn += b.amount * (mult + 1);
      winningKeys.push(b.key);
    }
  }

  return {
    dice,
    sum: dice[0] + dice[1] + dice[2],
    triple: isTriple(dice),
    totalStaked,
    totalReturn,
    netProfit: totalReturn - totalStaked,
    winningKeys,
  };
}

export const SICBO_STORAGE_KEY = 'sic-bo-match';
export const SICBO_START_CHIPS = 2000;
export const SICBO_CHIPS = [10, 25, 50, 100, 200];
