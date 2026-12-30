import { describe, expect, it } from 'vitest';
import {
  WORD_PAIRS, eliminate, hideAndPass, revealWord, startWordSpy, validateSetup, wordFor,
} from './wordSpy';

const names = (n: number) => Array.from({ length: n }, (_, i) => (i + 1) + '号');

describe('传手机发词', () => {
  it('内置不少于 40 组不同的词对', () => {
    expect(WORD_PAIRS.length).toBeGreaterThanOrEqual(40);
    const keys = new Set(WORD_PAIRS.map((p) => [p.a, p.b].sort().join('/')));
    expect(keys.size).toBe(WORD_PAIRS.length);
    expect(WORD_PAIRS.every((p) => p.a !== p.b)).toBe(true);
  });

  it('校验人数与身份数量', () => {
    expect(validateSetup(2, 1, 0)).toBeTruthy();
    expect(validateSetup(11, 1, 0)).toBeTruthy();
    expect(validateSetup(3, 2, 1)).toBeTruthy();
    expect(validateSetup(6, 2, 1)).toBeNull();
    expect(startWordSpy({ names: names(5), spies: 1, blanks: 0, seed: 1, custom: { a: '茶', b: '茶' } }).error).toBeTruthy();
  });

  it('分配身份，传手机流程逐个查看后进入发言', () => {
    const r = startWordSpy({ names: names(6), spies: 2, blanks: 1, seed: 42 });
    let s = r.state!;
    expect(s.players.filter((p) => p.role === 'spy')).toHaveLength(2);
    expect(s.players.filter((p) => p.role === 'blank')).toHaveLength(1);
    expect(s.phase).toBe('handoff');
    expect(s.message).toContain('1号');
    for (let i = 0; i < 6; i++) {
      expect(s.phase).toBe('handoff');
      expect(hideAndPass(s)).toBe(s); // 没看之前不能直接传
      s = revealWord(s);
      expect(s.phase).toBe('reveal');
      const w = wordFor(s, i);
      const role = s.players[i].role;
      if (role === 'blank') expect(w).toContain('白板');
      else expect([s.civilianWord, s.spyWord]).toContain(w);
      s = hideAndPass(s);
    }
    expect(s.phase).toBe('talk');
  });

  it('词对随机不重复，抽完一轮后重新开始', () => {
    let used: number[] = [];
    const seen = new Set<string>();
    for (let k = 0; k < WORD_PAIRS.length; k++) {
      const s = startWordSpy({ names: names(4), spies: 1, blanks: 0, seed: 100 + k * 7, usedPairs: used }).state!;
      const key = [s.civilianWord, s.spyWord].sort().join('/');
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      used = s.usedPairs;
    }
    const again = startWordSpy({ names: names(4), spies: 1, blanks: 0, seed: 5, usedPairs: used }).state!;
    expect(again.usedPairs).toHaveLength(1);
  });

  it('卧底全部出局且无白板存活：平民胜', () => {
    let s = startWordSpy({ names: names(5), spies: 1, blanks: 0, seed: 3 }).state!;
    for (let i = 0; i < 5; i++) s = hideAndPass(revealWord(s));
    const spy = s.players.findIndex((p) => p.role === 'spy');
    s = eliminate(s, spy);
    expect(s.phase).toBe('over');
    expect(s.winner).toBe('civilian');
  });

  it('卧底全部出局但白板仍在：白板胜', () => {
    let s = startWordSpy({ names: names(6), spies: 1, blanks: 1, seed: 8 }).state!;
    for (let i = 0; i < 6; i++) s = hideAndPass(revealWord(s));
    s = eliminate(s, s.players.findIndex((p) => p.role === 'spy'));
    expect(s.winner).toBe('blank');
  });

  it('存活卧底不少于其余存活人数：卧底胜', () => {
    let s = startWordSpy({ names: names(4), spies: 1, blanks: 0, seed: 11 }).state!;
    for (let i = 0; i < 4; i++) s = hideAndPass(revealWord(s));
    const civs = s.players.map((p, i) => (p.role === 'civilian' ? i : -1)).filter((i) => i >= 0);
    s = eliminate(s, civs[0]);
    expect(s.winner).toBeNull();
    s = eliminate(s, civs[1]);
    expect(s.phase).toBe('over');
    expect(s.winner).toBe('spy');
  });
});
