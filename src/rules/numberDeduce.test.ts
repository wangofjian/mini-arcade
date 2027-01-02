import { describe, expect, it } from 'vitest';
import {
  ND_JOKER, aiGuess, autoPlaceJokers, buildDeck, continueGuessing, createDeduce, drawTile, guessTile, hintDeduce, insertSorted,
  placeJoker, possibleValues, stopGuessing, type NdCard, type NdColor, type NdState,
} from './numberDeduce';

const card = (color: NdColor, value: number, revealed = false): NdCard => ({ tile: { id: value + (color === 'b' ? 0 : 100), color, value }, revealed, placed: true });

function rig(hands: [NdCard[], NdCard[]], drawn: NdCard | null = null): NdState {
  const s = autoPlaceJokers(createDeduce('ai', 4));
  return { ...s, phase: 'guess', turn: 0, players: [{ hand: hands[0], drawn }, { hand: hands[1], drawn: null }] };
}

describe('达芬奇密码', () => {
  it('牌堆 26 张，双方各 4 张且按顺序排好', () => {
    expect(buildDeck()).toHaveLength(26);
    const s = autoPlaceJokers(createDeduce('ai', 9));
    for (const p of s.players) {
      expect(p.hand).toHaveLength(4);
      const keys = p.hand.filter((c) => c.tile.value !== ND_JOKER).map((c) => c.tile.value * 2 + (c.tile.color === 'b' ? 0 : 1));
      expect([...keys].sort((a, b) => a - b)).toEqual(keys);
    }
    expect(s.pile).toHaveLength(18);
  });

  it('同数字黑在白左', () => {
    const h = insertSorted([card('w', 5), card('b', 9)], card('b', 5));
    expect(h.map((c) => c.tile.color + c.tile.value)).toEqual(['b5', 'w5', 'b9']);
  });

  it('任意牌可由持有者放到指定位置', () => {
    let s = createDeduce('ai', 2);
    s = { ...s, phase: 'place', placing: [0], players: [{ hand: [card('b', 3), card('w', 7), { ...card('b', ND_JOKER), placed: false }], drawn: null }, s.players[1]] };
    const n = placeJoker(s, 0, 1)!;
    expect(n.players[0].hand.map((c) => c.tile.value)).toEqual([3, ND_JOKER, 7]);
    expect(n.phase).toBe('guess');
  });

  it('猜对亮出对方的牌并可继续或停手；停手收回抽到的牌', () => {
    let s = rig([[card('b', 1)], [card('w', 4), card('b', 8)]], card('b', 6));
    const r = guessTile(s, 0, 4)!;
    expect(r.correct).toBe(true);
    expect(r.state.players[1].hand[0].revealed).toBe(true);
    expect(r.state.phase).toBe('decide');
    const stopped = stopGuessing(r.state);
    expect(stopped.turn).toBe(1);
    expect(stopped.players[0].drawn).toBeNull();
    expect(stopped.players[0].hand.map((c) => c.tile.value)).toEqual([1, 6]);
    expect(stopped.players[0].hand.every((c) => !c.revealed)).toBe(true);
    expect(continueGuessing(r.state).phase).toBe('guess');
  });

  it('猜错亮出自己刚抽的牌并换人', () => {
    const s = rig([[card('b', 1)], [card('w', 4), card('b', 8)]], card('w', 6));
    const r = guessTile(s, 1, 3)!;
    expect(r.correct).toBe(false);
    expect(r.state.turn).toBe(1);
    const six = r.state.players[0].hand.find((c) => c.tile.value === 6)!;
    expect(six.revealed).toBe(true);
  });

  it('对方手牌全部亮出则对方负', () => {
    const s = rig([[card('b', 1)], [card('w', 4, true), card('b', 8)]], card('w', 6));
    const r = guessTile(s, 1, 8)!;
    expect(r.state.winner).toBe(0);
    expect(r.state.phase).toBe('over');
  });

  it('抽牌从牌堆取一张', () => {
    const s = autoPlaceJokers(createDeduce('ai', 5));
    const n = drawTile({ ...s, phase: 'guess' });
    expect(n.players[0].drawn).not.toBeNull();
    expect(n.pile).toHaveLength(17);
  });

  it('可能值受已亮出牌与排序约束', () => {
    const hand = [card('b', 2, true), card('w', 5), card('b', 9, true)];
    const pv = possibleValues(hand, 1);
    expect(pv).toContain(5);
    expect(pv).toContain(ND_JOKER);
    expect(pv).not.toContain(1);
    expect(pv).not.toContain(10);
  });

  it('电脑与提示只给出合法猜测，提示不改局面', () => {
    const s = { ...autoPlaceJokers(createDeduce('ai', 6)), phase: 'guess' as const };
    const g = aiGuess(s, 'medium', () => 0.3)!;
    expect(s.players[1].hand[g.index].revealed).toBe(false);
    const before = JSON.stringify(s);
    const h = hintDeduce(s);
    expect(h.index).not.toBeNull();
    expect(h.reason).toContain('不会代猜');
    expect(JSON.stringify(s)).toBe(before);
  });
});
