/** 闪客快打：横版近战，打倒一波波敌人过关。 */
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave, type StorageLike } from './progressSave';

export const SB_SAVE_KEY = 'stick-brawl-save';
export const SB_LEVEL_COUNT = 5;
export const SB_W = 480;
export const SB_H = 270;

export type SbEntity = {
  id: number;
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  attackT: number;
  stunT: number;
  kind: 'player' | 'enemy';
};
export type SbPhase = 'ready' | 'play' | 'won' | 'lost' | 'paused';
export type SbState = {
  level: number;
  phase: SbPhase;
  player: SbEntity;
  enemies: SbEntity[];
  wave: number;
  waves: number;
  t: number;
  left: boolean;
  right: boolean;
  jump: boolean;
  attack: boolean;
  onGround: boolean;
  message: string;
};

const LEVEL_WAVES = [2, 3, 3, 4, 5];

export function loadSbSave(storage?: StorageLike | null): LevelSave {
  return loadLevelSave(SB_SAVE_KEY, SB_LEVEL_COUNT, storage);
}
export function saveSbProgress(save: LevelSave, storage?: StorageLike | null) {
  return writeLevelSave(SB_SAVE_KEY, save, storage);
}

export function createSbLevel(levelIndex0: number): SbState {
  const waves = LEVEL_WAVES[Math.max(0, Math.min(SB_LEVEL_COUNT - 1, levelIndex0))];
  return {
    level: levelIndex0,
    phase: 'ready',
    player: { id: 1, x: 80, y: 190, vx: 0, hp: 5, maxHp: 5, facing: 1, attackT: 0, stunT: 0, kind: 'player' },
    enemies: [],
    wave: 0,
    waves,
    t: 0,
    left: false,
    right: false,
    jump: false,
    attack: false,
    onGround: true,
    message: '第 ' + (levelIndex0 + 1) + ' 关：打倒全部来敌。',
  };
}

function spawnWave(s: SbState): SbState {
  const n = 1 + Math.min(3, s.wave);
  const enemies: SbEntity[] = [];
  for (let i = 0; i < n; i++) {
    enemies.push({
      id: 100 + s.wave * 10 + i,
      x: 360 + i * 40,
      y: 190,
      vx: 0,
      hp: 2 + Math.floor(s.level / 2),
      maxHp: 2 + Math.floor(s.level / 2),
      facing: -1,
      attackT: 0,
      stunT: 0,
      kind: 'enemy',
    });
  }
  return { ...s, enemies, wave: s.wave + 1, message: '第 ' + s.wave + ' / ' + s.waves + ' 波' };
}

export function startSb(s: SbState): SbState {
  if (s.phase === 'ready' || s.phase === 'lost' || s.phase === 'won') {
    const base = s.phase === 'ready' ? s : createSbLevel(s.level);
    return spawnWave({ ...base, phase: 'play' });
  }
  return s;
}

export function setSbInput(s: SbState, left: boolean, right: boolean, jump: boolean, attack: boolean): SbState {
  return { ...s, left, right, jump, attack };
}

export function toggleSbPause(s: SbState): SbState {
  if (s.phase === 'play') return { ...s, phase: 'paused' };
  if (s.phase === 'paused') return { ...s, phase: 'play' };
  return s;
}

export function stepSb(s: SbState, dt: number): SbState {
  if (s.phase !== 'play') return { ...s, t: s.t + dt };
  let p = { ...s.player };
  let onGround = s.onGround;
  let ax = 0;
  if (s.left) { ax -= 1; p.facing = -1; }
  if (s.right) { ax += 1; p.facing = 1; }
  p.vx = ax * 160;
  p.x = Math.max(20, Math.min(SB_W - 20, p.x + p.vx * dt));
  if (!onGround) p.y += 420 * dt;
  else if (s.jump) { onGround = false; p.y -= 1; p.vx = p.vx; (p as SbEntity & { _jy?: number })._jy = -280; }
  // simple jump via vy stored in stunT misuse? use separate - keep ground stick for lite: jump pops
  if (!onGround) {
    // fall back to ground
    if (p.y >= 190) { p.y = 190; onGround = true; }
  } else if (s.jump) {
    onGround = false;
    p.y = 150;
  }
  if (!onGround && p.y < 190) p.y = Math.min(190, p.y + 300 * dt);
  if (p.y >= 190) { p.y = 190; onGround = true; }

  p.attackT = Math.max(0, p.attackT - dt);
  p.stunT = Math.max(0, p.stunT - dt);
  if (s.attack && p.attackT <= 0 && p.stunT <= 0) p.attackT = 0.28;

  let enemies = s.enemies.map((e) => ({ ...e }));
  // player hit
  if (p.attackT > 0.15) {
    const hx = p.x + p.facing * 28;
    enemies = enemies.map((e) => {
      if (e.stunT > 0) return e;
      if (Math.abs(e.x - hx) < 24 && Math.abs(e.y - p.y) < 30) {
        return { ...e, hp: e.hp - 1, stunT: 0.35, x: e.x + p.facing * 18 };
      }
      return e;
    });
  }
  // enemy AI
  enemies = enemies.map((e) => {
    if (e.hp <= 0) return e;
    e = { ...e, attackT: Math.max(0, e.attackT - dt), stunT: Math.max(0, e.stunT - dt) };
    if (e.stunT > 0) return e;
    const dir = Math.sign(p.x - e.x) as 1 | -1;
    e.facing = dir || e.facing;
    e.x += dir * (70 + s.level * 8) * dt;
    if (Math.abs(e.x - p.x) < 26 && e.attackT <= 0) {
      e.attackT = 0.8;
      if (p.attackT <= 0.1) {
        p = { ...p, hp: p.hp - 1, stunT: 0.25, x: p.x - dir * 14 };
      }
    }
    return e;
  }).filter((e) => e.hp > 0);

  if (p.hp <= 0) return { ...s, player: p, enemies, onGround, phase: 'lost', message: '你被打倒了' };
  if (!enemies.length) {
    if (s.wave >= s.waves) {
      return { ...s, player: p, enemies, onGround, phase: 'won', message: '过关！' };
    }
    return spawnWave({ ...s, player: p, enemies, onGround, phase: 'play' });
  }
  return { ...s, player: p, enemies, onGround, t: s.t + dt };
}

export function clearSbLevel(save: LevelSave, levelIndex0: number): LevelSave {
  return applyLevelClear(save, levelIndex0, 3, 100, SB_LEVEL_COUNT);
}
