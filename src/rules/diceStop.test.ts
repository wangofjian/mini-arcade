import { describe, expect, it } from 'vitest';
import {
  DS_HEIGHT, choosePairing, claimedCount, continueTurn, createDiceStop, hintDiceStop, nextAfterBust, pairingOptions, pairings,
  rollDiceStop, stopTurn, tryAdvance, type DsState,
} from './diceStop';

function st(dice: number[], extra: Partial<DsState> = {}): DsState {
  return { ...createDiceStop('local', 2, 1), dice, phase: 'pair', ...extra };
}

describe('欲罢不能', () => {
  it('列高按经典分布', () => {
    expect([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((c) => DS_HEIGHT[c])).toEqual([3, 5, 7, 9, 11, 13, 11, 9, 7, 5, 3]);
  });

  it('三种配对方式', () => {
    expect(pairings([1, 2, 3, 4]).map((p) => [...p].sort((a, b) => a - b).join('+')).sort()).toEqual(['3+7', '4+6', '5+5']);
  });

  it('掷骰后进入配对；无法前进则爆掉', () => {
    const s = rollDiceStop(createDiceStop('ai', 2, 3));
    expect(s.dice).toHaveLength(4);
    expect(['pair', 'bust']).toContain(s.phase);
    // 已占用 3 列临时标记，且掷出的和都不在这三列
    const blocked = st([1, 1, 1, 2], { temp: { 7: 2, 8: 2, 9: 2 } }); // 和只能是 3 或 4
    const opts = pairingOptions(blocked);
    expect(opts).toHaveLength(0);
  });

  it('每回合最多 3 列临时标记，已在临时中的列可继续推进', () => {
    const s = st([3, 4, 3, 4], { temp: { 6: 1, 8: 1, 9: 1 } });
    const r = tryAdvance(s, [7, 6]);
    expect(r.advanced).toEqual([6]);
    expect(r.temp[6]).toBe(2);
    expect(r.temp[7]).toBeUndefined();
  });

  it('已被别人占满的列不能推进', () => {
    const base = createDiceStop('local', 2, 1);
    const players = base.players.map((p, i) => (i === 1 ? { ...p, progress: { 2: 3 } } : p));
    const s = st([1, 1, 5, 5], { players });
    expect(tryAdvance(s, [2, 10]).advanced).toEqual([10]);
  });

  it('停手后临时进度变永久并换人；占满 3 列获胜', () => {
    let s = st([2, 5, 3, 4]);
    s = choosePairing(s, 0)!;
    expect(s.phase).toBe('decide');
    const c = continueTurn(s);
    expect(c.phase).toBe('roll');
    expect(Object.keys(c.temp).length).toBeGreaterThan(0);
    const stopped = stopTurn(s);
    expect(stopped.turn).toBe(1);
    expect(Object.keys(stopped.players[0].progress).length).toBeGreaterThan(0);
    expect(stopped.temp).toEqual({});

    const base = createDiceStop('local', 2, 1);
    const players = base.players.map((p, i) => (i === 0 ? { ...p, progress: { 2: 3, 12: 3, 7: 12 } } : p));
    const win = stopTurn({ ...base, players, phase: 'decide', temp: { 7: 13 } });
    expect(win.winner).toBe(0);
    expect(claimedCount(win, 0)).toBe(3);
  });

  it('爆掉后清空临时进度并换人', () => {
    const s: DsState = { ...createDiceStop('local', 3, 1), phase: 'bust', temp: {} };
    const n = nextAfterBust(s);
    expect(n.turn).toBe(1);
    expect(n.phase).toBe('roll');
  });

  it('提示只建议，不改局面', () => {
    const s = st([1, 2, 3, 4]);
    const before = JSON.stringify(s);
    const h = hintDiceStop(s);
    expect(h.pairing).not.toBeNull();
    expect(h.reason).toContain('不会代选');
    expect(JSON.stringify(s)).toBe(before);
  });
});
