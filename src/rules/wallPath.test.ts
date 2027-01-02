import { describe, expect, it } from 'vitest';
import {
  aiWallMove, applyWallMove, canPass, createWallPath, distanceToGoal, hintWallPath, legalWallMoves, pawnMoves, wallPlacementError,
  type Wall, type WallPathState,
} from './wallPath';

const key = (p: { r: number; c: number }) => p.r + ',' + p.c;

describe('步步为营', () => {
  it('开局位置与各 10 面墙', () => {
    const s = createWallPath();
    expect(s.pawns).toEqual([{ r: 8, c: 4 }, { r: 0, c: 4 }]);
    expect(s.wallsLeft).toEqual([10, 10]);
    expect(pawnMoves(s).map(key).sort()).toEqual(['7,4', '8,3', '8,5']);
  });

  it('墙挡住相邻格', () => {
    const walls: Wall[] = [{ o: 'h', r: 7, c: 4 }];
    expect(canPass(walls, { r: 8, c: 4 }, { r: 7, c: 4 })).toBe(false);
    expect(canPass(walls, { r: 8, c: 5 }, { r: 7, c: 5 })).toBe(false);
    expect(canPass(walls, { r: 8, c: 3 }, { r: 7, c: 3 })).toBe(true);
    expect(canPass(walls, { r: 8, c: 6 }, { r: 7, c: 6 })).toBe(true);
    const v: Wall[] = [{ o: 'v', r: 7, c: 3 }];
    expect(canPass(v, { r: 7, c: 3 }, { r: 7, c: 4 })).toBe(false);
    expect(canPass(v, { r: 8, c: 3 }, { r: 8, c: 4 })).toBe(false);
    expect(canPass(v, { r: 6, c: 3 }, { r: 6, c: 4 })).toBe(true);
  });

  it('可跳过相邻对方棋子，正后方被挡时可斜跳', () => {
    let s: WallPathState = { ...createWallPath(), pawns: [{ r: 4, c: 4 }, { r: 3, c: 4 }] };
    expect(pawnMoves(s).map(key)).toContain('2,4');
    s = { ...s, walls: [{ o: 'h', r: 2, c: 4 }] };
    const m = pawnMoves(s).map(key);
    expect(m).not.toContain('2,4');
    expect(m).toContain('3,3');
    expect(m).toContain('3,5');
    // 对方在棋盘边缘，正后方出界，也可斜跳
    s = { ...createWallPath(), pawns: [{ r: 1, c: 4 }, { r: 0, c: 4 }] };
    const e = pawnMoves(s).map(key);
    expect(e).toContain('0,3');
    expect(e).toContain('0,5');
  });

  it('墙不能重叠或交叉', () => {
    const s: WallPathState = { ...createWallPath(), walls: [{ o: 'h', r: 3, c: 3 }] };
    expect(wallPlacementError(s, { o: 'h', r: 3, c: 3 })).toMatch(/重叠/);
    expect(wallPlacementError(s, { o: 'h', r: 3, c: 4 })).toMatch(/重叠/);
    expect(wallPlacementError(s, { o: 'h', r: 3, c: 2 })).toMatch(/重叠/);
    expect(wallPlacementError(s, { o: 'v', r: 3, c: 3 })).toMatch(/交叉/);
    expect(wallPlacementError(s, { o: 'h', r: 3, c: 5 })).toBeNull();
    expect(wallPlacementError(s, { o: 'v', r: 3, c: 4 })).toBeNull();
  });

  it('不能把一方完全封死', () => {
    // 蓝方在 (0,0)，用横墙与竖墙围住
    const s: WallPathState = { ...createWallPath(), pawns: [{ r: 8, c: 4 }, { r: 0, c: 0 }], walls: [{ o: 'h', r: 0, c: 0 }] };
    expect(wallPlacementError(s, { o: 'v', r: 0, c: 1 })).toMatch(/封死/);
  });

  it('墙数用完不能再放', () => {
    const s: WallPathState = { ...createWallPath(), wallsLeft: [0, 10] };
    expect(wallPlacementError(s, { o: 'h', r: 3, c: 3 })).toMatch(/用完/);
  });

  it('到达对面一边获胜', () => {
    const s: WallPathState = { ...createWallPath(), pawns: [{ r: 1, c: 2 }, { r: 0, c: 6 }] };
    const n = applyWallMove(s, { kind: 'move', to: { r: 0, c: 2 } })!;
    expect(n.winner).toBe(0);
    const b: WallPathState = { ...createWallPath(), pawns: [{ r: 5, c: 2 }, { r: 7, c: 6 }], turn: 1 };
    expect(applyWallMove(b, { kind: 'move', to: { r: 8, c: 6 } })!.winner).toBe(1);
  });

  it('放墙消耗一面并换手，非法着法返回 null', () => {
    const s = createWallPath();
    const n = applyWallMove(s, { kind: 'wall', wall: { o: 'v', r: 2, c: 2 } })!;
    expect(n.wallsLeft).toEqual([9, 10]);
    expect(n.turn).toBe(1);
    expect(applyWallMove(s, { kind: 'move', to: { r: 6, c: 4 } })).toBeNull();
  });

  it('人机与提示给出合法着法，提示不改局面', () => {
    const s = createWallPath();
    const before = JSON.stringify(s);
    const legal = legalWallMoves(s).map((m) => JSON.stringify(m));
    for (const lv of ['easy', 'medium'] as const) {
      expect(legal).toContain(JSON.stringify(aiWallMove(s, lv, () => 0.2)));
    }
    const h = hintWallPath(s);
    expect(legal).toContain(JSON.stringify(h.move));
    expect(h.reason).toContain('不会代走');
    expect(JSON.stringify(s)).toBe(before);
    expect(distanceToGoal([], { r: 8, c: 4 }, 0)).toBe(8);
  });

  it('中等人机对局能在有限步内结束', () => {
    let s = createWallPath();
    let steps = 0;
    while (s.winner === null && steps < 300) {
      const m = aiWallMove(s, 'medium', () => ((steps * 37) % 100) / 100);
      if (!m) break;
      s = applyWallMove(s, m)!;
      steps++;
    }
    expect(s.winner).not.toBeNull();
  });
});
