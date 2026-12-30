import { describe, expect, it } from 'vitest';
import {
  aiJungleMove, applyJungleMove, createJungle, denOwner, hintJungle, idx, isRiver, legalMoves, movesFrom, trapOwner,
  type Animal, type JungleState, type Side,
} from './jungleChess';

function empty(turn: Side = 0): JungleState {
  return { board: Array.from({ length: 63 }, () => null), turn, winner: null, winReason: '', moves: 0 };
}
function put(s: JungleState, r: number, c: number, side: Side, rank: Animal) {
  s.board[idx(r, c)] = { side, rank };
}
const targets = (s: JungleState, r: number, c: number) => movesFrom(s, idx(r, c)).map((m) => m.to);

describe('斗兽棋', () => {
  it('棋盘地形与开局各 8 子', () => {
    const s = createJungle();
    expect(s.board.filter((p) => p?.side === 0)).toHaveLength(8);
    expect(s.board.filter((p) => p?.side === 1)).toHaveLength(8);
    expect(Array.from({ length: 63 }, (_, i) => i).filter(isRiver)).toHaveLength(12);
    expect(denOwner(idx(0, 3))).toBe(1);
    expect(denOwner(idx(8, 3))).toBe(0);
    expect([idx(0, 2), idx(0, 4), idx(1, 3)].every((i) => trapOwner(i) === 1)).toBe(true);
    expect([idx(8, 2), idx(8, 4), idx(7, 3)].every((i) => trapOwner(i) === 0)).toBe(true);
    expect(s.board[idx(0, 0)]).toEqual({ side: 1, rank: 7 });
    expect(s.board[idx(8, 6)]).toEqual({ side: 0, rank: 7 });
    expect(s.board[idx(6, 0)]).toEqual({ side: 0, rank: 8 });
    expect(s.turn).toBe(0);
  });

  it('高吃低、同级互吃；鼠吃象，象不能吃鼠', () => {
    const s = empty();
    put(s, 6, 3, 0, 7); // 红狮
    put(s, 5, 3, 1, 6); // 蓝虎
    expect(targets(s, 6, 3)).toContain(idx(5, 3));
    const t = empty(1);
    put(t, 5, 3, 1, 6);
    put(t, 6, 3, 0, 7);
    expect(targets(t, 5, 3)).not.toContain(idx(6, 3));
    const same = empty();
    put(same, 6, 3, 0, 4);
    put(same, 6, 4, 1, 4);
    expect(targets(same, 6, 3)).toContain(idx(6, 4));
    const rat = empty();
    put(rat, 6, 3, 0, 1);
    put(rat, 6, 4, 1, 8);
    expect(targets(rat, 6, 3)).toContain(idx(6, 4));
    const ele = empty(1);
    put(ele, 6, 4, 1, 8);
    put(ele, 6, 3, 0, 1);
    expect(targets(ele, 6, 4)).not.toContain(idx(6, 3));
  });

  it('只有鼠能下水；水陆之间不能互相吃', () => {
    const s = empty();
    put(s, 3, 0, 0, 3);
    expect(targets(s, 3, 0)).not.toContain(idx(3, 1));
    const rat = empty();
    put(rat, 3, 0, 0, 1);
    expect(targets(rat, 3, 0)).toContain(idx(3, 1));
    const inWater = empty();
    put(inWater, 3, 1, 0, 1);
    put(inWater, 3, 0, 1, 8);
    expect(targets(inWater, 3, 1)).not.toContain(idx(3, 0));
    const land = empty(1);
    put(land, 3, 0, 1, 8);
    put(land, 3, 1, 0, 1);
    expect(targets(land, 3, 0)).not.toContain(idx(3, 1));
    const rats = empty();
    put(rats, 3, 1, 0, 1);
    put(rats, 3, 2, 1, 1);
    expect(targets(rats, 3, 1)).toContain(idx(3, 2));
  });

  it('狮虎可跳河，河中有鼠则不能跳', () => {
    const s = empty();
    put(s, 3, 0, 0, 7);
    expect(movesFrom(s, idx(3, 0)).find((m) => m.to === idx(3, 3))?.jump).toBe(true);
    put(s, 3, 2, 1, 1);
    expect(targets(s, 3, 0)).not.toContain(idx(3, 3));
    const v = empty();
    put(v, 2, 1, 0, 6);
    expect(targets(v, 2, 1)).toContain(idx(6, 1));
    const leopard = empty();
    put(leopard, 3, 0, 0, 5);
    expect(targets(leopard, 3, 0)).not.toContain(idx(3, 3));
  });

  it('对方陷阱使棋子战力归零；兽穴规则', () => {
    const s = empty();
    put(s, 7, 3, 1, 8); // 蓝象踩在红方陷阱
    put(s, 6, 3, 0, 2); // 红猫
    expect(trapOwner(idx(7, 3))).toBe(0);
    expect(targets(s, 6, 3)).toContain(idx(7, 3));
    const den = empty();
    put(den, 8, 2, 0, 3);
    expect(targets(den, 8, 2)).not.toContain(idx(8, 3));
    const win = empty();
    put(win, 1, 3, 0, 3);
    const n = applyJungleMove(win, { from: idx(1, 3), to: idx(0, 3), jump: false });
    expect(n?.winner).toBe(0);
    expect(n?.winReason).toBe('进入对方兽穴');
  });

  it('吃光对方棋子获胜；非法走法被拒绝', () => {
    const s = empty();
    put(s, 6, 3, 0, 5);
    put(s, 6, 4, 1, 2);
    const n = applyJungleMove(s, { from: idx(6, 3), to: idx(6, 4), jump: false });
    expect(n?.winner).toBe(0);
    expect(n?.winReason).toBe('吃光对方棋子');
    expect(applyJungleMove(s, { from: idx(6, 3), to: idx(2, 6), jump: false })).toBeNull();
  });

  it('人机与提示返回合法着法，提示不改变局面', () => {
    const s = createJungle();
    const before = JSON.stringify(s);
    for (const level of ['easy', 'medium'] as const) {
      const m = aiJungleMove(s, level, () => 0.3)!;
      expect(legalMoves(s).some((x) => x.from === m.from && x.to === m.to)).toBe(true);
    }
    const h = hintJungle(s);
    expect(h.move).not.toBeNull();
    expect(h.reason).toContain('不会代走');
    expect(JSON.stringify(s)).toBe(before);
  });
});
