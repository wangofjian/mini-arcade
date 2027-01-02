import { describe, expect, it } from 'vitest';
import {
  RB_CARDS,
  RB_STORAGE_KEY,
  buyRbCard,
  countPlayerVp,
  createRbMatch,
  endRbTurn,
  isRbGameOver,
  loadRbState,
  playAllTreasures,
  playRbCard,
  resolveChapelTrash,
  resolveWorkshopGain,
  runAiRbTurn,
  saveRbState,
} from './realmBuilder';

function makeRng(seed = 88) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe('皇舆争霸规则', () => {
  it('初始 7 铜币 + 3 庄园、8 种行动牌与初始 3 分', () => {
    const match = createRbMatch(makeRng(1));
    expect(countPlayerVp(match.players[0])).toBe(3);
    expect(match.players[0].hand).toHaveLength(5);
    const actions = Object.values(RB_CARDS).filter((c) => c.kind === 'action');
    expect(actions).toHaveLength(8);
  });

  it('打出财宝、购买牌、作坊/礼拜堂与民兵生效', () => {
    const match = createRbMatch(makeRng(2));
    match.players[0].hand = ['village', 'workshop', 'militia', 'copper', 'silver'];
    let s = playRbCard(match, 0, makeRng(3)); // village +2 actions
    expect(s.actions).toBe(2);
    const wsIdx = s.players[0].hand.indexOf('workshop');
    s = playRbCard(s, wsIdx, makeRng(4));
    expect(s.pending?.type).toBe('workshop');
    s = resolveWorkshopGain(s, 'smithy');
    expect(s.pending).toBeNull();
    expect(s.players[0].discardPile).toContain('smithy');

    const milIdx = s.players[0].hand.indexOf('militia');
    s = playRbCard(s, milIdx, makeRng(5));
    expect(s.players[1].hand.length).toBeLessThanOrEqual(3);

    s = playAllTreasures(s);
    expect(s.coins).toBeGreaterThanOrEqual(5);
    const beforeGold = s.supply.silver;
    s = buyRbCard(s, 'silver');
    expect(s.supply.silver).toBe(beforeGold - 1);

    // 礼拜堂删牌
    s.actions = 1;
    s.players[0].hand = ['chapel', 'estate', 'copper'];
    s = playRbCard(s, 0, makeRng(6));
    expect(s.pending?.type).toBe('chapel');
    s = resolveChapelTrash(s, 0);
    expect(s.players[0].hand).toEqual(['copper']);
  });

  it('电脑回合推进与王冠卖空终局判定', () => {
    let s = createRbMatch(makeRng(7));
    s = endRbTurn(s, makeRng(8));
    expect(s.turn).toBe(1);
    s = runAiRbTurn(s, makeRng(9));
    expect(s.turn).toBe(0);
    expect(s.round).toBe(2);

    s.supply.crown = 0;
    expect(isRbGameOver(s.supply)).toBe(true);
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
    const s = createRbMatch(makeRng(10));
    saveRbState(s);
    expect(loadRbState()?.round).toBe(1);
    store.set(RB_STORAGE_KEY, 'not-json');
    expect(loadRbState()).toBeNull();
  });
});
