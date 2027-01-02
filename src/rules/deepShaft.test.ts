import { describe, expect, it } from 'vitest';
import type { StorageLike } from './progressSave';
import { createDsState, loadDsSave, parseDsSave, saveDsBest, setDsInput, startDs, stepDs } from './deepShaft';

function mem(): StorageLike {
  const data: Record<string, string> = {};
  return { getItem(k) { return data[k] ?? null; }, setItem(k, v) { data[k] = String(v); } };
}

describe('是男人就下100层', () => {
  it('存档与基本下落', () => {
    expect(parseDsSave({})).toBeNull();
    const m = mem();
    saveDsBest(12, m);
    expect(loadDsSave(m).best).toBe(12);
    let s = startDs(createDsState(0, 2));
    s = setDsInput(s, false, true);
    const n = stepDs(s, 0.05);
    expect(n.x).toBeGreaterThan(s.x);
    expect(n.mode).toBe('play');
  });

  it('踩刺板结束', () => {
    let s = startDs(createDsState(0, 1));
    s = {
      ...s,
      y: 100,
      vy: 50,
      x: 40,
      plats: [{ id: 1, x: 30, y: 130, w: 80, kind: 'spike' }],
    };
    s = stepDs(s, 0.05);
    expect(s.mode).toBe('over');
  });
});
