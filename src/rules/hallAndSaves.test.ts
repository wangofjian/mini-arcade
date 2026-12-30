import { describe, expect, it } from 'vitest';
import { loadHallPrefs, matchesQuery, pushRecent, saveFavorites, toggleFavorite, FAVORITES_KEY } from './hallPrefs';
import { readMatchSave, writeMatchSave } from './matchSave';
import {
  hideBluffOnRestore, hideRoleOnRestore, hideSecretOnRestore, normalizeMiniSportsAfterRestore,
  validateBellSave, validateBluffSave, validateMiniSportsSave, validateMoveCardsSave, validateRolePassSave,
  validateSecretLetterSave, validateShogiSave, validateWordCodeSave,
} from './nineSaves';
import { validateNumberMeldSave } from '../games/numberMeld';
import { createBellMatch } from './bellMatch';
import { createMoveCards } from './moveCards';
import { createShogi } from './shogi';
import { createMiniSports, startEvent } from './miniSports';
import { recommendRoles, revealRole, startRolePass, defaultNames } from './rolePass';
import { createWordCode } from './wordCode';
import { beginView, createBluffPlay } from './bluffPlay';
import { beginTurn, createSecretLetter } from './secretLetter';
import { beginTurn as nmBegin, createNumberMeld } from './numberMeld';

function memStorage(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
    dump: () => Object.fromEntries(m),
  };
}

describe('大厅搜索收藏最近', () => {
  const known = new Set(['shogi', 'number-meld', 'tetris']);
  it('搜索按名称匹配，可与分类无关地过滤', () => {
    expect(matchesQuery({ slug: 'shogi', title: '将棋' }, '将')).toBe(true);
    expect(matchesQuery({ slug: 'shogi', title: '将棋' }, '数字')).toBe(false);
    expect(matchesQuery({ slug: 'number-meld', title: '数字组牌' }, '  ')).toBe(true);
  });
  it('收藏切换与持久化，损坏数据回退为空', () => {
    const st = memStorage();
    let fav = toggleFavorite([], 'shogi');
    fav = toggleFavorite(fav, 'tetris');
    saveFavorites(fav, st);
    expect(loadHallPrefs(known, st).favorites).toEqual(['tetris', 'shogi']);
    expect(toggleFavorite(fav, 'shogi')).toEqual(['tetris']);
    st.setItem(FAVORITES_KEY, '{bad json');
    expect(loadHallPrefs(known, st).favorites).toEqual([]);
    st.setItem(FAVORITES_KEY, JSON.stringify({ v: 1, slugs: ['shogi', 'not-a-game', 3, 'shogi'] }));
    expect(loadHallPrefs(known, st).favorites).toEqual(['shogi']);
  });
  it('最近玩过按时间倒序去重并限长', () => {
    let r: string[] = [];
    for (const s of ['a', 'b', 'c', 'a']) r = pushRecent(r, s, 3);
    expect(r).toEqual(['a', 'c', 'b']);
    r = pushRecent(r, 'd', 3);
    expect(r).toEqual(['d', 'a', 'c']);
  });
});

describe('九款对局存档', () => {
  it('写入读取往返，损坏或版本不符返回 null', () => {
    const st = memStorage();
    const s = createBellMatch('ai', 1, 3);
    expect(writeMatchSave('k', { state: s, mode: 'ai', humans: 2 }, st)).toBe(true);
    expect(readMatchSave('k', validateBellSave, st)?.state.players).toHaveLength(2);
    st.setItem('k', 'not json');
    expect(readMatchSave('k', validateBellSave, st)).toBeNull();
    st.setItem('k', JSON.stringify({ v: 99, data: { state: s, mode: 'ai', humans: 2 } }));
    expect(readMatchSave('k', validateBellSave, st)).toBeNull();
    st.setItem('k', JSON.stringify({ v: 1, data: { state: { ...s, players: 'x' }, mode: 'ai', humans: 2 } }));
    expect(readMatchSave('k', validateBellSave, st)).toBeNull();
  });

  it('各游戏初始状态可通过校验', () => {
    expect(validateMoveCardsSave({ state: createMoveCards(1), history: [], mode: 'ai', level: 'easy' })).not.toBeNull();
    expect(validateShogiSave({ state: createShogi(), history: [createShogi()], mode: 'two', level: 'medium', human: 'b' })).not.toBeNull();
    expect(validateMiniSportsSave({ state: createMiniSports('hotseat', 3, 1), mode: 'hotseat', humans: 3 })).not.toBeNull();
    const rp = startRolePass(defaultNames(6), recommendRoles(6), 1).state!;
    expect(validateRolePassSave({ state: rp, count: 6, names: defaultNames(6), roles: recommendRoles(6), seed: 1 })).not.toBeNull();
    expect(validateWordCodeSave({ state: createWordCode(1, 'red'), starter: 'red' })).not.toBeNull();
    expect(validateWordCodeSave({ state: null, starter: 'blue' })).not.toBeNull();
    expect(validateBluffSave({ state: createBluffPlay('pass', 3, 1), mode: 'pass', humans: 3 })).not.toBeNull();
    expect(validateSecretLetterSave({ state: createSecretLetter('pass', 3, 1), mode: 'pass', humans: 3 })).not.toBeNull();
    expect(validateNumberMeldSave({ state: nmBegin(createNumberMeld('ai', 1, 1)), mode: 'ai', humans: 2 })).not.toBeNull();
  });

  it('非法结构被拒绝', () => {
    expect(validateShogiSave({ state: { ...createShogi(), board: [] }, history: [], mode: 'ai', level: 'easy', human: 'b' })).toBeNull();
    expect(validateMoveCardsSave({ state: { ...createMoveCards(1), turn: 5 }, history: [], mode: 'ai', level: 'easy' })).toBeNull();
    expect(validateRolePassSave({ state: { phase: 'night' }, count: 6, names: [], roles: [], seed: 1 })).toBeNull();
    expect(validateNumberMeldSave({ state: { ...createNumberMeld('ai', 1, 1), pot: [] }, mode: 'ai', humans: 2 })).toBeNull();
  });

  it('恢复时隐藏不该公开的信息', () => {
    const rp = startRolePass(defaultNames(6), recommendRoles(6), 1).state!;
    const revealed = revealRole(rp);
    expect(revealed.phase).toBe('reveal');
    const hidden = hideRoleOnRestore(revealed);
    expect(hidden.phase).toBe('handoff');
    expect(hidden.dealIndex).toBe(revealed.dealIndex);
    expect(hidden.message.includes('身份是')).toBe(false);
    expect(revealed.message.includes('身份是')).toBe(true);

    const bp = beginView({ ...createBluffPlay('pass', 3, 1), phase: 'handoff' });
    expect(hideBluffOnRestore(bp).phase).toBe('handoff');
    const bpAi = createBluffPlay('ai', 1, 1);
    expect(hideBluffOnRestore(bpAi).phase).toBe(bpAi.phase);

    const sl = beginTurn({ ...createSecretLetter('pass', 3, 1), phase: 'handoff' });
    expect(sl.phase).toBe('turn');
    expect(hideSecretOnRestore(sl).phase).toBe('handoff');
  });

  it('迷你运动会恢复时重置进行中的计时', () => {
    const s = startEvent(createMiniSports('hotseat', 2, 2));
    const n = normalizeMiniSportsAfterRestore({ ...s, react: s.react ? { ...s.react, lit: true, startedAt: 12345 } : s.react });
    if (n.react) {
      expect(n.react.lit).toBe(false);
      expect(n.react.startedAt).toBe(0);
    }
    if (n.stopper) expect(n.stopper.running).toBe(false);
  });
});
