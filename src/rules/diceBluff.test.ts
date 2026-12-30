import { describe, expect, it } from 'vitest';
import {
  aiBluffAction, bidBeats, challenge, countBid, createBluff, hintBluff, nextRound, placeBid, revealOwn, totalDice, type BluffState,
} from './diceBluff';

function withDice(s: BluffState, dice: number[][]): BluffState {
  return { ...s, phase: 'bid', players: s.players.map((p, i) => ({ ...p, dice: dice[i] })) };
}

describe('大话骰', () => {
  it('2–6 人，每人 5 颗骰', () => {
    const s = createBluff('pass', 4, 3);
    expect(s.players).toHaveLength(4);
    expect(s.players.every((p) => p.dice.length === 5 && p.dice.every((d) => d >= 1 && d <= 6))).toBe(true);
    expect(createBluff('solo', 9).players).toHaveLength(6);
    expect(createBluff('solo', 3).players.filter((p) => p.ai)).toHaveLength(2);
  });

  it('后叫必须更大：先比数量，再比点数，1 点在同数量中最大', () => {
    expect(bidBeats({ qty: 2, face: 3 }, null)).toBe(true);
    expect(bidBeats({ qty: 2, face: 3 }, { qty: 2, face: 3 })).toBe(false);
    expect(bidBeats({ qty: 2, face: 4 }, { qty: 2, face: 3 })).toBe(true);
    expect(bidBeats({ qty: 3, face: 2 }, { qty: 2, face: 6 })).toBe(true);
    expect(bidBeats({ qty: 2, face: 1 }, { qty: 2, face: 6 })).toBe(true);
    expect(bidBeats({ qty: 2, face: 6 }, { qty: 2, face: 1 })).toBe(false);
    expect(bidBeats({ qty: 1, face: 6 }, { qty: 2, face: 2 })).toBe(false);
  });

  it('未叫过 1 时 1 为万能；有人叫 1 后不再万能', () => {
    let s = withDice(createBluff('pass', 2, 5), [[1, 1, 3, 4, 5], [3, 3, 2, 6, 1]]);
    expect(countBid(s, { qty: 1, face: 3 })).toBe(6);
    expect(countBid(s, { qty: 1, face: 1 })).toBe(3);
    s = placeBid(s, { qty: 2, face: 1 })!;
    expect(s.onesCalled).toBe(true);
    expect(countBid(s, { qty: 1, face: 3 })).toBe(3);
  });

  it('不能叫不超过上家的点，也不能超过骰子总数', () => {
    let s = withDice(createBluff('pass', 2, 5), [[1, 2, 3, 4, 5], [3, 3, 2, 6, 1]]);
    s = revealOwn(placeBid(s, { qty: 3, face: 3 })!);
    expect(placeBid(s, { qty: 3, face: 2 })).toBeNull();
    expect(placeBid(s, { qty: 2, face: 6 })).toBeNull();
    expect(placeBid(s, { qty: totalDice(s) + 1, face: 2 })).toBeNull();
    expect(placeBid(s, { qty: 3, face: 4 })).not.toBeNull();
    expect(challenge({ ...s, bid: null })).toBeNull();
  });

  it('开盅：叫点成立则开盅者出局，否则叫点者出局；输家出局后进入下一轮', () => {
    let s = withDice(createBluff('pass', 3, 5), [[3, 3, 3, 4, 5], [3, 3, 2, 6, 1], [2, 2, 2, 2, 2]]);
    s = revealOwn(placeBid(s, { qty: 4, face: 3 })!); // 玩家1 叫，轮到玩家2
    const r = challenge(s)!;
    expect(r.lastReveal?.actual).toBe(6);
    expect(r.lastReveal?.loser).toBe(1);
    expect(r.players[1].alive).toBe(false);
    expect(r.phase).toBe('reveal');
    const n = nextRound(r);
    expect(n.round).toBe(2);
    expect(n.players[n.turn].alive).toBe(true);
    expect(n.players[1].dice).toHaveLength(0);

    let t = withDice(createBluff('pass', 2, 5), [[2, 2, 4, 4, 5], [6, 6, 2, 6, 4]]);
    t = revealOwn(placeBid(t, { qty: 3, face: 5 })!);
    const c = challenge(t)!;
    expect(c.lastReveal?.loser).toBe(0);
    expect(c.winner).toBe(1);
    expect(c.phase).toBe('over');
  });

  it('电脑行动与提示合法，提示不改局面', () => {
    let s = withDice(createBluff('solo', 3, 8), [[2, 2, 3, 4, 5], [3, 3, 2, 6, 1], [2, 2, 2, 2, 2]]);
    s = { ...s, turn: 1 };
    const a = aiBluffAction(s, () => 0.5);
    if (a.kind === 'bid') expect(placeBid(s, a.bid)).not.toBeNull();
    const before = JSON.stringify(s);
    const h = hintBluff(s);
    expect(h.reason).toContain('不会代');
    expect(JSON.stringify(s)).toBe(before);
    expect(revealOwn({ ...s, phase: 'view' }).phase).toBe('bid');
  });
});
