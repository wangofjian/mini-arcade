import { describe, expect, it } from 'vitest';
import { bbBomb, bbMove, createBbState, stepBb } from './bubbleBlast';

describe('泡泡爆破', () => {
  it('移动与爆炸可打倒对手', () => {
    let s = createBbState('local', 1);
    s = { ...s, players: [{ ...s.players[0], x: 3, y: 1 }, { ...s.players[1], x: 5, y: 1 }], grid: s.grid.map(() => 0 as const) };
    // borders solid
    for (let x = 0; x < 13; x++) { s.grid[x] = 2; s.grid[10 * 13 + x] = 2; }
    for (let y = 0; y < 11; y++) { s.grid[y * 13] = 2; s.grid[y * 13 + 12] = 2; }
    s = bbBomb(s, 0);
    expect(s.bombs.length).toBe(1);
    s = { ...s, bombs: [{ ...s.bombs[0], t: 0.01, range: 3 }] };
    s = stepBb(s, 0.02);
    expect(s.flames.length).toBeGreaterThan(0);
    // place p1 on flame
    s = { ...s, players: [s.players[0], { ...s.players[1], x: s.flames[0].x, y: s.flames[0].y }], flames: s.flames.map(f => ({ ...f, t: 0.2 })) };
    s = stepBb(s, 0.01);
    expect(s.players[1].alive).toBe(false);
  });

  it('不能穿墙', () => {
    const s = createBbState();
    const blocked = bbMove(s, 0, -1, 0);
    expect(blocked.players[0].x).toBe(s.players[0].x);
  });
});
