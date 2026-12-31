import { describe, expect, it } from 'vitest';
import { createOtState, shootOt, startOt, stepOt, loadOtSave, saveOtBest } from './orbTrack';
import type { StorageLike } from './progressSave';

function mem(): StorageLike {
  const d: Record<string, string> = {};
  return { getItem(k){return d[k]??null;}, setItem(k,v){d[k]=String(v);} };
}

describe('彩珠轨道', () => {
  it('存档与三联消除', () => {
    const m = mem();
    saveOtBest(50, m);
    expect(loadOtSave(m).best).toBe(50);
    let s = startOt(createOtState(0, 0, 5));
    // force three same color near insert
    s = {
      ...s,
      ammo: 1,
      orbs: [
        { id: 1, color: 1, dist: 100 },
        { id: 2, color: 1, dist: 128 },
        { id: 3, color: 2, dist: 160 },
      ],
    };
    s = shootOt(s, 114);
    expect(s.orbs.every((o) => o.color !== 1) || s.orbs.length <= 1).toBe(true);
    expect(s.score).toBeGreaterThan(0);
  });

  it('走到终点失败', () => {
    let s = startOt(createOtState());
    s = { ...s, orbs: [{ id: 1, color: 0, dist: s.pathLen - 5 }], speed: 100 };
    s = stepOt(s, 0.2);
    expect(s.mode).toBe('over');
  });
});
