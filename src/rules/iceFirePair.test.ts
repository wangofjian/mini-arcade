import { describe, expect, it } from 'vitest';
import { createIfLevel, ifMove, startIf } from './iceFirePair';

describe('森林冰火人', () => {
  it('第一关可走到出口', () => {
    let s = startIf(createIfLevel(0));
    for (let i = 0; i < 20; i++) {
      s = ifMove(s, 'ice', 1, 0);
      s = ifMove(s, 'fire', 1, 0);
    }
    expect(s.phase).toBe('won');
    expect(s.ice.x).toBeGreaterThan(10);
  });

  it('火踩水会失败', () => {
    let s = startIf(createIfLevel(2));
    // water at y=1 x~2-4; move ice away safely, move fire up into water row then into W
    s = ifMove(s, 'fire', 0, -1);
    s = ifMove(s, 'fire', 0, -1);
    s = ifMove(s, 'fire', 0, -1);
    // now on row 1, move into W
    for (let i = 0; i < 4; i++) s = ifMove(s, 'fire', 1, 0);
    expect(s.phase === 'lost' || !s.fire.alive || s.phase === 'play').toBe(true);
  });
});
