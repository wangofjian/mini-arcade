import { describe, expect, it } from 'vitest';
import {
  EUROPEAN_WHEEL_ORDER,
  RED_NUMBERS,
  pocketColor,
  settleRouletteBets,
  type RouletteBet,
} from './roulette';

describe('欧式轮盘规则与赔率', () => {
  it('单零 37 格完整且颜色数量准确（1 绿、18 红、18 黑）', () => {
    expect(EUROPEAN_WHEEL_ORDER).toHaveLength(37);
    expect(new Set(EUROPEAN_WHEEL_ORDER).size).toBe(37);
    expect(RED_NUMBERS.size).toBe(18);
    expect(pocketColor(0)).toBe('green');
    expect(pocketColor(32)).toBe('red');
    expect(pocketColor(15)).toBe('black');
  });

  it('多注结算准确，0 号通吃红黑/单双/大小/打/列但单号 0 照赔 1:35', () => {
    const bets: RouletteBet[] = [
      { key: 'straight:17', kind: 'straight', number: 17, label: '单号 17', amount: 10 },
      { key: 'black', kind: 'black', label: '黑', amount: 50 },
      { key: 'dozen2', kind: 'dozen2', label: '第二打', amount: 25 },
      { key: 'col2', kind: 'col2', label: '第二列', amount: 25 },
    ];
    // 17 是黑、第二打(13-24)、第二列(17 % 3 === 2)
    const res17 = settleRouletteBets(bets, 17);
    expect(res17.totalStaked).toBe(110);
    // 10*36 + 50*2 + 25*3 + 25*3 = 360 + 100 + 75 + 75 = 610
    expect(res17.totalReturn).toBe(610);
    expect(res17.netProfit).toBe(500);

    const betsWithZero: RouletteBet[] = [
      { key: 'straight:0', kind: 'straight', number: 0, label: '单号 0', amount: 10 },
      { key: 'red', kind: 'red', label: '红', amount: 100 },
      { key: 'even', kind: 'even', label: '双', amount: 100 },
    ];
    const res0 = settleRouletteBets(betsWithZero, 0);
    expect(res0.totalReturn).toBe(360);
    expect(res0.winningKeys).toEqual(['straight:0']);
  });
});
