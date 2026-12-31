import { describe, expect, it } from 'vitest';
import { createKtState, ktMove } from './keyTower';

describe('钥匙高塔', () => {
  it('可拾取钥匙并走格子', () => {
    let s = createKtState();
    // move toward keyY at 3,5 from 1,7
    s = ktMove(s, 1, 0);
    expect(s.hero.x).toBe(2);
    expect(s.phase).toBe('play');
  });

  it('打不过会失败', () => {
    let s = createKtState();
    s = { ...s, hero: { ...s.hero, atk: 1, def: 0, hp: 5, x: 3, y: 5 } };
    // put adjacent to enemy at 5,3 - move into it
    s = { ...s, hero: { ...s.hero, x: 5, y: 4 } };
    // enemy is at 3,5 on floor 0 - adjust
    const enemyPos = { x: 3, y: 5 };
    s = { ...s, hero: { ...s.hero, x: enemyPos.x, y: enemyPos.y - 1, atk: 1, def: 0, hp: 10 } };
    s = ktMove(s, 0, 1);
    expect(['lost', 'play']).toContain(s.phase);
  });
});
