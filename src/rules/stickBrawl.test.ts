import { describe, expect, it } from 'vitest';
import { createSbLevel, setSbInput, startSb, stepSb } from './stickBrawl';

describe('闪客快打', () => {
  it('开局出敌，攻击可扣血', () => {
    let s = startSb(createSbLevel(0));
    expect(s.enemies.length).toBeGreaterThan(0);
    s = { ...s, player: { ...s.player, x: s.enemies[0].x - 20, facing: 1 } };
    s = setSbInput(s, false, false, false, true);
    s = stepSb(s, 0.05);
    s = stepSb(s, 0.1);
    expect(s.player.attackT).toBeGreaterThan(0);
  });
});
