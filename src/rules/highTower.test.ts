import { describe, expect, it } from 'vitest';
import type { StorageLike } from './progressSave';
import { createHtState, loadHtSave, parseHtSave, saveHtBest, setHtInput, startHt, stepHt } from './highTower';

function mem(): StorageLike {
  const data: Record<string, string> = {};
  return { getItem(k) { return data[k] ?? null; }, setItem(k, v) { data[k] = String(v); } };
}

describe('是男人就上100层', () => {
  it('存档与跳跃上升', () => {
    expect(parseHtSave(null)).toBeNull();
    const m = mem();
    saveHtBest(9, m);
    expect(loadHtSave(m).best).toBe(9);
    let s = startHt(createHtState(0, 4));
    s = setHtInput(s, false, false, true);
    s = stepHt(s, 0.02);
    expect(s.vy).toBeLessThan(0);
    expect(s.mode).toBe('play');
  });
});
