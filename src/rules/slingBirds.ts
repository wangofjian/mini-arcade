/** 愤怒的小鸟：复用弹射物理，原创小鸟技能与小动物目标。 */
import {
  SP_DT,
  SP_GROUND,
  SP_MAX_PULL,
  SP_SLING,
  SP_WIDTH,
  addBody,
  launchVelocity,
  livingTargets,
  makeBox,
  makeCircle,
  makeWorld,
  previewTrajectory,
  stepWorld,
  worldSettled,
  type SpBody,
  type SpMaterial,
  type SpWorld,
  type TrajPoint,
} from './slingPhysics';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave, type StorageLike } from './progressSave';

export const SBIRD_SAVE_KEY = 'sling-birds-save';
export const SBIRD_LEVEL_COUNT = 8;
export const SBIRD_SETTLE_LIMIT = 7;

export type BirdKind = 'swift' | 'trio' | 'dash' | 'boom';
export const BIRD_KIND_LABEL: Record<BirdKind, string> = {
  swift: '迅羽',
  trio: '分羽',
  dash: '冲羽',
  boom: '爆羽',
};
export const BIRD_KIND_HINT: Record<BirdKind, string> = {
  swift: '基础弹射鸟',
  trio: '飞行中可一分为三',
  dash: '飞行中可向前冲刺',
  boom: '飞行中可爆炸清障',
};
export type SbPhase = 'aim' | 'fly' | 'won' | 'lost';
export type SbBirdMatch = {
  level: number;
  world: SpWorld;
  phase: SbPhase;
  flock: BirdKind[];
  index: number;
  flyTime: number;
  score: number;
  stars: number;
  shotsUsed: number;
  message: string;
  activeIds: number[];
  abilityUsed: boolean;
  traj: TrajPoint[];
};

export function loadSbirdSave(storage?: StorageLike | null): LevelSave {
  return loadLevelSave(SBIRD_SAVE_KEY, SBIRD_LEVEL_COUNT, storage);
}
export function saveSbirdProgress(save: LevelSave, storage?: StorageLike | null) {
  return writeLevelSave(SBIRD_SAVE_KEY, save, storage);
}

function creature(world: SpWorld, x: number, y: number) {
  // ceramic isTarget
  addBody(world, makeCircle(0, x, y, 16, 'ceramic'));
}
function plank(world: SpWorld, x: number, y: number, hw: number, hh: number, mat: SpMaterial) {
  addBody(world, makeBox(0, x, y, hw, hh, mat));
}

type LevelDef = { name: string; hint: string; flock: BirdKind[]; build: (w: SpWorld) => void };

export const SBIRD_LEVELS: LevelDef[] = [
  {
    name: '试飞',
    hint: '向后拉弹弓，打落木架上的小圆兽。',
    flock: ['swift', 'swift', 'swift'],
    build(w) {
      plank(w, 620, SP_GROUND - 18, 50, 18, 'wood');
      creature(w, 620, SP_GROUND - 18 - 18 - 16);
    },
  },
  {
    name: '双层木架',
    hint: '先打掉下层支撑。',
    flock: ['swift', 'swift', 'dash'],
    build(w) {
      plank(w, 580, SP_GROUND - 16, 14, 16, 'wood');
      plank(w, 640, SP_GROUND - 16, 14, 16, 'wood');
      plank(w, 610, SP_GROUND - 40, 55, 10, 'wood');
      plank(w, 590, SP_GROUND - 70, 12, 28, 'wood');
      plank(w, 630, SP_GROUND - 70, 12, 28, 'wood');
      plank(w, 610, SP_GROUND - 108, 50, 10, 'wood');
      creature(w, 610, SP_GROUND - 108 - 10 - 16);
      creature(w, 660, SP_GROUND - 16 - 16);
    },
  },
  {
    name: '玻璃脆塔',
    hint: '玻璃一撞就碎。',
    flock: ['swift', 'boom', 'swift'],
    build(w) {
      plank(w, 640, SP_GROUND - 40, 14, 40, 'glass');
      plank(w, 700, SP_GROUND - 40, 14, 40, 'glass');
      plank(w, 670, SP_GROUND - 90, 50, 12, 'glass');
      creature(w, 670, SP_GROUND - 90 - 12 - 16);
    },
  },
  {
    name: '三分出击',
    hint: '飞行中点一下，迅羽可分成三只。',
    flock: ['trio', 'swift', 'dash'],
    build(w) {
      plank(w, 580, SP_GROUND - 18, 40, 16, 'wood');
      plank(w, 680, SP_GROUND - 18, 40, 16, 'wood');
      plank(w, 780, SP_GROUND - 18, 40, 16, 'wood');
      creature(w, 580, SP_GROUND - 18 - 16);
      creature(w, 680, SP_GROUND - 18 - 16);
      creature(w, 780, SP_GROUND - 18 - 16);
    },
  },
  {
    name: '石门守卫',
    hint: '石头更硬，试试冲刺或爆炸。',
    flock: ['dash', 'boom', 'swift', 'trio'],
    build(w) {
      plank(w, 650, SP_GROUND - 30, 24, 30, 'stone');
      plank(w, 720, SP_GROUND - 30, 24, 30, 'stone');
      plank(w, 685, SP_GROUND - 80, 55, 14, 'wood');
      creature(w, 685, SP_GROUND - 80 - 14 - 16);
      creature(w, 640, SP_GROUND - 18 - 16);
    },
  },
  {
    name: '高低错落',
    hint: '一发解决不了就换技能鸟。',
    flock: ['swift', 'trio', 'dash', 'boom'],
    build(w) {
      plank(w, 560, SP_GROUND - 18, 36, 16, 'wood');
      plank(w, 650, SP_GROUND - 80, 16, 50, 'wood');
      plank(w, 650, SP_GROUND - 140, 50, 12, 'glass');
      plank(w, 760, SP_GROUND - 40, 40, 16, 'stone');
      creature(w, 560, SP_GROUND - 18 - 16);
      creature(w, 650, SP_GROUND - 140 - 12 - 16);
      creature(w, 760, SP_GROUND - 40 - 16);
    },
  },
  {
    name: '堡垒',
    hint: '先拆外围再轰内部。',
    flock: ['boom', 'dash', 'trio', 'swift'],
    build(w) {
      plank(w, 610, SP_GROUND - 18, 12, 18, 'wood');
      plank(w, 750, SP_GROUND - 18, 12, 18, 'wood');
      plank(w, 610, SP_GROUND - 55, 12, 20, 'wood');
      plank(w, 750, SP_GROUND - 55, 12, 20, 'wood');
      plank(w, 680, SP_GROUND - 85, 80, 12, 'stone');
      plank(w, 640, SP_GROUND - 120, 12, 24, 'glass');
      plank(w, 720, SP_GROUND - 120, 12, 24, 'glass');
      plank(w, 680, SP_GROUND - 150, 55, 10, 'wood');
      plank(w, 680, SP_GROUND - 180, 30, 10, 'wood');
      creature(w, 680, SP_GROUND - 180 - 10 - 16);
      creature(w, 640, SP_GROUND - 18 - 16);
      creature(w, 720, SP_GROUND - 18 - 16);
    },
  },
  {
    name: '终局乱阵',
    hint: '四只技能鸟，尽量多星通关。',
    flock: ['trio', 'dash', 'boom', 'swift', 'dash'],
    build(w) {
      plank(w, 560, SP_GROUND - 50, 14, 50, 'glass');
      plank(w, 620, SP_GROUND - 50, 14, 50, 'wood');
      plank(w, 700, SP_GROUND - 40, 30, 40, 'stone');
      plank(w, 780, SP_GROUND - 30, 40, 16, 'wood');
      plank(w, 640, SP_GROUND - 120, 90, 12, 'wood');
      creature(w, 590, SP_GROUND - 50 - 16);
      creature(w, 640, SP_GROUND - 120 - 12 - 16);
      creature(w, 700, SP_GROUND - 40 - 16);
      creature(w, 780, SP_GROUND - 30 - 16);
    },
  },
];

function birdMaterial(kind: BirdKind): SpMaterial {
  if (kind === 'dash') return 'iron';
  if (kind === 'boom') return 'rubber';
  return 'cork';
}

export function createSbirdMatch(levelIndex0: number): SbBirdMatch {
  const lv = SBIRD_LEVELS[Math.max(0, Math.min(SBIRD_LEVEL_COUNT - 1, levelIndex0))];
  const world = makeWorld();
  lv.build(world);
  return {
    level: levelIndex0,
    world,
    phase: 'aim',
    flock: [...lv.flock],
    index: 0,
    flyTime: 0,
    score: 0,
    stars: 0,
    shotsUsed: 0,
    message: lv.hint,
    activeIds: [],
    abilityUsed: false,
    traj: [],
  };
}

export function sbirdAim(m: SbBirdMatch, pullX: number, pullY: number): SbBirdMatch {
  if (m.phase !== 'aim') return m;
  const dx = pullX - SP_SLING.x;
  const dy = pullY - SP_SLING.y;
  const dist = Math.hypot(dx, dy);
  const scale = dist > SP_MAX_PULL ? SP_MAX_PULL / dist : 1;
  const px = SP_SLING.x + dx * scale;
  const py = SP_SLING.y + dy * scale;
  const { vx, vy } = launchVelocity(px - SP_SLING.x, py - SP_SLING.y);
  const traj = previewTrajectory(SP_SLING.x, SP_SLING.y, vx, vy, 1.2);
  return { ...m, traj, message: SBIRD_LEVELS[m.level].name + ' · 松手发射' };
}

export function sbirdLaunch(m: SbBirdMatch, pullX: number, pullY: number): SbBirdMatch {
  if (m.phase !== 'aim' || m.index >= m.flock.length) return m;
  const dx = pullX - SP_SLING.x;
  const dy = pullY - SP_SLING.y;
  const dist = Math.hypot(dx, dy) || 1;
  const scale = dist > SP_MAX_PULL ? SP_MAX_PULL / dist : 1;
  const px = SP_SLING.x + dx * scale;
  const py = SP_SLING.y + dy * scale;
  const { vx, vy } = launchVelocity(px - SP_SLING.x, py - SP_SLING.y);
  const kind = m.flock[m.index];
  const body = addBody(m.world, makeCircle(0, SP_SLING.x, SP_SLING.y, 14, birdMaterial(kind), true));
  body.vx = vx;
  body.vy = vy;
  body.frozen = false;
  return {
    ...m,
    phase: 'fly',
    flyTime: 0,
    shotsUsed: m.shotsUsed + 1,
    activeIds: [body.id],
    abilityUsed: false,
    traj: [],
    message: kind === 'swift' ? '飞出去了' : '飞行中再点一下可发动技能',
  };
}

export function sbirdAbility(m: SbBirdMatch): SbBirdMatch {
  if (m.phase !== 'fly' || m.abilityUsed || !m.activeIds.length) return m;
  const kind = m.flock[m.index];
  const world = m.world;
  const main = world.bodies.find((b) => b.id === m.activeIds[0] && !b.destroyed);
  if (!main) return { ...m, abilityUsed: true };
  if (kind === 'swift') return { ...m, abilityUsed: true, message: '迅羽没有额外技能' };
  if (kind === 'dash') {
    const sp = Math.hypot(main.vx, main.vy) || 1;
    main.vx = (main.vx / sp) * 1400;
    main.vy = (main.vy / sp) * 1400;
    return { ...m, abilityUsed: true, message: '冲刺！' };
  }
  if (kind === 'trio') {
    const ids = [...m.activeIds];
    for (const ang of [-0.35, 0.35]) {
      const b = addBody(world, makeCircle(0, main.x, main.y, 12, 'cork', true));
      const sp = Math.hypot(main.vx, main.vy) || 800;
      b.vx = Math.cos(Math.atan2(main.vy, main.vx) + ang) * sp;
      b.vy = Math.sin(Math.atan2(main.vy, main.vx) + ang) * sp;
      ids.push(b.id);
    }
    return { ...m, activeIds: ids, abilityUsed: true, message: '一分为三！' };
  }
  if (kind === 'boom') {
    for (const b of world.bodies) {
      if (b.destroyed || b.static) continue;
      const d = Math.hypot(b.x - main.x, b.y - main.y);
      if (d < 90 && d > 0) {
        const force = (90 - d) * 18;
        b.vx += ((b.x - main.x) / d) * force;
        b.vy += ((b.y - main.y) / d) * force;
        b.hp -= 40;
        if (b.hp <= 0) b.destroyed = true;
        b.asleep = false;
      }
    }
    main.destroyed = true;
    return { ...m, abilityUsed: true, message: '爆炸！' };
  }
  return m;
}

export function stepSbird(m: SbBirdMatch, dt: number): SbBirdMatch {
  if (m.phase !== 'fly') return m;
  let flyTime = m.flyTime;
  const steps = Math.max(1, Math.round(dt / SP_DT));
  for (let i = 0; i < steps; i++) {
    stepWorld(m.world, SP_DT);
    flyTime += SP_DT;
  }
  const targets = livingTargets(m.world);
  if (!targets.length) {
    const left = m.flock.length - m.index - 1;
    const stars = left >= 2 ? 3 : left >= 1 ? 2 : 1;
    return {
      ...m,
      flyTime,
      phase: 'won',
      stars,
      score: 300 + left * 150 + stars * 50,
      message: '小圆兽全部倒下！' + stars + ' 星',
    };
  }
  const projectilesAlive = m.world.bodies.some((b) => m.activeIds.includes(b.id) && !b.destroyed && !b.asleep);
  if (flyTime > 1.2 && worldSettled(m.world) && !projectilesAlive) {
    if (m.index + 1 >= m.flock.length) {
      return { ...m, flyTime, phase: 'lost', stars: 0, message: '还剩 ' + targets.length + ' 只，再试一次' };
    }
    return {
      ...m,
      flyTime: 0,
      phase: 'aim',
      index: m.index + 1,
      activeIds: [],
      abilityUsed: false,
      message: '换下一只：' + BIRD_KIND_LABEL[m.flock[m.index + 1]],
    };
  }
  if (flyTime > SBIRD_SETTLE_LIMIT) {
    if (m.index + 1 >= m.flock.length) {
      return { ...m, flyTime, phase: livingTargets(m.world).length ? 'lost' : 'won', message: '时间到' };
    }
    return { ...m, flyTime: 0, phase: 'aim', index: m.index + 1, activeIds: [], abilityUsed: false };
  }
  return { ...m, flyTime };
}

export function clearSbirdLevel(save: LevelSave, levelIndex0: number, stars: number, score: number): LevelSave {
  return applyLevelClear(save, levelIndex0, stars, score, SBIRD_LEVEL_COUNT);
}

export { SP_SLING, SP_WIDTH, SP_GROUND, livingTargets };
export type { SpBody, TrajPoint };
