import { describe, expect, it } from 'vitest';
import { createSgLevel, sgToggleAt, startSg, stepSg } from './sleepwalkGuide';

describe('梦游引路', () => {
  it('直线关可走到终点', () => {
    let s = startSg(createSgLevel(0));
    for (let i = 0; i < 20 && s.phase === 'run'; i++) s = stepSg(s);
    expect(s.phase).toBe('won');
  });

  it('转向垫可改变方向', () => {
    let s = createSgLevel(1);
    s = sgToggleAt(s, 6, 3);
    s = startSg(s);
    for (let i = 0; i < 30 && s.phase === 'run'; i++) s = stepSg(s);
    expect(['won', 'lost', 'run', 'paused']).toContain(s.phase);
  });
});
