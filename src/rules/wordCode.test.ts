import { describe, expect, it } from 'vitest';
import { WORD_BANK, createWordCode, endGuessTurn, guessCell, submitClue } from './wordCode';

describe('行动代号', () => {
  it('词库不少于 80 个', () => {
    expect(WORD_BANK.length).toBeGreaterThanOrEqual(80);
    expect(new Set(WORD_BANK).size).toBe(WORD_BANK.length);
  });

  it('开局 25 格：先手 9、后手 8、中立 7、刺客 1', () => {
    const s = createWordCode(123, 'red');
    expect(s.grid).toHaveLength(25);
    const counts = { red: 0, blue: 0, neutral: 0, assassin: 0 };
    for (const c of s.grid) counts[c.camp]++;
    expect(counts).toEqual({ red: 9, blue: 8, neutral: 7, assassin: 1 });
    expect(s.redLeft).toBe(9);
    expect(s.blueLeft).toBe(8);
    expect(s.turn).toBe('red');
  });

  it('猜对可继续，猜中立换边，刺客直接负', () => {
    let s = createWordCode(99, 'blue');
    expect(s.blueLeft).toBe(9);
    s = submitClue(s, '天空', 2);
    expect(s.phase).toBe('guess');
    expect(s.guessesLeft).toBe(3);
    const own = s.grid.findIndex((c) => c.camp === 'blue' && !c.revealed);
    s = guessCell(s, own);
    expect(s.blueLeft).toBe(8);
    expect(s.phase).toBe('guess');
    const neu = s.grid.findIndex((c) => c.camp === 'neutral' && !c.revealed);
    s = guessCell(s, neu);
    expect(s.phase).toBe('captain');
    expect(s.turn).toBe('red');

    s = submitClue(s, '危险', 1);
    const assassin = s.grid.findIndex((c) => c.camp === 'assassin' && !c.revealed);
    s = guessCell(s, assassin);
    expect(s.winner).toBe('blue');
    expect(s.winReason).toContain('刺客');
  });

  it('结束回合换边', () => {
    let s = createWordCode(5, 'red');
    s = submitClue(s, '动物', 1);
    s = endGuessTurn(s);
    expect(s.turn).toBe('blue');
    expect(s.phase).toBe('captain');
  });
});
