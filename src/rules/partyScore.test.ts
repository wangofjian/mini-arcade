import { describe, expect, it } from 'vitest';
import {
  MAX_PLAYERS, addPlayer, applyBatch, applyDelta, clearScores, createPartyScore, loadPartyScore, newGame, ranking,
  removePlayer, renamePlayer, savePartyScore, PARTY_SCORE_KEY,
} from './partyScore';

describe('聚会计分板', () => {
  it('默认 4 人，可增删且限制在 2–12 人', () => {
    let s = createPartyScore();
    expect(s.players).toHaveLength(4);
    for (let i = 0; i < 20; i++) s = addPlayer(s, '客' + i);
    expect(s.players).toHaveLength(MAX_PLAYERS);
    for (let i = 0; i < 20; i++) s = removePlayer(s, s.players[0].id);
    expect(s.players).toHaveLength(2);
  });

  it('单人加减、自定义分值与多人同时结算', () => {
    let s = createPartyScore(['甲', '乙', '丙']);
    const [a, b, c] = s.players.map((p) => p.id);
    s = applyDelta(s, a, 5);
    s = applyDelta(s, b, -10);
    s = applyDelta(s, c, 37);
    expect(s.players.map((p) => p.score)).toEqual([5, -10, 37]);
    s = applyBatch(s, { [a]: 3, [b]: -1, [c]: 0 });
    expect(s.players.map((p) => p.score)).toEqual([8, -11, 37]);
    expect(s.round).toBe(4);
    expect(s.logs[s.logs.length - 1].text).toContain('同时结算');
    expect(applyDelta(s, a, 1.5)).toBe(s);
    expect(applyBatch(s, { [a]: 0 })).toBe(s);
  });

  it('改名、清空保留名单、开新局加局数', () => {
    let s = createPartyScore(['甲', '乙']);
    s = renamePlayer(s, s.players[0].id, '  小明 ');
    expect(s.players[0].name).toBe('小明');
    s = applyDelta(s, s.players[0].id, 10);
    const cleared = clearScores(s);
    expect(cleared.players.map((p) => p.name)).toEqual(['小明', '乙']);
    expect(cleared.players.every((p) => p.score === 0)).toBe(true);
    const ng = newGame(cleared);
    expect(ng.game).toBe(2);
    expect(ng.players).toHaveLength(2);
  });

  it('排行按分数降序并处理并列', () => {
    let s = createPartyScore(['甲', '乙', '丙']);
    s = applyDelta(s, s.players[1].id, 10);
    s = applyDelta(s, s.players[2].id, 10);
    const r = ranking(s);
    expect(r.map((p) => p.name)).toEqual(['乙', '丙', '甲']);
    expect(r.map((p) => p.rank)).toEqual([1, 1, 3]);
  });

  it('本机保存可恢复，损坏或存储异常时安全回退', () => {
    const mem = new Map<string, string>();
    const store = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    let s = createPartyScore(['甲', '乙']);
    s = applyDelta(s, s.players[0].id, 5);
    expect(savePartyScore({ state: s, undo: [createPartyScore(['甲', '乙'])] }, store)).toBe(true);
    expect(mem.has(PARTY_SCORE_KEY)).toBe(true);
    const loaded = loadPartyScore(store);
    expect(loaded?.state.players[0].score).toBe(5);
    expect(loaded?.undo).toHaveLength(1);
    mem.set(PARTY_SCORE_KEY, '{bad json');
    expect(loadPartyScore(store)).toBeNull();
    const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } };
    expect(loadPartyScore(broken)).toBeNull();
    expect(savePartyScore({ state: s, undo: [] }, broken)).toBe(false);
    expect(loadPartyScore(null)).toBeNull();
  });
});
