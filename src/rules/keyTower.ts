/** 钥匙高塔：轻量魔塔，多层格子走步打怪捡钥匙上楼。 */
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave, type StorageLike } from './progressSave';

export const KT_SAVE_KEY = 'key-tower-save';
export const KT_LEVEL_COUNT = 1;
export const KT_FLOORS = 8;
export const KT_N = 9;

export type KtTile = 'floor' | 'wall' | 'doorY' | 'doorB' | 'doorR' | 'stairs' | 'enemy' | 'item' | 'start';
export type KtItem = 'keyY' | 'keyB' | 'keyR' | 'potion' | 'atk' | 'def';
export type KtEnemy = { hp: number; atk: number; def: number; name: string };
export type KtCell = { tile: KtTile; enemy?: KtEnemy; item?: KtItem };
export type KtHero = { hp: number; atk: number; def: number; keyY: number; keyB: number; keyR: number; x: number; y: number; floor: number };
export type KtPhase = 'play' | 'won' | 'lost' | 'paused';
export type KtState = {
  phase: KtPhase;
  floors: KtCell[][][];
  hero: KtHero;
  message: string;
  log: string[];
};

export function loadKtSave(storage?: StorageLike | null): LevelSave {
  return loadLevelSave(KT_SAVE_KEY, KT_FLOORS, storage);
}
export function saveKtProgress(save: LevelSave, storage?: StorageLike | null) {
  return writeLevelSave(KT_SAVE_KEY, save, storage);
}

function cell(tile: KtTile, extra?: Partial<KtCell>): KtCell { return { tile, ...extra }; }

const ITEM_LABEL: Record<KtItem, string> = {
  keyY: '黄钥匙', keyB: '蓝钥匙', keyR: '红钥匙', potion: '血瓶', atk: '攻击宝石', def: '防御宝石',
};

function makeFloor(floor: number): KtCell[][] {
  const n = KT_N;
  const g: KtCell[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => cell('wall')));
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) g[y][x] = cell('floor');
  if (floor === 0) {
    g[7][1] = cell('start');
    g[1][7] = cell('stairs');
    g[5][3] = cell('enemy', { enemy: { hp: 40, atk: 8, def: 2, name: '绿史莱姆' } });
    g[3][5] = cell('item', { item: 'keyY' });
    g[2][7] = cell('doorY');
    g[4][1] = cell('item', { item: 'potion' });
  } else if (floor === 1) {
    g[7][1] = cell('floor');
    g[1][7] = cell('stairs');
    g[6][2] = cell('enemy', { enemy: { hp: 60, atk: 12, def: 4, name: '红史莱姆' } });
    g[4][4] = cell('enemy', { enemy: { hp: 50, atk: 10, def: 3, name: '蝙蝠' } });
    g[2][2] = cell('item', { item: 'keyB' });
    g[2][6] = cell('doorB');
    g[5][5] = cell('item', { item: 'atk' });
    g[3][1] = cell('item', { item: 'potion' });
  } else if (floor === 2) {
    g[7][1] = cell('floor');
    g[1][7] = cell('stairs');
    g[5][5] = cell('enemy', { enemy: { hp: 90, atk: 16, def: 6, name: '骷髅' } });
    g[3][3] = cell('item', { item: 'keyR' });
    g[2][7] = cell('doorR');
    g[6][6] = cell('item', { item: 'def' });
    g[4][2] = cell('doorY');
    g[4][1] = cell('item', { item: 'keyY' });
  } else if (floor === 3) {
    g[7][1] = cell('floor');
    g[1][7] = cell('stairs');
    g[4][4] = cell('enemy', { enemy: { hp: 120, atk: 20, def: 8, name: '军官' } });
    g[2][3] = cell('item', { item: 'potion' });
    g[2][5] = cell('item', { item: 'atk' });
    g[6][3] = cell('doorB');
    g[6][2] = cell('item', { item: 'keyB' });
  } else if (floor === 4) {
    g[7][1] = cell('floor');
    g[1][7] = cell('stairs');
    g[4][4] = cell('enemy', { enemy: { hp: 140, atk: 22, def: 9, name: '石像守卫' } });
    g[3][2] = cell('item', { item: 'keyY' });
    g[3][6] = cell('doorY');
    g[5][5] = cell('item', { item: 'potion' });
    g[2][4] = cell('item', { item: 'def' });
  } else if (floor === 5) {
    g[7][1] = cell('floor');
    g[1][7] = cell('stairs');
    g[6][4] = cell('enemy', { enemy: { hp: 150, atk: 24, def: 10, name: '魔法师' } });
    g[4][2] = cell('enemy', { enemy: { hp: 110, atk: 18, def: 7, name: '幽灵' } });
    g[2][2] = cell('item', { item: 'keyB' });
    g[2][6] = cell('doorB');
    g[5][6] = cell('item', { item: 'atk' });
    g[3][4] = cell('item', { item: 'potion' });
  } else if (floor === 6) {
    g[7][1] = cell('floor');
    g[1][7] = cell('stairs');
    g[5][3] = cell('enemy', { enemy: { hp: 170, atk: 26, def: 11, name: '双刀武士' } });
    g[3][5] = cell('enemy', { enemy: { hp: 130, atk: 20, def: 8, name: '铁盔兵' } });
    g[2][3] = cell('item', { item: 'keyR' });
    g[2][7] = cell('doorR');
    g[6][6] = cell('item', { item: 'potion' });
    g[4][1] = cell('item', { item: 'def' });
    g[6][2] = cell('doorY');
    g[6][1] = cell('item', { item: 'keyY' });
  } else {
    g[7][1] = cell('floor');
    g[4][4] = cell('enemy', { enemy: { hp: 220, atk: 30, def: 12, name: '塔主' } });
    g[1][7] = cell('stairs');
    g[3][4] = cell('item', { item: 'potion' });
    g[5][4] = cell('doorR');
    g[5][3] = cell('item', { item: 'keyR' });
    g[2][2] = cell('item', { item: 'atk' });
    g[6][6] = cell('item', { item: 'def' });
  }
  return g;
}

export function createKtState(): KtState {
  const floors = Array.from({ length: KT_FLOORS }, (_, i) => makeFloor(i));
  return {
    phase: 'play',
    floors,
    hero: { hp: 100, atk: 10, def: 5, keyY: 0, keyB: 0, keyR: 0, x: 1, y: 7, floor: 0 },
    message: '探索八层高塔，捡钥匙、开门、上楼。',
    log: ['进入第 1 层'],
  };
}

function fight(hero: KtHero, enemy: KtEnemy): { hero: KtHero; ok: boolean; log: string } {
  let eHp = enemy.hp;
  let hHp = hero.hp;
  const dmgToE = Math.max(1, hero.atk - enemy.def);
  const dmgToH = Math.max(0, enemy.atk - hero.def);
  if (dmgToE <= 0) return { hero, ok: false, log: '打不过 ' + enemy.name };
  while (eHp > 0 && hHp > 0) {
    eHp -= dmgToE;
    if (eHp <= 0) break;
    hHp -= dmgToH;
  }
  if (hHp <= 0) return { hero: { ...hero, hp: 0 }, ok: false, log: '被 ' + enemy.name + ' 击败' };
  return { hero: { ...hero, hp: hHp }, ok: true, log: '击败 ' + enemy.name + '，剩余 HP ' + hHp };
}

export function ktMove(s: KtState, dx: number, dy: number): KtState {
  if (s.phase !== 'play') return s;
  const nx = s.hero.x + dx;
  const ny = s.hero.y + dy;
  const floor = s.floors[s.hero.floor];
  if (ny < 0 || nx < 0 || ny >= KT_N || nx >= KT_N) return s;
  const target = floor[ny][nx];
  if (target.tile === 'wall') return s;
  let hero = { ...s.hero };
  let floors: KtCell[][][] = s.floors.map((f) => f.map((row) => row.map((c) => ({ ...c, enemy: c.enemy ? { ...c.enemy } : undefined, item: c.item }))));
  let log = s.log.slice(-8);
  let message = s.message;
  let phase: KtPhase = s.phase;

  const openDoor = (key: 'keyY' | 'keyB' | 'keyR', _tile: KtTile) => {
    if (hero[key] <= 0) { message = '缺少钥匙'; return false; }
    hero = { ...hero, [key]: hero[key] - 1 };
    floors[hero.floor][ny][nx] = cell('floor');
    log = [...log, '打开了门'];
    return true;
  };

  if (target.tile === 'doorY' && !openDoor('keyY', 'doorY')) return { ...s, message, log };
  if (target.tile === 'doorB' && !openDoor('keyB', 'doorB')) return { ...s, message, log };
  if (target.tile === 'doorR' && !openDoor('keyR', 'doorR')) return { ...s, message, log };

  const now = floors[hero.floor][ny][nx];
  if (now.tile === 'enemy' && now.enemy) {
    const res = fight(hero, now.enemy);
    log = [...log, res.log];
    hero = res.hero;
    if (!res.ok) {
      phase = 'lost';
      message = res.log;
      return { ...s, hero, floors, log, message, phase };
    }
    floors[hero.floor][ny][nx] = cell('floor');
  }

  const cellNow = floors[hero.floor][ny][nx];
  if (cellNow.tile === 'item' && cellNow.item) {
    const it = cellNow.item;
    if (it === 'keyY') hero = { ...hero, keyY: hero.keyY + 1 };
    if (it === 'keyB') hero = { ...hero, keyB: hero.keyB + 1 };
    if (it === 'keyR') hero = { ...hero, keyR: hero.keyR + 1 };
    if (it === 'potion') hero = { ...hero, hp: hero.hp + 40 };
    if (it === 'atk') hero = { ...hero, atk: hero.atk + 3 };
    if (it === 'def') hero = { ...hero, def: hero.def + 2 };
    log = [...log, '获得 ' + ITEM_LABEL[it]];
    floors[hero.floor][ny][nx] = cell('floor');
  }

  if (cellNow.tile === 'stairs' || floors[hero.floor][ny][nx].tile === 'stairs') {
    if (hero.floor >= KT_FLOORS - 1) {
      hero = { ...hero, x: nx, y: ny };
      return { ...s, hero, floors, log: [...log, '通关！'], message: '你登顶了八层高塔！', phase: 'won' };
    }
    hero = { ...hero, floor: hero.floor + 1, x: 1, y: 7 };
    log = [...log, '登上第 ' + (hero.floor + 1) + ' 层'];
    message = '第 ' + (hero.floor + 1) + ' 层';
    return { ...s, hero, floors, log, message, phase };
  }

  hero = { ...hero, x: nx, y: ny };
  return { ...s, hero, floors, log, message, phase };
}

export function clearKt(save: LevelSave): LevelSave {
  return applyLevelClear(save, KT_FLOORS - 1, 3, 100, KT_FLOORS);
}
