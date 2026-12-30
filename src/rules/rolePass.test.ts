import { describe, expect, it } from 'vitest';
import {
  advanceNight, eliminate, goVote, hideAndPass, nightOrderList, recommendRoles, revealRole,
  startRolePass, validateRoles,
} from './rolePass';

describe('传手机发身份', () => {
  it('校验人数与狼人不超额', () => {
    expect(validateRoles(3, recommendRoles(3))).toMatch(/4 到 10/);
    expect(validateRoles(6, ['wolf', 'wolf', 'wolf', 'villager', 'villager', 'seer'])).toMatch(/狼人/);
    expect(validateRoles(6, recommendRoles(6))).toBeNull();
  });

  it('推荐配置随人数增加特殊身份', () => {
    expect(recommendRoles(4).filter((r) => r === 'wolf')).toHaveLength(1);
    expect(recommendRoles(6)).toContain('seer');
    expect(recommendRoles(6)).toContain('guard');
    expect(recommendRoles(8)).toContain('hunter');
    expect(recommendRoles(9).filter((r) => r === 'wolf')).toHaveLength(3);
  });

  it('发身份、夜晚提示、投票淘汰与胜负', () => {
    const names = ['甲', '乙', '丙', '丁', '戊', '己'];
    const roles = ['wolf', 'wolf', 'seer', 'guard', 'villager', 'villager'] as const;
    const started = startRolePass([...names], [...roles], 42);
    expect(started.state).toBeTruthy();
    let s = started.state!;
    expect(s.phase).toBe('handoff');
    for (let i = 0; i < 6; i++) {
      s = revealRole(s);
      expect(s.phase).toBe('reveal');
      s = hideAndPass(s);
    }
    expect(s.phase).toBe('night');
    expect(nightOrderList(s.players)).toEqual(['seer', 'wolf', 'guard']);
    s = advanceNight(s);
    s = advanceNight(s);
    s = advanceNight(s);
    expect(s.phase).toBe('day');
    s = goVote(s);
    const wolfIdx = s.players.findIndex((p) => p.role === 'wolf' && p.alive);
    s = eliminate(s, wolfIdx);
    expect(s.players[wolfIdx].alive).toBe(false);
    // 再淘汰另一名狼
    s = { ...s, phase: 'vote' };
    const wolf2 = s.players.findIndex((p) => p.role === 'wolf' && p.alive);
    s = eliminate(s, wolf2);
    expect(s.winner).toBe('good');
    expect(s.phase).toBe('over');
  });

  it('狼人数量达到好人则狼人胜', () => {
    const started = startRolePass(['A', 'B', 'C', 'D'], ['wolf', 'villager', 'villager', 'seer'], 7);
    let s = started.state!;
    for (let i = 0; i < 4; i++) s = hideAndPass(revealRole(s));
    s = goVote({ ...s, phase: 'day' });
    const good = s.players.findIndex((p) => p.role === 'villager');
    s = eliminate(s, good);
    s = { ...s, phase: 'vote' };
    const good2 = s.players.findIndex((p) => p.alive && p.role !== 'wolf');
    s = eliminate(s, good2);
    expect(s.winner).toBe('wolf');
  });
});
