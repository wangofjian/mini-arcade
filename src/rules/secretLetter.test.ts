import { describe, expect, it } from 'vitest';
import {
  beginTurn, chooseGuess, chooseTarget, createSecretLetter, drawForTurn, playCard, playableCards,
} from './secretLetter';

describe('密信推理', () => {
  it('二人先到 7 分，发牌后进入回合', () => {
    const s = createSecretLetter('ai', 1, 100);
    expect(s.players).toHaveLength(2);
    expect(s.tokensToWin).toBe(7);
    expect(s.players[0].hand).toHaveLength(1);
    expect(s.deck.length).toBeGreaterThan(0);
  });

  it('侍女提供保护；公主打出令自己出局并结束本轮', () => {
    let s = createSecretLetter('pass', 2, 5);
    s = beginTurn(s);
    s = {
      ...s,
      phase: 'turn',
      drawn: 4,
      players: s.players.map((p, i) => i === 0 ? { ...p, hand: [2] } : p),
    };
    s = playCard(s, 4);
    expect(s.players[0].protected).toBe(true);

    // 三人局避免「只剩一人立刻发密信并重开」干扰断言
    s = createSecretLetter('pass', 3, 6);
    s = {
      ...s,
      phase: 'turn',
      turn: 0,
      drawn: 8,
      players: s.players.map((p, i) => ({
        ...p,
        hand: i === 0 ? [3] : [2],
        protected: false,
        alive: true,
      })),
    };
    s = playCard(s, 8);
    expect(s.players[0].alive).toBe(false);
    expect(s.players.filter((p) => p.alive).length).toBe(2);
  });

  it('侍卫猜中使对方出局', () => {
    let s = createSecretLetter('pass', 3, 9);
    s = {
      ...s,
      phase: 'turn',
      drawn: 1,
      turn: 0,
      players: s.players.map((p, i) => ({
        ...p,
        hand: i === 0 ? [2] : i === 1 ? [5] : [3],
        alive: true,
        protected: false,
      })),
    };
    expect(playableCards(s)).toContain(1);
    s = playCard(s, 1);
    expect(s.phase).toBe('guess');
    s = chooseGuess(s, 1, 5);
    expect(s.players[1].alive).toBe(false);
    expect(s.players[0].alive).toBe(true);
  });

  it('王子可令自己弃牌', () => {
    let s = createSecretLetter('ai', 1, 12);
    s = {
      ...s,
      phase: 'turn',
      drawn: 5,
      deck: [3, 4, 6],
      players: [
        { ...s.players[0], hand: [2], alive: true, protected: false },
        { ...s.players[1], hand: [1], alive: true, protected: false },
      ],
    };
    s = playCard(s, 5);
    s = chooseTarget(s, 0);
    expect(s.players[0].hand[0]).toBe(3);
  });
});
