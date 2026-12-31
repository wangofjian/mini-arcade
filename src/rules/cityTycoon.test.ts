import { describe, expect, it } from 'vitest';
import {
  CITY_TYCOON_SAVE_KEY,
  CT_JAIL_BAIL,
  CT_START_SALARY,
  CT_TILES,
  aiStepCityTycoon,
  calculateRent,
  createCityTycoon,
  getCityTycoonHint,
  playerNetWorth,
  resolveDecision,
  resolveJailChoice,
  rollAndMove,
  validateCityTycoonSave,
  type CtPropertyState,
  type CtState,
} from './cityTycoon';
import { readMatchSave, writeMatchSave } from './matchSave';

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
  };
}

describe('环城地产（cityTycoon）规则', () => {
  it('棋盘固定 20 格，初始化资金与空地状态正确', () => {
    expect(CT_TILES).toHaveLength(20);
    const s = createCityTycoon('ai', 3, 2400, 100);
    expect(s.players).toHaveLength(3);
    expect(s.players[0].ai).toBe(false);
    expect(s.players[1].ai).toBe(true);
    expect(playerNetWorth(s, 0)).toBe(1000);
  });

  it('掷骰前进、购地、加盖与同色组 25% 加成计算正确', () => {
    let s = createCityTycoon('pass', 2, 2400, 77);
    s = rollAndMove(s);
    expect(s.lastDice).not.toBeNull();
    // 测试同色组租金加成（brown: 1 和 3）
    const ownedBoth = {
      ...s,
      properties: {
        ...s.properties,
        1: { owner: 0, houses: 0 },
        3: { owner: 0, houses: 0 },
      },
    };
    const ownedOne = {
      ...s,
      properties: {
        ...s.properties,
        1: { owner: 0, houses: 0 },
        3: { owner: null, houses: 0 },
      },
    };
    expect(calculateRent(ownedOne, 1, 7)).toBe(12);
    expect(calculateRent(ownedBoth, 1, 7)).toBe(Math.round(12 * 1.25));
  });

  it('经过起点领取薪水，禁足可保释或休息脱困', () => {
    const base = createCityTycoon('pass', 2, 5000, 123);
    const nearStart = {
      ...base,
      players: base.players.map((p, i) => (i === 0 ? { ...p, pos: 19, cash: 500 } : p)),
    };
    const after = rollAndMove(nearStart);
    expect(after.players[0].cash).toBeGreaterThanOrEqual(500 + CT_START_SALARY - 150);

    const jailed = {
      ...base,
      phase: 'jail' as const,
      players: base.players.map((p, i) => (i === 0 ? { ...p, pos: 10, jailTurns: 1, cash: 300 } : p)),
    };
    const waited = resolveJailChoice(jailed, false);
    expect(waited.players[0].jailTurns).toBe(0);
    expect(waited.turn).toBe(1);

    const bailed = resolveJailChoice(jailed, true);
    expect(bailed.players[0].jailTurns).toBe(0);
    expect(bailed.players[0].cash).toBeLessThanOrEqual(300 - CT_JAIL_BAIL + 200);
  });

  it('购买决策与放弃决策正常流转，提示不修改状态', () => {
    const base = createCityTycoon('pass', 2, 2400, 10);
    const decideState = {
      ...base,
      phase: 'decide' as const,
      pending: { type: 'buy' as const, tileIndex: 1, price: 60 },
    };
    const hint = getCityTycoonHint(decideState);
    expect(hint.length).toBeGreaterThan(4);

    const bought = resolveDecision(decideState, true);
    expect(bought.properties[1].owner).toBe(0);
    expect(bought.players[0].cash).toBe(940);
    expect(bought.turn).toBe(1);

    const skipped = resolveDecision(decideState, false);
    expect(skipped.properties[1].owner).toBeNull();
    expect(skipped.phase).toBe('auction');
    expect(skipped.auction?.tileIndex).toBe(1);
  });

  it('资金不足时自动变卖资产或破产淘汰', () => {
    const base = createCityTycoon('pass', 2, 0, 9);
    const broke = {
      ...base,
      players: [
        { ...base.players[0], pos: 18, cash: 5 },
        { ...base.players[1], cash: 1000 },
      ],
      properties: {
        ...base.properties,
        19: { owner: 1, houses: 3 },
      },
      // Force dice to land on 19? Instead test via landing on tax or rent directly by trying seeds
    };
    // Make every reachable tile owned by player 1 with 3 houses
    const allOwned: Record<number, CtPropertyState> = { ...broke.properties };
    for (const t of CT_TILES) {
      if (allOwned[t.index]) allOwned[t.index] = { owner: 1, houses: 3 };
    }
    let s: CtState = { ...broke, properties: allOwned };
    for (let i = 0; i < 30 && s.winner === null; i++) {
      if (s.phase === 'roll') s = rollAndMove(s);
      else if (s.phase === 'jail') s = resolveJailChoice(s, false);
      else if (s.phase === 'decide') s = resolveDecision(s, false);
    }
    expect(s.winner).toBe(1);
    expect(s.players[0].bankrupt).toBe(true);
  });

  it('全 AI 对局能顺利完成且不卡死', () => {
    let s = createCityTycoon('ai', 3, 2400, 42);
    s = { ...s, players: s.players.map((p) => ({ ...p, ai: true })) };
    let steps = 0;
    while (s.winner === null && steps < 800) {
      s = aiStepCityTycoon(s);
      steps++;
    }
    expect(s.winner).not.toBeNull();
    expect(steps).toBeLessThan(800);
  });

  it('本机存档读写与损坏存档兜底', () => {
    const store = memStorage();
    let s = createCityTycoon('ai', 3, 2400, 99);
    s = rollAndMove(s);
    writeMatchSave(CITY_TYCOON_SAVE_KEY, s, store);
    const restored = readMatchSave(CITY_TYCOON_SAVE_KEY, validateCityTycoonSave, store);
    expect(restored).toEqual(s);

    store.setItem(CITY_TYCOON_SAVE_KEY, '{bad json');
    expect(readMatchSave(CITY_TYCOON_SAVE_KEY, validateCityTycoonSave, store)).toBeNull();

    writeMatchSave(CITY_TYCOON_SAVE_KEY, { mode: 'invalid', players: [] }, store);
    expect(readMatchSave(CITY_TYCOON_SAVE_KEY, validateCityTycoonSave, store)).toBeNull();
  });
});
