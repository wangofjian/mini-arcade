import { describe, expect, it } from 'vitest';
import {
  createMiniSports, lightReact, pressReact, rollHighLow, startEvent, startStopper, stopStopper,
} from './miniSports';

describe('胡闹运动会', () => {
  it('三项目乱序，支持人机与同机', () => {
    const s = createMiniSports('hotseat', 3, 10);
    expect(s.players).toHaveLength(3);
    expect(s.eventOrder).toHaveLength(3);
    expect(new Set(s.eventOrder).size).toBe(3);
  });

  it('反应灯：抢跑无效，灯亮后第一人得分', () => {
    let s = createMiniSports('ai', 1, 1);
    // 强制项目为 react
    s = { ...s, eventOrder: ['react', 'highlow', 'stopper'] };
    s = startEvent(s);
    s = pressReact(s, 0, 1000);
    expect(s.react?.falseStart).toContain(0);
    s = { ...s, react: { ...s.react!, falseStart: [] } };
    s = lightReact(s, 2000);
    s = pressReact(s, 0, 2100);
    expect(s.players[0].score).toBe(2);
    expect(s.phase).toBe('eventResult');
  });

  it('比大小掷骰计分', () => {
    let s = createMiniSports('ai', 1, 2);
    s = { ...s, eventOrder: ['highlow', 'react', 'stopper'], eventIndex: 0 };
    s = startEvent(s);
    s = rollHighLow(s, 0);
    s = rollHighLow(s, 1);
    expect(s.phase).toBe('eventResult');
    expect(s.players.some((p) => p.score > 0)).toBe(true);
  });

  it('停表手按停', () => {
    let s = createMiniSports('hotseat', 2, 3);
    s = { ...s, eventOrder: ['stopper', 'react', 'highlow'] };
    s = startEvent(s);
    s = startStopper(s, 1000);
    s = stopStopper(s, 1000 + s.stopper!.target);
    s = stopStopper(s, 1000 + s.stopper!.target + 500);
    expect(s.phase).toBe('eventResult');
  });
});
