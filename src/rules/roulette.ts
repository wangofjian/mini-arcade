// 标准欧式单零 37 格轮盘顺序
export const EUROPEAN_WHEEL_ORDER: readonly number[] = [
  0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10,
  5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26,
];

export const RED_NUMBERS = new Set<number>([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export type PocketColor = 'green' | 'red' | 'black';

export function pocketColor(num: number): PocketColor {
  if (num === 0) return 'green';
  return RED_NUMBERS.has(num) ? 'red' : 'black';
}

export type RouletteBetKind =
  | 'straight'
  | 'red'
  | 'black'
  | 'odd'
  | 'even'
  | 'low'    // 1-18
  | 'high'   // 19-36
  | 'dozen1' // 1-12
  | 'dozen2' // 13-24
  | 'dozen3' // 25-36
  | 'col1'   // 1,4,7,...,34 (n % 3 === 1)
  | 'col2'   // 2,5,8,...,35 (n % 3 === 2)
  | 'col3';  // 3,6,9,...,36 (n % 3 === 0)

export interface RouletteBet {
  key: string;       // e.g. 'straight:17', 'red', 'dozen2', 'col1'
  kind: RouletteBetKind;
  number?: number;   // only for straight
  label: string;
  amount: number;
}

export function betPayoutMultiplier(kind: RouletteBetKind): number {
  switch (kind) {
    case 'straight': return 35;
    case 'dozen1':
    case 'dozen2':
    case 'dozen3':
    case 'col1':
    case 'col2':
    case 'col3': return 2;
    default: return 1;
  }
}

export function isRouletteBetWin(bet: RouletteBet, result: number): boolean {
  if (bet.kind === 'straight') return bet.number === result;
  if (result === 0) return false;
  switch (bet.kind) {
    case 'red': return RED_NUMBERS.has(result);
    case 'black': return !RED_NUMBERS.has(result);
    case 'odd': return result % 2 === 1;
    case 'even': return result % 2 === 0;
    case 'low': return result >= 1 && result <= 18;
    case 'high': return result >= 19 && result <= 36;
    case 'dozen1': return result >= 1 && result <= 12;
    case 'dozen2': return result >= 13 && result <= 24;
    case 'dozen3': return result >= 25 && result <= 36;
    case 'col1': return result % 3 === 1;
    case 'col2': return result % 3 === 2;
    case 'col3': return result % 3 === 0;
  }
}

export interface RouletteSettleResult {
  result: number;
  color: PocketColor;
  totalStaked: number;
  totalReturn: number; // 含退回中奖本金 + 盈利
  netProfit: number;
  winningKeys: string[];
}

export function settleRouletteBets(bets: readonly RouletteBet[], result: number): RouletteSettleResult {
  let totalStaked = 0;
  let totalReturn = 0;
  const winningKeys: string[] = [];

  for (const b of bets) {
    totalStaked += b.amount;
    if (isRouletteBetWin(b, result)) {
      const mult = betPayoutMultiplier(b.kind);
      totalReturn += b.amount * (mult + 1);
      winningKeys.push(b.key);
    }
  }

  return {
    result,
    color: pocketColor(result),
    totalStaked,
    totalReturn,
    netProfit: totalReturn - totalStaked,
    winningKeys,
  };
}

export function spinRouletteNumber(rng: () => number = Math.random): number {
  const idx = Math.floor(rng() * EUROPEAN_WHEEL_ORDER.length);
  return EUROPEAN_WHEEL_ORDER[idx];
}

export const ROULETTE_STORAGE_KEY = 'roulette-match';
export const ROULETTE_START_CHIPS = 2000;
export const ROULETTE_CHIPS = [5, 10, 25, 50, 100];
