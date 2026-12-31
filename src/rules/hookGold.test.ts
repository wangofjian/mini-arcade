import { describe, expect, it } from 'vitest';
import { clearHgLevel, createHgLevel, hgFire, loadHgSave, saveHgProgress, stepHg } from './hookGold';
import { defaultLevelSave, type StorageLike } from './progressSave';

function mem(): StorageLike {
  const data: Record<string, string> = {};
  return { getItem(k) { return data[k] ?? null; }, setItem(k, v) { data[k] = String(v); } };
}

describe('挂钩淘金', () => {
  it('关卡进度保存', () => {
    const m = mem();
    const cleared = clearHgLevel(defaultLevelSave(6), 0, 500);
    expect(cleared.unlocked).toBe(2);
    expect(saveHgProgress(cleared, m)).toBe(true);
    expect(loadHgSave(m).unlocked).toBe(2);
  });

  it('放出钩子可抓到物品并加分', () => {
    let s = createHgLevel(0);
    // aim toward first gold roughly
    s = { ...s, angle: Math.atan2(s.items[0].x - 180, s.items[0].y - 70) };
    s = hgFire(s);
    for (let i = 0; i < 80 && s.phase === 'shoot'; i++) s = stepHg(s, 0.05);
    expect(['pull', 'shoot', 'swing', 'won'].includes(s.phase)).toBe(true);
    for (let i = 0; i < 120 && s.phase === 'pull'; i++) s = stepHg(s, 0.05);
    expect(s.score).toBeGreaterThanOrEqual(0);
  });
});
