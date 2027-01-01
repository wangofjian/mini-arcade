import { describe, expect, it } from 'vitest';
import { settleSicBo, sicBoWinMultiplier, type SicBoBet } from './sicBo';

describe('骰宝规则与赔率', () => {
  it('大小单双在豹子时通吃，任意豹子 1:30，指定豹子 1:150', () => {
    const big: SicBoBet = { key: 'big', kind: 'big', label: '大', amount: 50 };
    const odd: SicBoBet = { key: 'odd', kind: 'odd', label: '单', amount: 50 };
    const anyTriple: SicBoBet = { key: 'any-triple', kind: 'any-triple', label: '任意豹子', amount: 10 };
    const triple5: SicBoBet = { key: 'triple:5', kind: 'triple', target: 5, label: '豹子 5', amount: 10 };

    // [5,5,5] 总和 15 且为奇数，但豹子通吃大小单双
    expect(sicBoWinMultiplier(big, [5, 5, 5])).toBe(0);
    expect(sicBoWinMultiplier(odd, [5, 5, 5])).toBe(0);
    expect(sicBoWinMultiplier(anyTriple, [5, 5, 5])).toBe(30);
    expect(sicBoWinMultiplier(triple5, [5, 5, 5])).toBe(150);

    // 普通大单 [6, 5, 4] = 15
    expect(sicBoWinMultiplier(big, [6, 5, 4])).toBe(1);
    expect(sicBoWinMultiplier(odd, [6, 5, 4])).toBe(1);
  });

  it('单点数按出现次数 1:1 / 1:2 / 1:3 赔付，总点数按经典赔率结算', () => {
    const bets: SicBoBet[] = [
      { key: 'single:4', kind: 'single', target: 4, label: '单点 4', amount: 20 },
      { key: 'total:10', kind: 'total', target: 10, label: '总点 10', amount: 20 },
    ];
    // [4, 4, 2] => 4 出现 2 次 (1:2 => 返 60)，总点 10 (1:6 => 返 140)
    const res = settleSicBo(bets, [4, 4, 2]);
    expect(res.totalReturn).toBe(200);
    expect(res.netProfit).toBe(160);
  });
});
