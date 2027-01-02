import { describe, expect, it } from 'vitest';
import {
  MC_DECK_META,
  MC_STORAGE_KEY,
  attackWithMinion,
  createMcMatch,
  endMcTurn,
  loadMcState,
  playMcCard,
  saveMcState,
  stepAiMcTurn,
} from './manaClash';

function makeRng(seed = 31) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('炉石传说规则', () => {
  it('三套预组与初始法力/血量正确', () => {
    expect(Object.keys(MC_DECK_META)).toHaveLength(3);
    const match = createMcMatch('aggro', 'guardian', makeRng(1));
    expect(match.players[0].hp).toBe(25);
    expect(match.players[0].mana).toBe(1);
    expect(match.players[0].hand).toHaveLength(4);
  });

  it('冲锋、嘲讽、圣盾与亡语结算正确', () => {
    const match = createMcMatch('aggro', 'guardian', makeRng(2));
    match.players[0].mana = 10;
    match.players[0].hand = [{ uid: 500, defId: 'windRunner' }];
    const summoned = playMcCard(match, 0, 500);
    expect(summoned.players[0].board[0].canAttack).toBe(true);

    // 敌方有嘲讽+圣盾随从，不能绕过打脸
    summoned.players[1].board.push({
      uid: 600,
      defId: 'paladinGuard',
      name: '圣印护卫',
      atk: 2,
      hp: 4,
      maxHp: 4,
      taunt: true,
      shield: true,
      canAttack: false,
    });
    const blockedFace = attackWithMinion(summoned, 0, 500, { type: 'hero' });
    expect(blockedFace.players[1].hp).toBe(25);

    const hitTaunt = attackWithMinion(summoned, 0, 500, { type: 'enemy_minion', uid: 600 });
    // 圣盾抵挡伤害，圣印护卫满血但圣盾破除
    expect(hitTaunt.players[1].board[0].shield).toBe(false);
    expect(hitTaunt.players[1].board[0].hp).toBe(4);
  });

  it('法术清场与 AI 回合正常执行', () => {
    const match = createMcMatch('arcane', 'aggro', makeRng(3));
    match.players[0].mana = 5;
    match.players[0].hand = [{ uid: 700, defId: 'starNova' }];
    match.players[1].board.push({
      uid: 701,
      defId: 'emberImp',
      name: '余烬小鬼',
      atk: 2,
      hp: 2,
      maxHp: 2,
      taunt: false,
      shield: false,
      canAttack: false,
      deathrattle: 'dmg2_hero',
    });
    const cleared = playMcCard(match, 0, 700);
    expect(cleared.players[1].board).toHaveLength(0);
    // 亡语对玩家造成 2 点伤害
    expect(cleared.players[0].hp).toBe(23);

    const aiTurn = endMcTurn(cleared);
    expect(aiTurn.turn).toBe(1);
    const stepped = stepAiMcTurn(aiTurn);
    expect(stepped.players[1].maxMana).toBe(1);
  });

  it('存档读写与损坏回退', () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
      configurable: true,
    });
    const match = createMcMatch('guardian', 'arcane', makeRng(4));
    saveMcState(match);
    expect(loadMcState()?.players[0].deckId).toBe('guardian');
    store.set(MC_STORAGE_KEY, '{bad');
    expect(loadMcState()).toBeNull();
  });
});
