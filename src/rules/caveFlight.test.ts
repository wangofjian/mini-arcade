import { describe, expect, it } from 'vitest';
import type { StorageLike } from './progressSave';
import {
  createCfState,
  loadCfSave,
  parseCfSave,
  saveCfBest,
  setCfHolding,
  startCf,
  stepCf,
} from './caveFlight';

function mem(): StorageLike & { data: Record<string, string> } {
  const data: Record<string, string> = {};
  return {
    data,
    getItem(k) { return data[k] ?? null; },
    setItem(k, v) { data[k] = String(v); },
  };
}

describe('直升机穿洞', () => {
  it('损坏存档回退，最佳分可保存', () => {
    expect(parseCfSave(null)).toBeNull();
    const m = mem();
    m.setItem('cave-flight-save', '{bad');
    expect(loadCfSave(m).best).toBe(0);
    saveCfBest(120, m);
    expect(loadCfSave(m).best).toBe(120);
    saveCfBest(80, m);
    expect(loadCfSave(m).best).toBe(120);
  });

  it('按住上升松开下降，撞壁结束', () => {
    let s = startCf(createCfState(10, 3));
    s = setCfHolding(s, true);
    const up = stepCf(s, 0.2);
    expect(up.y).toBeLessThan(s.y);
    s = setCfHolding(up, false);
    const down = stepCf(s, 0.4);
    expect(down.y).toBeGreaterThan(up.y);
    const crash = stepCf({
      ...createCfState(5, 1),
      mode: 'play',
      y: 5,
      vy: -200,
      walls: [{ x: 60, top: 200, gap: 120 }],
    }, 0.05);
    expect(crash.mode).toBe('over');
    expect(crash.best).toBeGreaterThanOrEqual(5);
  });
});
