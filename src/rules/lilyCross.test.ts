import { describe, expect, it } from 'vitest';
import {
  applyLevelClear,
  defaultLevelSave,
  loadLevelSave,
  writeLevelSave,
} from './progressSave';
import {
  LC_HOMES,
  LC_LEVEL_COUNT,
  LC_SAVE_KEY,
  LC_TILE,
  WATER_ROWS,
  createLily,
  hintLily,
  hopLily,
  lanesFor,
  logUnder,
  speedScale,
  starsForLily,
  stepLily,
  type LilyState,
} from './lilyCross';

function run(s: LilyState, seconds: number, dt = 1 / 60): LilyState {
  let cur = s;
  for (let i = 0; i < seconds / dt && cur.alive && !cur.finishedLevel; i++) cur = stepLily(cur, dt);
  return cur;
}

describe('青蛙过河', () => {
  it('关卡速度递增，四关车道与河面都有', () => {
    expect(speedScale(1)).toBeGreaterThan(speedScale(0));
    expect(speedScale(3)).toBeGreaterThan(speedScale(2));
    expect(lanesFor(0).some((l) => l.kind === 'car')).toBe(true);
    expect(lanesFor(0).some((l) => l.kind === 'log')).toBe(true);
    expect(LC_HOMES).toHaveLength(4);
    expect(LC_LEVEL_COUNT).toBe(4);
  });

  it('站在车道上不动会被车撞；落水无浮木会溺水', () => {
    let road = createLily(0);
    road = hopLily(road, 'up');
    expect(road.frog.y).toBeLessThan(11 * LC_TILE);
    const hit = run(road, 8);
    expect(hit.fail).toBe('car');
    expect(hit.lives).toBeLessThan(3);

    let water = createLily(0);
    const wet = WATER_ROWS[2];
    water.frog.y = (wet + 0.5) * LC_TILE;
    water.frog.x = 4.5 * LC_TILE;
    water.movers = water.movers.filter((m) => m.kind !== 'log' || m.row !== wet);
    const drown = stepLily(water, 1 / 60);
    expect(drown.fail).toBe('water');
  });

  it('站上浮木会随木移动；跳上空莲叶可过关', () => {
    let s = createLily(0);
    const wet = WATER_ROWS[2];
    const log = { id: 999, row: wet, x: 4.5 * LC_TILE - 40, w: 120, vx: 60, kind: 'log' as const };
    s.frog.y = (wet + 0.5) * LC_TILE;
    s.frog.x = 4.5 * LC_TILE;
    s.movers = [log, ...s.movers.filter((m) => m.row !== wet)];
    expect(logUnder(s)?.id).toBe(999);
    const moved = stepLily(s, 0.5);
    expect(moved.frog.x).toBeGreaterThan(s.frog.x + 20);
    expect(moved.fail).toBe(null);

    let home = createLily(0);
    for (let i = 0; i < LC_HOMES.length; i++) {
      home.frog.x = (LC_HOMES[i] + 0.5) * LC_TILE;
      home.frog.y = 1.5 * LC_TILE;
      home.hopCd = 0;
      home = hopLily(home, 'up');
    }
    expect(home.homes.every(Boolean)).toBe(true);
    expect(home.finishedLevel).toBe(true);
    expect(starsForLily(home)).toBeGreaterThan(0);
  });

  it('提示不称最优；存档键可用', () => {
    const hint = hintLily(createLily(0));
    expect(hint.reason).not.toMatch(/最优|必胜/);
    const store: Record<string, string> = {};
    const mem = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    const saved = applyLevelClear(defaultLevelSave(LC_LEVEL_COUNT), 0, 3, 10, LC_LEVEL_COUNT);
    expect(writeLevelSave(LC_SAVE_KEY, saved, mem)).toBe(true);
    expect(loadLevelSave(LC_SAVE_KEY, LC_LEVEL_COUNT, mem).unlocked).toBe(2);
    expect(LC_SAVE_KEY).toBe('lily-cross-save');
  });
});
