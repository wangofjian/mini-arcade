import { describe, expect, it } from 'vitest';
import { TURN_GAMES, isTurnGameSlug } from './turnRoomNet';

describe('回合约战协议', () => {
  it('支持四款回合制棋种', () => {
    expect(TURN_GAMES.map((g) => g.slug)).toEqual(['connect4', 'checkers', 'chess', 'xiangqi']);
    expect(isTurnGameSlug('xiangqi')).toBe(true);
    expect(isTurnGameSlug('tetris')).toBe(false);
  });
});
