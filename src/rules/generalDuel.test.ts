import { describe, expect, it } from 'vitest';
import {
  GD_GENERALS,
  GD_STORAGE_KEY,
  attackRange,
  canPlayCard,
  createGdMatch,
  endGdPlayPhase,
  handLimit,
  loadGdState,
  playGdCard,
  respondGdPrompt,
  saveGdState,
  seatDistance,
  stepAiGdTurn,
  useGeneralSkill,
} from './generalDuel';

function makeRng(seed = 42) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('名将演武规则', () => {
  it('五人身份局与 1v1 演武初始化正确', () => {
    const five = createGdMatch('five', 'luyuan', makeRng(1));
    expect(five.players).toHaveLength(5);
    expect(five.players.filter((p) => p.role === 'lord')).toHaveLength(1);
    expect(five.players.filter((p) => p.role === 'rebel')).toHaveLength(2);
    expect(GD_GENERALS).toHaveLength(6);

    const duel = createGdMatch('duel', 'shence', makeRng(2));
    expect(duel.players).toHaveLength(2);
    expect(duel.players[0].general.id).toBe('shence');
    // 沈策初始 4 张 + 妙计摸 3 张 = 7 张
    expect(duel.players[0].hand).toHaveLength(7);
    expect(handLimit(duel.players[0])).toBe(duel.players[0].hp + 1);
  });

  it('距离、武器长枪与坐骑良驹计算正确', () => {
    const state = createGdMatch('five', 'luyuan', makeRng(3));
    expect(seatDistance(state, 0, 2)).toBe(2);
    expect(attackRange(state.players[0])).toBe(1);
    state.players[0].equip.weapon = { id: 901, kind: 'spear', suit: 'S', rank: 5 };
    expect(attackRange(state.players[0])).toBe(3);
    state.players[0].equip.horse = { id: 902, kind: 'steed', suit: 'H', rank: 8 };
    expect(seatDistance(state, 0, 2)).toBe(1);
  });

  it('出斩、轻甲防黑斩、以及玩家闪避响应', () => {
    const state = createGdMatch('duel', 'luyuan', makeRng(4));
    state.turn = 0;
    state.phase = 'play';
    state.players[1].hand = [];
    state.players[1].general = GD_GENERALS.find((g) => g.id === 'shence')!;
    const blackSlash = { id: 910, kind: 'slash' as const, suit: 'S' as const, rank: 7 };
    state.players[0].hand = [blackSlash];
    state.players[1].equip.armor = { id: 911, kind: 'armor', suit: 'C', rank: 2 };

    const blocked = playGdCard(state, 0, 910, 1, makeRng(5));
    expect(blocked.players[1].hp).toBe(state.players[1].hp);

    // 玩家受到敌方斩且手牌有闪时进入 respond
    const state2 = createGdMatch('duel', 'shence', makeRng(6));
    state2.turn = 1;
    state2.phase = 'play';
    state2.players[0].hand = [{ id: 920, kind: 'dodge', suit: 'H', rank: 4 }];
    state2.players[1].hand = [{ id: 921, kind: 'slash', suit: 'H', rank: 9 }];
    const afterAiSlash = playGdCard(state2, 1, 921, 0, makeRng(7));
    expect(afterAiSlash.phase).toBe('respond');
    const dodged = respondGdPrompt(afterAiSlash, true, makeRng(8));
    expect(dodged.phase).toBe('play');
    expect(dodged.players[0].hp).toBe(state2.players[0].hp);
  });

  it('苏衡妙手技能、弃牌与 AI 回合推进', () => {
    const state = createGdMatch('duel', 'suheng', makeRng(9));
    state.turn = 0;
    state.players[0].hp = 2;
    state.players[0].hand = [{ id: 930, kind: 'slash', suit: 'H', rank: 3 }];
    const healed = useGeneralSkill(state, 0, 930, makeRng(10));
    expect(healed.players[0].hp).toBe(3);
    expect(healed.players[0].skillUsedThisTurn).toBe(true);

    const aiTurn = endGdPlayPhase(healed, makeRng(11));
    expect(aiTurn.turn).toBe(1);
    const stepped = stepAiGdTurn(aiTurn, makeRng(12));
    expect(stepped.log.length).toBeGreaterThan(0);
    expect(canPlayCard(state, 0, { id: 999, kind: 'dodge', suit: 'D', rank: 2 })).toBe(false);
  });

  it('存档读写及损坏回退', () => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'localStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
      configurable: true,
    });
    const state = createGdMatch('duel', 'luyuan', makeRng(13));
    saveGdState(state);
    expect(loadGdState()?.mode).toBe('duel');
    store.set(GD_STORAGE_KEY, '{broken');
    expect(loadGdState()).toBeNull();
  });
});
