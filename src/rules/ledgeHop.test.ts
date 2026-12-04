import { describe, expect, it } from 'vitest';
import {
  applyLevelClear,
  defaultLevelSave,
  loadLevelSave,
  writeLevelSave,
} from './progressSave';
import {
  JUMP_V,
  LH_LEVELS,
  LH_LEVEL_COUNT,
  LH_SAVE_KEY,
  createLedge,
  hintLedge,
  starsForLedge,
  stepLedge,
  type LedgeInput,
  type LedgePlayer,
  type MovingPlat,
} from './ledgeHop';

function run(
  levelIndex: number,
  choose: (p: LedgePlayer, movers: MovingPlat[]) => LedgeInput,
  seconds = 20,
) {
  const level = LH_LEVELS[levelIndex];
  let { player, movers } = createLedge(levelIndex);
  const dt = 1 / 60;
  for (let i = 0; i < seconds / dt && player.alive && !player.won; i++) {
    const out = stepLedge(player, level, movers, choose(player, movers), dt);
    player = out.player;
    movers = out.movers;
  }
  return player;
}

describe('短平台跳跃', () => {
  it('四段短关，站着不动到不了第一关终点', () => {
    expect(LH_LEVELS).toHaveLength(LH_LEVEL_COUNT);
    const idle = run(0, () => ({ left: false, right: false, jump: false }), 6);
    expect(idle.won).toBe(false);
    expect(idle.alive).toBe(true);
  });

  it('第一关走到缺口再跳可以过关', () => {
    const win = run(0, (p) => {
      const edge = p.x >= 240 && p.x <= 290;
      return { left: false, right: true, jump: edge && p.onGround };
    }, 12);
    expect(win.alive).toBe(true);
    expect(win.won).toBe(true);
    expect(starsForLedge(LH_LEVELS[0], win)).toBeGreaterThan(0);
  });

  it('第二关踩到尖刺会失败；不跳会掉进第一关缺口', () => {
    const spike = run(1, (p) => ({ left: false, right: true, jump: false }), 8);
    expect(spike.alive).toBe(false);
    expect(spike.fail).toBe('spike');
    const fall = run(0, (p) => ({ left: false, right: p.x < 320, jump: false }), 8);
    expect(fall.alive).toBe(false);
    expect(fall.fail).toBe('fall');
    expect(JUMP_V).toBeGreaterThan(0);
  });

  it('提示不称最优；存档键可用', () => {
    const { player } = createLedge(0);
    const hint = hintLedge(LH_LEVELS[0], player);
    expect(hint.reason).not.toMatch(/最优|必胜/);
    const store: Record<string, string> = {};
    const mem = { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } };
    const saved = applyLevelClear(defaultLevelSave(LH_LEVEL_COUNT), 0, 3, 100, LH_LEVEL_COUNT);
    expect(writeLevelSave(LH_SAVE_KEY, saved, mem)).toBe(true);
    expect(loadLevelSave(LH_SAVE_KEY, LH_LEVEL_COUNT, mem).unlocked).toBe(2);
    expect(LH_SAVE_KEY).toBe('ledge-hop-save');
  });
});
