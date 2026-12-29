import { describe, expect, it } from 'vitest';
import {
  allPlacements, canPlace, downCount, emptyShots, hintPlaneCell, pIdx, planeCells, randomPlanes, shoot, shotStats,
  type PlaneDir,
} from './planeStrike';

describe('炸飞机', () => {
  it('每架飞机 10 格，四个朝向形状正确', () => {
    for (let d = 0; d < 4; d++) {
      const cells = planeCells({ head: pIdx(4, 4), dir: d as PlaneDir })!;
      expect(cells).toHaveLength(10);
      expect(new Set(cells).size).toBe(10);
      expect(cells[0]).toBe(pIdx(4, 4));
    }
    const up = planeCells({ head: pIdx(0, 4), dir: 0 })!;
    expect(up).toContain(pIdx(1, 2));
    expect(up).toContain(pIdx(1, 6));
    expect(up).toContain(pIdx(3, 3));
    expect(up).toContain(pIdx(3, 5));
    expect(planeCells({ head: pIdx(0, 0), dir: 0 })).toBeNull();
    expect(allPlacements().length).toBeGreaterThan(100);
  });

  it('不能重叠，随机布阵 3 架互不重叠', () => {
    let seed = 7;
    const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    for (let k = 0; k < 30; k++) {
      const planes = randomPlanes(rand);
      expect(planes).toHaveLength(3);
      const all = planes.flatMap((p) => planeCells(p)!);
      expect(new Set(all).size).toBe(30);
    }
    const p = { head: pIdx(0, 4), dir: 0 as PlaneDir };
    expect(canPlace([p], { head: pIdx(1, 4), dir: 0 })).toBe(false);
  });

  it('开炮反馈空、伤、沉，重复点击不计数', () => {
    const planes = [{ head: pIdx(0, 4), dir: 0 as PlaneDir }];
    let shots = emptyShots();
    let r = shoot(planes, shots, pIdx(9, 9));
    expect(r.result).toBe('miss');
    shots = r.shots;
    r = shoot(planes, shots, pIdx(1, 2));
    expect(r.result).toBe('hit');
    shots = r.shots;
    r = shoot(planes, shots, pIdx(0, 4));
    expect(r.result).toBe('down');
    shots = r.shots;
    expect(downCount(shots)).toBe(1);
    expect(shoot(planes, shots, pIdx(0, 4)).already).toBe(true);
    const st = shotStats(shots);
    expect(st.shots).toBe(3);
    expect(st.hits).toBe(2);
    expect(st.accuracy).toBe(67);
  });

  it('提示给出未探格，且不会是已知空格', () => {
    let shots = emptyShots();
    shots = shots.map((s, i) => (i % 3 === 0 ? 'miss' : s));
    const h = hintPlaneCell(shots);
    expect(h.cell).not.toBeNull();
    expect(shots[h.cell!]).toBeNull();
    expect(h.reason).toContain('不会代点');
  });
});
