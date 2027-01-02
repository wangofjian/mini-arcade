import { describe, expect, it } from 'vitest';
import {
  LF_CARDS,
  LF_STORAGE_KEY,
  LF_TERRAINS,
  canPlaceInLane,
  computeLanePower,
  createLfMatch,
  endLfTurn,
  loadLfState,
  playLfCard,
  saveLfState,
} from './laneFront';

function makeRng(seed = 55) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('漫威终极逆转规则', () => {
  it('地形数量、12 张卡组与前 3 回合依次揭示正确', () => {
    expect(LF_TERRAINS.length).toBeGreaterThanOrEqual(8);
    expect(Object.keys(LF_CARDS)).toHaveLength(12);
    let state = createLfMatch(makeRng(1));
    expect(state.lanes[0].revealed).toBe(true);
    expect(state.lanes[1].revealed).toBe(false);
    expect(state.lanes[2].revealed).toBe(false);

    state = endLfTurn(state, makeRng(2));
    expect(state.turn).toBe(2);
    expect(state.lanes[1].revealed).toBe(true);

    state = endLfTurn(state, makeRng(3));
    expect(state.turn).toBe(3);
    expect(state.lanes[2].revealed).toBe(true);
  });

  it('镜光要塞翻倍与封禁关隘第 4 回合后禁放', () => {
    const state = createLfMatch(makeRng(4));
    state.lanes[0].terrain = LF_TERRAINS.find((t) => t.id === 'mirror_citadel')!;
    state.lanes[0].revealed = true;
    state.energy = 5;
    state.playerHand = [{ uid: 900, defId: 'sentry' }];
    const after = playLfCard(state, 900, 0);
    expect(computeLanePower(after, 0, 'player')).toBe(6);

    after.lanes[1].terrain = LF_TERRAINS.find((t) => t.id === 'sealed_gate')!;
    after.lanes[1].revealed = true;
    after.turn = 5;
    expect(canPlaceInLane(after, 1, 'player')).toBe(false);
  });

  it('6 回合结束结算胜负', () => {
    let state = createLfMatch(makeRng(5));
    for (let i = 0; i < 6; i++) {
      state = endLfTurn(state, makeRng(10 + i));
    }
    expect(state.phase).toBe('over');
    expect(state.winner).not.toBeNull();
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
    const state = createLfMatch(makeRng(6));
    saveLfState(state);
    expect(loadLfState()?.turn).toBe(1);
    store.set(LF_STORAGE_KEY, 'corrupt');
    expect(loadLfState()).toBeNull();
  });
});
