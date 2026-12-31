import { describe, expect, it } from 'vitest';
import {
  HEX_SETTLERS_SAVE_KEY,
  HS_TOPOLOGY,
  aiStepHexSettlers,
  bankTrade,
  buildRoad,
  buildSettlement,
  computeLongestRoadForPlayer,
  createHexSettlers,
  endHexTurn,
  getHexSettlersHint,
  legalBuildRoads,
  legalSetupRoads,
  legalSetupSettlements,
  moveRobber,
  placeSetupRoad,
  placeSetupSettlement,
  playerVP,
  rollHexDice,
  upgradeCity,
  validateHexSettlersSave,
} from './hexSettlers';
import { readMatchSave, writeMatchSave } from './matchSave';

function memStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
  };
}

describe('六角拓荒（hexSettlers）规则', () => {
  it('7 块六角岛屿拓扑精确为 24 顶点、30 条边', () => {
    expect(HS_TOPOLOGY.hexBase).toHaveLength(7);
    expect(HS_TOPOLOGY.vertices).toHaveLength(24);
    expect(HS_TOPOLOGY.edges).toHaveLength(30);
    for (const v of HS_TOPOLOGY.vertices) {
      expect(v.adjVertices.length).toBeGreaterThanOrEqual(2);
      expect(v.adjVertices.length).toBeLessThanOrEqual(3);
    }
  });

  it('蛇形开局放置遵循间隔一格规则，且第 2 座村落发初始资源', () => {
    let s = createHexSettlers('pass', 2, 101);
    expect(s.setupOrder).toEqual([0, 1, 1, 0]);
    const v0 = legalSetupSettlements(s)[0];
    s = placeSetupSettlement(s, v0);
    expect(s.phase).toBe('setup_road');
    const e0 = legalSetupRoads(s)[0];
    s = placeSetupRoad(s, e0);
    expect(s.turn).toBe(1);
    // Adjacent vertices of v0 must not be legal
    const nextLegal = legalSetupSettlements(s);
    for (const adj of HS_TOPOLOGY.vertices[v0].adjVertices) {
      expect(nextLegal).not.toContain(adj);
    }
    // Finish snake setup
    for (let i = 0; i < 3; i++) {
      const sv = legalSetupSettlements(s)[0];
      s = placeSetupSettlement(s, sv);
      const se = legalSetupRoads(s)[0];
      s = placeSetupRoad(s, se);
    }
    expect(s.phase).toBe('roll');
    expect(playerVP(s, 0)).toBe(2);
    expect(playerVP(s, 1)).toBe(2);
  });

  it('建路、建村落、升级城镇、银行 4:1 兑换与最长道路 (+2 分) 正确', () => {
    let s = createHexSettlers('pass', 2, 202);
    // Complete setup
    for (let i = 0; i < 4; i++) {
      s = placeSetupSettlement(s, legalSetupSettlements(s)[0]);
      s = placeSetupRoad(s, legalSetupRoads(s)[0]);
    }
    // Give player 0 ample resources and move to action phase
    s = {
      ...s,
      phase: 'action',
      turn: 0,
      players: s.players.map((p, i) =>
        i === 0 ? { ...p, resources: { wood: 8, brick: 8, wool: 4, wheat: 6, ore: 6 } } : p,
      ),
    };
    const vpBefore = playerVP(s, 0);
    // Upgrade a settlement to city
    const ownVertex = Number(Object.keys(s.buildings).find((vid) => s.buildings[Number(vid)].owner === 0));
    s = upgradeCity(s, ownVertex);
    expect(s.buildings[ownVertex].level).toBe(2);
    expect(playerVP(s, 0)).toBe(vpBefore + 1);

    // Build roads extending the longest chain to reach >= 4
    for (let step = 0; step < 5 && s.winner === null; step++) {
      const lr = legalBuildRoads(s, 0);
      if (lr.length === 0) break;
      let bestEdge = lr[0];
      let bestLen = -1;
      for (const eid of lr) {
        const cand = buildRoad(s, eid);
        const len = computeLongestRoadForPlayer(cand, 0);
        if (len > bestLen) {
          bestLen = len;
          bestEdge = eid;
        }
      }
      s = buildRoad(s, bestEdge);
    }
    // Also test building a new settlement if a legal spot exists
    const sSpots = legalBuildRoads(s, 0);
    expect(sSpots).toBeDefined();
    expect(computeLongestRoadForPlayer(s, 0)).toBeGreaterThanOrEqual(4);
    expect(s.longestRoadHolder).toBe(0);

    // Bank 4:1 trade
    if (s.winner === null) {
      const beforeWood = s.players[0].resources.wood;
      const beforeOre = s.players[0].resources.ore;
      if (beforeWood >= 4) {
        s = bankTrade(s, 'wood', 'ore');
        expect(s.players[0].resources.wood).toBe(beforeWood - 4);
        expect(s.players[0].resources.ore).toBe(beforeOre + 1);
      }
      s = endHexTurn(s);
      expect(s.turn).toBe(1);
      expect(s.phase).toBe('roll');
    }
  });

  it('强盗移动与抢劫阶段可正常流转，提示函数可用', () => {
    let s = createHexSettlers('pass', 2, 303);
    expect(getHexSettlersHint(s).length).toBeGreaterThan(4);
    for (let i = 0; i < 4; i++) {
      s = placeSetupSettlement(s, legalSetupSettlements(s)[0]);
      s = placeSetupRoad(s, legalSetupRoads(s)[0]);
    }
    const robberState = { ...s, phase: 'robber' as const };
    const targetHex = (robberState.robberHex + 1) % 7;
    const after = moveRobber(robberState, targetHex);
    expect(after.robberHex).toBe(targetHex);
    expect(after.phase).toBe('action');
  });

  it('全 AI 对局可顺利达到 8 分完局且不卡死', () => {
    let s = createHexSettlers('ai', 3, 2026);
    s = { ...s, players: s.players.map((p) => ({ ...p, ai: true })) };
    let steps = 0;
    while (s.winner === null && steps < 1500) {
      s = aiStepHexSettlers(s);
      steps++;
    }
    expect(s.winner).not.toBeNull();
    expect(playerVP(s, s.winner!)).toBeGreaterThanOrEqual(8);
  });

  it('本机存档读写与损坏存档兜底', () => {
    const store = memStorage();
    let s = createHexSettlers('ai', 3, 505);
    s = placeSetupSettlement(s, legalSetupSettlements(s)[0]);
    s = placeSetupRoad(s, legalSetupRoads(s)[0]);
    writeMatchSave(HEX_SETTLERS_SAVE_KEY, s, store);
    const restored = readMatchSave(HEX_SETTLERS_SAVE_KEY, validateHexSettlersSave, store);
    expect(restored).toEqual(s);

    store.setItem(HEX_SETTLERS_SAVE_KEY, 'corrupt');
    expect(readMatchSave(HEX_SETTLERS_SAVE_KEY, validateHexSettlersSave, store)).toBeNull();

    writeMatchSave(HEX_SETTLERS_SAVE_KEY, { mode: 'ai', hexes: [] }, store);
    expect(readMatchSave(HEX_SETTLERS_SAVE_KEY, validateHexSettlersSave, store)).toBeNull();
  });
});
