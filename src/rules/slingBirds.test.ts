import { describe, expect, it } from 'vitest';
import {
  SBIRD_LEVEL_COUNT,
  createSbirdMatch,
  sbirdAbility,
  sbirdLaunch,
  stepSbird,
} from './slingBirds';
import { SP_SLING } from './slingPhysics';

describe('愤怒的小鸟', () => {
  it('关卡数量与发射进入飞行', () => {
    expect(SBIRD_LEVEL_COUNT).toBe(8);
    let m = createSbirdMatch(0);
    m = sbirdLaunch(m, SP_SLING.x - 80, SP_SLING.y + 20);
    expect(m.phase).toBe('fly');
    expect(m.activeIds.length).toBe(1);
  });

  it('三分鸟技能会生成额外球体', () => {
    let m = createSbirdMatch(3);
    expect(m.flock[0]).toBe('trio');
    m = sbirdLaunch(m, SP_SLING.x - 90, SP_SLING.y);
    m = sbirdAbility(m);
    expect(m.activeIds.length).toBeGreaterThanOrEqual(3);
    m = stepSbird(m, 0.1);
    expect(m.phase).toBe('fly');
  });
});
