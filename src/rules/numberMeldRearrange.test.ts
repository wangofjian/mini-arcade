import { describe, expect, it } from 'vitest';
import {
  beginTurn, confirmTurn, createNumberMeld, liftTableTile, placeTrayMeld, playNewMeld, stageHandTiles,
  undoTurn, type NmState, type NmTile,
} from './numberMeld';

const t = (id: number, color: NmTile['color'], n: number): NmTile => ({ id, color, n, joker: false });

function setup(opts: { opened: boolean; hand: NmTile[]; table: NmTile[][] }): NmState {
  let s = createNumberMeld('ai', 1, 5);
  s = beginTurn({ ...s, phase: 'turn' });
  s = {
    ...s,
    table: opts.table,
    players: s.players.map((p, i) => (i === 0 ? { ...p, opened: opts.opened, hand: opts.hand } : p)),
  };
  // 重新记录回合开始快照
  s = { ...s, turnSnapshot: null };
  return beginTurn(s);
}

describe('数字组牌拆改桌上组合', () => {
  it('开门后可拆桌上的牌并与手牌重新组合', () => {
    let s = setup({
      opened: true,
      hand: [t(50, 'red', 6), t(51, 'blue', 1)],
      table: [[t(1, 'red', 3), t(2, 'red', 4), t(3, 'red', 5)]],
    });
    s = liftTableTile(s, 0, 2); // 拆下红5
    expect(s.tray).toHaveLength(1);
    expect(s.table[0]).toHaveLength(2);
    s = stageHandTiles(s, [0]); // 红6
    expect(s.tray).toHaveLength(2);
    // 红4 红5 红6
    s = liftTableTile(s, 0, 1);
    s = placeTrayMeld(s, [0, 1, 2]);
    expect(s.tray).toHaveLength(0);
    // 桌上还剩红3，不合法，不能确认
    const bad = confirmTurn(s);
    expect(bad.turn).toBe(0);
    expect(bad.message).toMatch(/不合法/);
    // 把手里蓝1 不行；改用手牌外的方式：撤销后换思路
    s = undoTurn(s);
    expect(s.table[0]).toHaveLength(3);
    expect(s.tray).toHaveLength(0);
  });

  it('拆下的牌全部重新放回且打出至少一张手牌后可确认', () => {
    let s = setup({
      opened: true,
      hand: [t(50, 'red', 6), t(51, 'red', 2)],
      table: [[t(1, 'red', 3), t(2, 'red', 4), t(3, 'red', 5)]],
    });
    s = liftTableTile(s, 0, 0); // 红3
    s = liftTableTile(s, 0, 0); // 红4
    s = liftTableTile(s, 0, 0); // 红5
    expect(s.table).toHaveLength(0);
    s = stageHandTiles(s, [0, 1]); // 红6 红2
    s = placeTrayMeld(s, [0, 1, 2, 3, 4]);
    expect(s.message).toMatch(/合法|放到桌面/);
    s = confirmTurn(s);
    // 手牌全部打出，直接获胜
    expect(s.winner).toBe(0);
    expect(s.table[0]).toHaveLength(5);
  });

  it('只调整桌面、没打出手牌不能结束', () => {
    let s = setup({
      opened: true,
      hand: [t(50, 'blue', 9)],
      table: [[t(1, 'red', 3), t(2, 'red', 4), t(3, 'red', 5), t(4, 'red', 6)]],
    });
    s = liftTableTile(s, 0, 3);
    s = placeTrayMeld(s, [0]);
    // 单张不合法
    expect(s.tray).toHaveLength(1);
    s = undoTurn(s);
    s = liftTableTile(s, 0, 0); // 红3
    // 红3 单独放不回去；把它与... 直接尝试确认
    const c = confirmTurn(s);
    expect(c.turn).toBe(0);
    expect(c.message).toMatch(/整理区/);
  });

  it('未开门不能拆桌上组合', () => {
    let s = setup({
      opened: false,
      hand: [t(50, 'blue', 9)],
      table: [[t(1, 'red', 3), t(2, 'red', 4), t(3, 'red', 5)]],
    });
    const n = liftTableTile(s, 0, 0);
    expect(n.tray).toHaveLength(0);
    expect(n.table[0]).toHaveLength(3);
    expect(n.message).toMatch(/首次出门/);
  });

  it('首次出门经整理区合计不足 30 点被拒绝，达到则开门', () => {
    let s = setup({
      opened: false,
      hand: [t(50, 'red', 3), t(51, 'red', 4), t(52, 'red', 5), t(60, 'blue', 11), t(61, 'blue', 12), t(62, 'blue', 13)],
      table: [],
    });
    s = stageHandTiles(s, [0, 1, 2]);
    s = placeTrayMeld(s, [0, 1, 2]);
    const low = confirmTurn(s);
    expect(low.turn).toBe(0);
    expect(low.message).toMatch(/30/);
    s = stageHandTiles(s, [0, 1, 2]); // 原 3,4,5 索引已变，此时手牌是蓝 11 12 13
    s = placeTrayMeld(s, [0, 1, 2]);
    const ok = confirmTurn(s);
    expect(ok.winner).toBe(0);
    expect(ok.players[0].opened).toBe(true);
  });

  it('原有打出新组合仍可用', () => {
    let s = setup({
      opened: true,
      hand: [t(50, 'red', 3), t(51, 'red', 4), t(52, 'red', 5)],
      table: [],
    });
    s = playNewMeld(s, [0, 1, 2]);
    expect(s.winner).toBe(0);
  });
});
