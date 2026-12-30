import { describe, expect, it } from 'vitest';
import { BP_FACES, beginView, challengeClaim, createBluffPlay, playClaim, trustClaim } from './bluffPlay';

describe('质疑出牌', () => {
  it('开局发 5 张，目标为实体牌', () => {
    const s = createBluffPlay('ai', 1, 11);
    expect(s.players).toHaveLength(2);
    expect(s.players[0].hand).toHaveLength(5);
    expect(s.players[0].lives).toBe(3);
    expect(s.target).toBeGreaterThanOrEqual(1);
    expect(s.target).toBeLessThanOrEqual(4);
    expect(BP_FACES[s.target]).toBeTruthy();
  });

  it('相信后换下家；质疑假牌做出牌者失命', () => {
    let s = createBluffPlay('pass', 2, 21);
    s = beginView(s);
    // 强制手牌便于测试
    s = {
      ...s,
      target: 1,
      players: s.players.map((p, i) => i === 0 ? { ...p, hand: [2, 3, 4, 2, 3] } : p),
    };
    s = playClaim(s, [0]); // 打出 2，声明铜币=1 → 假
    expect(s.phase).toBe('react');
    s = challengeClaim(s);
    expect(s.lastReveal?.truth).toBe(false);
    expect(s.players[0].lives).toBe(2);
  });

  it('空牌可冒充目标，质疑者失命', () => {
    let s = createBluffPlay('pass', 2, 33);
    s = beginView(s);
    s = {
      ...s,
      target: 2,
      players: s.players.map((p, i) => i === 0 ? { ...p, hand: [5, 5, 1] } : p),
    };
    s = playClaim(s, [0, 1]);
    s = challengeClaim(s);
    expect(s.lastReveal?.truth).toBe(true);
    expect(s.players[1].lives).toBe(2);
  });

  it('相信不扣命', () => {
    let s = createBluffPlay('ai', 1, 8);
    s = { ...s, phase: 'view', target: 1, players: s.players.map((p, i) => i === 0 ? { ...p, hand: [1, 2, 3] } : p) };
    s = playClaim(s, [0]);
    s = trustClaim(s);
    expect(s.players.every((p) => p.lives === 3)).toBe(true);
    expect(s.turn).toBe(1);
  });
});
