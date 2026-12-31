/** 六角拓荒（卡坦岛思路的紧凑 7 块六角岛屿桌游）纯规则模块。 */

import { isArr, isBool, isInt, isObj, isStr, isStrArr, oneOf } from './matchSave';

export type HsMode = 'ai' | 'pass';
export type HsResource = 'wood' | 'brick' | 'wool' | 'wheat' | 'ore';
export type HsTerrain = HsResource | 'desert';
export type HsPhase = 'setup_settlement' | 'setup_road' | 'roll' | 'robber' | 'action' | 'trade' | 'over';
export type HsDevKind = 'knight' | 'vp' | 'plenty' | 'monopoly' | 'roads';
export type HsPort = { ratio: 2 | 3; resource: HsResource | 'any' };

export const HS_RESOURCES: readonly HsResource[] = ['wood', 'brick', 'wool', 'wheat', 'ore'];

export const HS_RES_INFO: Record<HsTerrain, { name: string; short: string; fill: string; stroke: string; badge: string }> = {
  wood: { name: '木材', short: '木', fill: '#3d7a47', stroke: '#25522d', badge: '#dcfce7' },
  brick: { name: '砖块', short: '砖', fill: '#c45b3b', stroke: '#8c371e', badge: '#fee2e2' },
  wool: { name: '羊毛', short: '羊', fill: '#7db855', stroke: '#4e7d2f', badge: '#ecfccb' },
  wheat: { name: '小麦', short: '麦', fill: '#dfa932', stroke: '#9c7014', badge: '#fef9c3' },
  ore: { name: '矿石', short: '矿', fill: '#6c7a89', stroke: '#434d57', badge: '#e2e8f0' },
  desert: { name: '荒地', short: '荒', fill: '#d6c39c', stroke: '#9e8b65', badge: '#f5f0e1' },
};

export const HS_PLAYER_COLORS = ['#c93b2b', '#1d6fa5', '#2a8a4b', '#9333ea'] as const;
export const HS_TARGET_VP = 8;
export const HS_LONGEST_ROAD_MIN = 4;
export const HEX_SETTLERS_SAVE_KEY = 'hex-settlers-match';

export type HsResMap = Record<HsResource, number>;

export const HS_COSTS = {
  road: { wood: 1, brick: 1, wool: 0, wheat: 0, ore: 0 } as HsResMap,
  settlement: { wood: 1, brick: 1, wool: 1, wheat: 1, ore: 0 } as HsResMap,
  city: { wood: 0, brick: 0, wool: 0, wheat: 2, ore: 3 } as HsResMap,
  devcard: { wood: 0, brick: 0, wool: 1, wheat: 1, ore: 1 } as HsResMap,
};

export type HsHex = {
  id: number;
  q: number;
  r: number;
  cx: number;
  cy: number;
  terrain: HsTerrain;
  number: number | null; // null for desert
  vertexIds: number[];
  points: [number, number][];
};

export type HsVertex = {
  id: number;
  x: number;
  y: number;
  adjVertices: number[];
  adjEdges: number[];
  adjHexes: number[];
  port?: HsPort;
};

export type HsEdge = {
  id: number;
  v1: number;
  v2: number;
};

export type HsBuilding = {
  owner: number;
  level: 1 | 2; // 1: 村落, 2: 城镇
};

export type HsPlayer = {
  id: number;
  name: string;
  ai: boolean;
  color: string;
  resources: HsResMap;
  devCards: HsDevKind[];
  knightsPlayed: number;
  vpCards: number;
};

export type HsState = {
  mode: HsMode;
  targetVp: number;
  players: HsPlayer[];
  hexes: HsHex[];
  robberHex: number;
  buildings: Record<number, HsBuilding>; // vertexId -> building
  roads: Record<number, number>; // edgeId -> playerId
  longestRoadHolder: number | null;
  longestRoadLen: number;
  largestArmyHolder: number | null;
  devDeck: HsDevKind[];
  trade: { from: number; to: number; give: Partial<HsResMap>; want: Partial<HsResMap> } | null;
  setupOrder: number[];
  setupIndex: number;
  lastSetupVertex: number | null;
  turn: number;
  round: number;
  phase: HsPhase;
  lastDice: [number, number] | null;
  winner: number | null;
  winReason: string;
  log: string[];
  rng: number;
};

export const HS_HEX_RADIUS = 54;
export const HS_CENTER_X = 180;
export const HS_CENTER_Y = 170;

const AXIAL_COORDS: readonly [number, number][] = [
  [0, 0],
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

type StaticTopology = {
  vertices: HsVertex[];
  edges: HsEdge[];
  hexBase: Array<{ id: number; q: number; r: number; cx: number; cy: number; vertexIds: number[]; points: [number, number][] }>;
};

function buildTopology(): StaticTopology {
  const vertexMap = new Map<string, HsVertex>();
  const vertices: HsVertex[] = [];
  const edgeMap = new Map<string, HsEdge>();
  const edges: HsEdge[] = [];
  const hexBase: StaticTopology['hexBase'] = [];

  const getOrCreateVertex = (x: number, y: number): HsVertex => {
    const key = `${Math.round(x)},${Math.round(y)}`;
    const existing = vertexMap.get(key);
    if (existing) return existing;
    const v: HsVertex = {
      id: vertices.length,
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      adjVertices: [],
      adjEdges: [],
      adjHexes: [],
    };
    vertices.push(v);
    vertexMap.set(key, v);
    return v;
  };

  const getOrCreateEdge = (a: number, b: number): HsEdge => {
    const v1 = Math.min(a, b);
    const v2 = Math.max(a, b);
    const key = `${v1}-${v2}`;
    const existing = edgeMap.get(key);
    if (existing) return existing;
    const e: HsEdge = { id: edges.length, v1, v2 };
    edges.push(e);
    edgeMap.set(key, e);
    if (!vertices[v1].adjVertices.includes(v2)) vertices[v1].adjVertices.push(v2);
    if (!vertices[v2].adjVertices.includes(v1)) vertices[v2].adjVertices.push(v1);
    if (!vertices[v1].adjEdges.includes(e.id)) vertices[v1].adjEdges.push(e.id);
    if (!vertices[v2].adjEdges.includes(e.id)) vertices[v2].adjEdges.push(e.id);
    return e;
  };

  AXIAL_COORDS.forEach(([q, r], id) => {
    const cx = HS_CENTER_X + HS_HEX_RADIUS * Math.sqrt(3) * (q + r / 2);
    const cy = HS_CENTER_Y + HS_HEX_RADIUS * 1.5 * r;
    const vertexIds: number[] = [];
    const points: [number, number][] = [];
    for (let i = 0; i < 6; i++) {
      const deg = 60 * i - 90;
      const rad = (Math.PI / 180) * deg;
      const vx = cx + HS_HEX_RADIUS * Math.cos(rad);
      const vy = cy + HS_HEX_RADIUS * Math.sin(rad);
      const v = getOrCreateVertex(vx, vy);
      vertexIds.push(v.id);
      points.push([v.x, v.y]);
      if (!v.adjHexes.includes(id)) v.adjHexes.push(id);
    }
    for (let i = 0; i < 6; i++) {
      getOrCreateEdge(vertexIds[i], vertexIds[(i + 1) % 6]);
    }
    hexBase.push({ id, q, r, cx: Math.round(cx * 10) / 10, cy: Math.round(cy * 10) / 10, vertexIds, points });
  });

  return { vertices, edges, hexBase };
}

export const HS_TOPOLOGY = assignPorts(buildTopology());

function assignPorts(topo: ReturnType<typeof buildTopology>) {
  // Mark a few coastal vertices as ports by lowest adjacency count
  const coastal = [...topo.vertices].sort((a, b) => a.adjHexes.length - b.adjHexes.length || a.id - b.id);
  const picks = coastal.slice(0, 6);
  const ports: HsPort[] = [
    { ratio: 3, resource: 'any' },
    { ratio: 2, resource: 'wood' },
    { ratio: 2, resource: 'brick' },
    { ratio: 3, resource: 'any' },
    { ratio: 2, resource: 'wheat' },
    { ratio: 2, resource: 'ore' },
  ];
  picks.forEach((v, i) => { topo.vertices[v.id] = { ...topo.vertices[v.id], port: ports[i] }; });
  return topo;
}

function buildDevDeck(seed: number): HsDevKind[] {
  const cards: HsDevKind[] = [];
  for (let i = 0; i < 5; i++) cards.push('knight');
  for (let i = 0; i < 2; i++) cards.push('vp');
  cards.push('plenty', 'monopoly', 'roads');
  const [shuffled] = shuffle(cards, seed);
  return shuffled;
}

export function emptyRes(): HsResMap {
  return { wood: 0, brick: 0, wool: 0, wheat: 0, ore: 0 };
}

export function totalResources(r: HsResMap): number {
  return r.wood + r.brick + r.wool + r.wheat + r.ore;
}

export function hasResources(have: HsResMap, cost: HsResMap): boolean {
  return HS_RESOURCES.every((k) => have[k] >= cost[k]);
}

function nextRng(seed: number): [number, number] {
  const s = (Math.imul(seed | 0, 1664525) + 1013904223) >>> 0;
  return [s, s / 4294967296];
}

function shuffle<T>(items: T[], seed: number): [T[], number] {
  const arr = [...items];
  let rng = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    const [next, r] = nextRng(rng);
    rng = next;
    const j = Math.floor(r * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return [arr, rng];
}

function pushLog(log: string[], msg: string): string[] {
  const next = [...log, msg];
  return next.length > 30 ? next.slice(next.length - 30) : next;
}

export function createHexSettlers(mode: HsMode = 'ai', playerCount = 3, seed = 20261231): HsState {
  const count = Math.max(2, Math.min(4, Math.floor(playerCount)));
  let rng = (seed >>> 0) || 1;

  // 7 hexes: 1 desert + 5 distinct resources + 1 bonus resource (wood/wheat/brick)
  const [rngExtra, rExtra] = nextRng(rng);
  rng = rngExtra;
  const bonusPool: HsResource[] = ['wood', 'wheat', 'brick'];
  const extraRes = bonusPool[Math.floor(rExtra * bonusPool.length)];
  const [terrains, r1] = shuffle<HsTerrain>(['wood', 'brick', 'wool', 'wheat', 'ore', extraRes, 'desert'], rng);
  const [numbers, r2] = shuffle<number>([4, 5, 6, 8, 9, 10], r1);
  rng = r2;

  let numIdx = 0;
  let robberHex = 0;
  const hexes: HsHex[] = HS_TOPOLOGY.hexBase.map((base, idx) => {
    const terrain = terrains[idx];
    if (terrain === 'desert') {
      robberHex = idx;
      return { ...base, terrain, number: null };
    }
    return { ...base, terrain, number: numbers[numIdx++] };
  });

  const players: HsPlayer[] = [];
  for (let i = 0; i < count; i++) {
    const isAi = mode === 'ai' && i > 0;
    players.push({
      id: i,
      name: isAi ? `电脑 ${i}` : mode === 'ai' ? '你' : `玩家 ${i + 1}`,
      ai: isAi,
      color: HS_PLAYER_COLORS[i],
      resources: emptyRes(),
      devCards: [],
      knightsPlayed: 0,
      vpCards: 0,
    });
  }

  // Snake draft: 0..n-1 then n-1..0
  const setupOrder: number[] = [];
  for (let i = 0; i < count; i++) setupOrder.push(i);
  for (let i = count - 1; i >= 0; i--) setupOrder.push(i);

  return {
    mode,
    targetVp: HS_TARGET_VP,
    players,
    hexes,
    robberHex,
    buildings: {},
    roads: {},
    longestRoadHolder: null,
    longestRoadLen: 0,
    largestArmyHolder: null,
    devDeck: buildDevDeck(rng),
    trade: null,
    setupOrder,
    setupIndex: 0,
    lastSetupVertex: null,
    turn: setupOrder[0],
    round: 1,
    phase: 'setup_settlement',
    lastDice: null,
    winner: null,
    winReason: '',
    log: [`新局开始：${count} 人蛇形开局，每人免费放 2 座村落与 2 条道路，率先达到 ${HS_TARGET_VP} 分获胜。`],
    rng,
  };
}

export function computeLongestRoadForPlayer(state: HsState, playerId: number): number {
  const playerEdges = HS_TOPOLOGY.edges.filter((e) => state.roads[e.id] === playerId);
  if (playerEdges.length === 0) return 0;

  const adj = new Map<number, HsEdge[]>();
  for (const e of playerEdges) {
    if (!adj.has(e.v1)) adj.set(e.v1, []);
    if (!adj.has(e.v2)) adj.set(e.v2, []);
    adj.get(e.v1)!.push(e);
    adj.get(e.v2)!.push(e);
  }

  let best = 0;
  const used = new Set<number>();

  const dfs = (v: number, len: number) => {
    if (len > best) best = len;
    // Opponent settlement/city breaks passing through v (unless len === 0, starting there)
    const b = state.buildings[v];
    if (len > 0 && b && b.owner !== playerId) return;

    const edges = adj.get(v) ?? [];
    for (const e of edges) {
      if (used.has(e.id)) continue;
      used.add(e.id);
      const nextV = e.v1 === v ? e.v2 : e.v1;
      dfs(nextV, len + 1);
      used.delete(e.id);
    }
  };

  for (const v of adj.keys()) {
    dfs(v, 0);
  }
  return best;
}

export function playerVP(state: HsState, playerId: number): number {
  let vp = 0;
  for (const b of Object.values(state.buildings)) {
    if (b.owner === playerId) vp += b.level;
  }
  if (state.longestRoadHolder === playerId) vp += 2;
  if (state.largestArmyHolder === playerId) vp += 2;
  vp += state.players[playerId]?.vpCards ?? 0;
  return vp;
}

function updateLongestRoadAndWin(state: HsState): HsState {
  let holder = state.longestRoadHolder;
  let maxLen = state.longestRoadLen;
  let log = state.log;

  // Recompute holder's current length in case split
  if (holder !== null) {
    const curLen = computeLongestRoadForPlayer(state, holder);
    if (curLen < HS_LONGEST_ROAD_MIN) {
      holder = null;
      maxLen = 0;
    } else {
      maxLen = curLen;
    }
  }

  for (const p of state.players) {
    const len = computeLongestRoadForPlayer(state, p.id);
    if (len >= HS_LONGEST_ROAD_MIN && (holder === null || (p.id !== holder && len > maxLen))) {
      holder = p.id;
      maxLen = len;
      log = pushLog(log, `${p.name} 达成「最长道路」（${len} 条），获得 +2 胜利分！`);
    } else if (p.id === holder && len > maxLen) {
      maxLen = len;
    }
  }

  let next: HsState = { ...state, longestRoadHolder: holder, longestRoadLen: maxLen, log };
  for (const p of next.players) {
    const vp = playerVP(next, p.id);
    if (vp >= next.targetVp) {
      return {
        ...next,
        phase: 'over',
        winner: p.id,
        winReason: `${p.name} 达到 ${vp} 胜利分，赢得六角拓荒！`,
        log: pushLog(next.log, `${p.name} 率先达到 ${vp} 分获胜！`),
      };
    }
  }
  return next;
}

export function legalSetupSettlements(state: HsState): number[] {
  return HS_TOPOLOGY.vertices
    .filter((v) => !state.buildings[v.id] && v.adjVertices.every((n) => !state.buildings[n]))
    .map((v) => v.id);
}

export function legalSetupRoads(state: HsState): number[] {
  if (state.lastSetupVertex === null) return [];
  const v = HS_TOPOLOGY.vertices[state.lastSetupVertex];
  return v.adjEdges.filter((eid) => state.roads[eid] === undefined);
}

export function legalBuildRoads(state: HsState, playerId: number): number[] {
  return HS_TOPOLOGY.edges
    .filter((e) => {
      if (state.roads[e.id] !== undefined) return false;
      const connectsVertex = (vid: number) => {
        const b = state.buildings[vid];
        if (b && b.owner === playerId) return true;
        if (b && b.owner !== playerId) return false; // blocked by opponent
        return HS_TOPOLOGY.vertices[vid].adjEdges.some((eid) => state.roads[eid] === playerId);
      };
      return connectsVertex(e.v1) || connectsVertex(e.v2);
    })
    .map((e) => e.id);
}

export function legalBuildSettlements(state: HsState, playerId: number): number[] {
  return HS_TOPOLOGY.vertices
    .filter((v) => {
      if (state.buildings[v.id]) return false;
      if (v.adjVertices.some((n) => state.buildings[n])) return false;
      return v.adjEdges.some((eid) => state.roads[eid] === playerId);
    })
    .map((v) => v.id);
}

export function legalUpgradeCities(state: HsState, playerId: number): number[] {
  return Object.entries(state.buildings)
    .filter(([, b]) => b.owner === playerId && b.level === 1)
    .map(([vid]) => Number(vid));
}

export function placeSetupSettlement(state: HsState, vertexId: number): HsState {
  if (state.phase !== 'setup_settlement' || state.winner !== null) return state;
  if (!legalSetupSettlements(state).includes(vertexId)) return state;
  const pid = state.turn;
  const buildings = { ...state.buildings, [vertexId]: { owner: pid, level: 1 as const } };
  let players = state.players;
  let log = pushLog(state.log, `${state.players[pid].name} 放置了开局村落。`);

  // Second setup round grants initial resources from adjacent non-desert hexes
  if (state.setupIndex >= state.players.length) {
    const gained: HsResource[] = [];
    const nextRes = { ...state.players[pid].resources };
    for (const hid of HS_TOPOLOGY.vertices[vertexId].adjHexes) {
      const hex = state.hexes[hid];
      if (hex.terrain !== 'desert') {
        nextRes[hex.terrain] += 1;
        gained.push(hex.terrain);
      }
    }
    players = state.players.map((p, i) => (i === pid ? { ...p, resources: nextRes } : p));
    if (gained.length > 0) {
      log = pushLog(log, `${state.players[pid].name} 获得初始资源：${gained.map((g) => HS_RES_INFO[g].short).join('、')}。`);
    }
  }

  return {
    ...state,
    players,
    buildings,
    lastSetupVertex: vertexId,
    phase: 'setup_road',
    log,
  };
}

export function placeSetupRoad(state: HsState, edgeId: number): HsState {
  if (state.phase !== 'setup_road' || state.winner !== null) return state;
  if (!legalSetupRoads(state).includes(edgeId)) return state;
  const pid = state.turn;
  const roads = { ...state.roads, [edgeId]: pid };
  const nextSetupIndex = state.setupIndex + 1;
  const done = nextSetupIndex >= state.setupOrder.length;

  const next: HsState = {
    ...state,
    roads,
    setupIndex: nextSetupIndex,
    lastSetupVertex: null,
    turn: done ? 0 : state.setupOrder[nextSetupIndex],
    phase: done ? 'roll' : 'setup_settlement',
    log: pushLog(state.log, done ? '开局放置完成，正式回合开始！' : `${state.players[pid].name} 建好了开局道路。`),
  };
  return updateLongestRoadAndWin(next);
}

export function rollHexDice(state: HsState): HsState {
  if (state.phase !== 'roll' || state.winner !== null) return state;
  const [rng1, r1] = nextRng(state.rng);
  const [rng2, r2] = nextRng(rng1);
  const d1 = Math.floor(r1 * 6) + 1;
  const d2 = Math.floor(r2 * 6) + 1;
  const sum = d1 + d2;
  const roller = state.players[state.turn];
  let players = state.players.map((p) => ({ ...p, resources: { ...p.resources } }));
  let log = pushLog(state.log, `${roller.name} 掷出 ${d1}+${d2}=${sum}。`);

  if (sum === 7) {
    // Players with > 7 resources auto-discard half (rounded down)
    for (const p of players) {
      const tot = totalResources(p.resources);
      if (tot > 7) {
        let toDrop = Math.floor(tot / 2);
        while (toDrop > 0) {
          const topRes = [...HS_RESOURCES].sort((a, b) => p.resources[b] - p.resources[a])[0];
          if (p.resources[topRes] <= 0) break;
          p.resources[topRes] -= 1;
          toDrop--;
        }
        log = pushLog(log, `${p.name} 手牌超过 7 张，被强盗掠走一半资源。`);
      }
    }
    return {
      ...state,
      players,
      lastDice: [d1, d2],
      phase: 'robber',
      rng: rng2,
      log: pushLog(log, `请 ${roller.name} 点选一个新地块移动强盗。`),
    };
  }

  // Produce resources on matching hexes not blocked by robber
  const gains: Record<number, HsResource[]> = {};
  for (const hex of state.hexes) {
    if (hex.number !== sum || hex.id === state.robberHex || hex.terrain === 'desert') continue;
    for (const vid of hex.vertexIds) {
      const b = state.buildings[vid];
      if (!b) continue;
      players[b.owner].resources[hex.terrain] += b.level;
      if (!gains[b.owner]) gains[b.owner] = [];
      for (let k = 0; k < b.level; k++) gains[b.owner].push(hex.terrain);
    }
  }
  const summary = Object.entries(gains)
    .map(([pid, list]) => `${players[Number(pid)].name}+${list.map((g) => HS_RES_INFO[g].short).join('')}`)
    .join('，');
  if (summary) {
    log = pushLog(log, `产出：${summary}。`);
  } else {
    log = pushLog(log, '本次点数无相邻产出。');
  }

  return {
    ...state,
    players,
    lastDice: [d1, d2],
    phase: 'action',
    rng: rng2,
    log,
  };
}

export function moveRobber(state: HsState, hexId: number): HsState {
  if (state.phase !== 'robber' || state.winner !== null) return state;
  if (hexId < 0 || hexId >= state.hexes.length || hexId === state.robberHex) return state;

  const pid = state.turn;
  const players = state.players.map((p) => ({ ...p, resources: { ...p.resources } }));
  const hex = state.hexes[hexId];
  let rng = state.rng;
  let log = pushLog(state.log, `${players[pid].name} 将强盗移至「${HS_RES_INFO[hex.terrain].name}${hex.number ?? ''}」。`);

  // Find opponent adjacent to hex with resources
  const victimIds = Array.from(
    new Set(
      hex.vertexIds
        .map((vid) => state.buildings[vid]?.owner)
        .filter((o): o is number => o !== undefined && o !== pid && totalResources(players[o].resources) > 0),
    ),
  );

  if (victimIds.length > 0) {
    const [r1, f1] = nextRng(rng);
    const victimId = victimIds[Math.floor(f1 * victimIds.length)];
    const pool: HsResource[] = [];
    for (const r of HS_RESOURCES) {
      for (let i = 0; i < players[victimId].resources[r]; i++) pool.push(r);
    }
    const [r2, f2] = nextRng(r1);
    rng = r2;
    const stolen = pool[Math.floor(f2 * pool.length)];
    if (stolen) {
      players[victimId].resources[stolen] -= 1;
      players[pid].resources[stolen] += 1;
      log = pushLog(log, `${players[pid].name} 从 ${players[victimId].name} 处顺走了 1 份${HS_RES_INFO[stolen].name}。`);
    }
  }

  return {
    ...state,
    players,
    robberHex: hexId,
    phase: 'action',
    rng,
    log,
  };
}

function spend(have: HsResMap, cost: HsResMap): HsResMap {
  return {
    wood: have.wood - cost.wood,
    brick: have.brick - cost.brick,
    wool: have.wool - cost.wool,
    wheat: have.wheat - cost.wheat,
    ore: have.ore - cost.ore,
  };
}

export function buildRoad(state: HsState, edgeId: number): HsState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  const pid = state.turn;
  const p = state.players[pid];
  if (!hasResources(p.resources, HS_COSTS.road)) return state;
  if (!legalBuildRoads(state, pid).includes(edgeId)) return state;

  const players = state.players.map((pl, i) => (i === pid ? { ...pl, resources: spend(pl.resources, HS_COSTS.road) } : pl));
  const roads = { ...state.roads, [edgeId]: pid };
  return updateLongestRoadAndWin({
    ...state,
    players,
    roads,
    log: pushLog(state.log, `${p.name} 修建了 1 条道路。`),
  });
}

export function buildSettlement(state: HsState, vertexId: number): HsState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  const pid = state.turn;
  const p = state.players[pid];
  if (!hasResources(p.resources, HS_COSTS.settlement)) return state;
  if (!legalBuildSettlements(state, pid).includes(vertexId)) return state;

  const players = state.players.map((pl, i) => (i === pid ? { ...pl, resources: spend(pl.resources, HS_COSTS.settlement) } : pl));
  const buildings = { ...state.buildings, [vertexId]: { owner: pid, level: 1 as const } };
  return updateLongestRoadAndWin({
    ...state,
    players,
    buildings,
    log: pushLog(state.log, `${p.name} 建造了 1 座新村落（+1 分）。`),
  });
}

export function upgradeCity(state: HsState, vertexId: number): HsState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  const pid = state.turn;
  const p = state.players[pid];
  if (!hasResources(p.resources, HS_COSTS.city)) return state;
  if (!legalUpgradeCities(state, pid).includes(vertexId)) return state;

  const players = state.players.map((pl, i) => (i === pid ? { ...pl, resources: spend(pl.resources, HS_COSTS.city) } : pl));
  const buildings = { ...state.buildings, [vertexId]: { owner: pid, level: 2 as const } };
  return updateLongestRoadAndWin({
    ...state,
    players,
    buildings,
    log: pushLog(state.log, `${p.name} 将村落升级为城镇（+1 分，双倍产出）。`),
  });
}

export function bankTradeRate(state: HsState, playerId: number, give: HsResource): number {
  let best = 4;
  for (const [vid, b] of Object.entries(state.buildings)) {
    if (b.owner !== playerId) continue;
    const port = HS_TOPOLOGY.vertices[Number(vid)]?.port;
    if (!port) continue;
    if (port.resource === 'any') best = Math.min(best, port.ratio);
    else if (port.resource === give) best = Math.min(best, port.ratio);
  }
  return best;
}

export function bankTrade(state: HsState, give: HsResource, receive: HsResource): HsState {
  if (state.phase !== 'action' || state.winner !== null || give === receive) return state;
  const pid = state.turn;
  const p = state.players[pid];
  const rate = bankTradeRate(state, pid, give);
  if (p.resources[give] < rate) return state;
  const nextRes = { ...p.resources, [give]: p.resources[give] - rate, [receive]: p.resources[receive] + 1 };
  const players = state.players.map((pl, i) => (i === pid ? { ...pl, resources: nextRes } : pl));
  return {
    ...state,
    players,
    log: pushLog(state.log, p.name + ' 向银行 ' + rate + ':1 兑换：' + rate + HS_RES_INFO[give].short + ' → 1' + HS_RES_INFO[receive].short + '。'),
  };
}

export function endHexTurn(state: HsState): HsState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  const nextTurn = (state.turn + 1) % state.players.length;
  return {
    ...state,
    turn: nextTurn,
    round: nextTurn === 0 ? state.round + 1 : state.round,
    phase: 'roll',
  };
}

function pipWeight(num: number | null): number {
  if (!num) return 0;
  return 6 - Math.abs(7 - num);
}

function vertexScore(state: HsState, vid: number): number {
  const v = HS_TOPOLOGY.vertices[vid];
  let score = 0;
  const seen = new Set<string>();
  for (const hid of v.adjHexes) {
    const h = state.hexes[hid];
    if (h.terrain === 'desert') continue;
    score += pipWeight(h.number) * 2;
    if (!seen.has(h.terrain)) {
      seen.add(h.terrain);
      score += 3;
    }
  }
  return score;
}

export function aiStepHexSettlers(state: HsState): HsState {
  if (state.winner !== null) return state;
  const pid = state.turn;
  const p = state.players[pid];
  if (!p || !p.ai) return state;

  if (state.phase === 'setup_settlement') {
    const spots = legalSetupSettlements(state).sort((a, b) => vertexScore(state, b) - vertexScore(state, a));
    return placeSetupSettlement(state, spots[0]);
  }
  if (state.phase === 'setup_road') {
    const edges = legalSetupRoads(state);
    return placeSetupRoad(state, edges[0]);
  }
  if (state.phase === 'roll') {
    return rollHexDice(state);
  }
  if (state.phase === 'robber') {
    const candidates = state.hexes
      .filter((h) => h.id !== state.robberHex)
      .sort((a, b) => {
        const oppCount = (h: HsHex) =>
          h.vertexIds.filter((vid) => {
            const bld = state.buildings[vid];
            return bld && bld.owner !== pid;
          }).length;
        const ownCount = (h: HsHex) =>
          h.vertexIds.filter((vid) => state.buildings[vid]?.owner === pid).length;
        const sa = oppCount(a) * 10 - ownCount(a) * 12 + pipWeight(a.number);
        const sb = oppCount(b) * 10 - ownCount(b) * 12 + pipWeight(b.number);
        return sb - sa;
      });
    return moveRobber(state, candidates[0].id);
  }

  // Action phase
  if (hasResources(p.resources, HS_COSTS.city)) {
    const cities = legalUpgradeCities(state, pid).sort((a, b) => vertexScore(state, b) - vertexScore(state, a));
    if (cities.length > 0) return upgradeCity(state, cities[0]);
  }
  if (hasResources(p.resources, HS_COSTS.settlement)) {
    const spots = legalBuildSettlements(state, pid).sort((a, b) => vertexScore(state, b) - vertexScore(state, a));
    if (spots.length > 0) return buildSettlement(state, spots[0]);
  }
  if (hasResources(p.resources, HS_COSTS.road)) {
    const roads = legalBuildRoads(state, pid);
    const hasSettlementSpots = legalBuildSettlements(state, pid).length > 0;
    const myRoadLen = computeLongestRoadForPlayer(state, pid);
    if (roads.length > 0 && (!hasSettlementSpots || myRoadLen < HS_LONGEST_ROAD_MIN || state.longestRoadHolder !== pid)) {
      return buildRoad(state, roads[0]);
    }
  }
  // 4:1 bank trade if overflowing
  const surplus = HS_RESOURCES.find((r) => p.resources[r] >= 4);
  if (surplus) {
    const needOrder: HsResource[] =
      legalUpgradeCities(state, pid).length > 0 && p.resources.ore + p.resources.wheat >= 3
        ? ['ore', 'wheat', 'wood', 'brick', 'wool']
        : ['wood', 'brick', 'wheat', 'wool', 'ore'];
    const want = needOrder.find((r) => r !== surplus && p.resources[r] < 2) ?? HS_RESOURCES.find((r) => r !== surplus)!;
    return bankTrade(state, surplus, want);
  }

  return endHexTurn(state);
}

export function getHexSettlersHint(state: HsState): string {
  if (state.winner !== null) return state.winReason;
  const pid = state.turn;
  const p = state.players[pid];
  if (state.phase === 'setup_settlement') {
    const best = legalSetupSettlements(state).sort((a, b) => vertexScore(state, b) - vertexScore(state, a))[0];
    const adjNames = best !== undefined
      ? HS_TOPOLOGY.vertices[best].adjHexes
          .map((hid) => state.hexes[hid])
          .filter((h) => h.terrain !== 'desert')
          .map((h) => `${HS_RES_INFO[h.terrain].short}${h.number}`)
          .join('/')
      : '';
    return `建议将开局村落放在高产出交点（如靠近 ${adjNames || '6/8 点数'} 的顶点）。`;
  }
  if (state.phase === 'setup_road') {
    return '请点击刚建村落旁的一条亮起边修建开局道路，朝空旷高产顶点延伸。';
  }
  if (state.phase === 'roll') {
    return `轮到 ${p.name} 掷双骰产资源。`;
  }
  if (state.phase === 'robber') {
    return '建议把强盗移到对手村落密集且点数接近 6/8 的地块，顺走对方资源。';
  }
  if (hasResources(p.resources, HS_COSTS.city) && legalUpgradeCities(state, pid).length > 0) {
    return '资源足够升级城镇（2麦+3矿），可立即 +1 分并让相邻地块双倍产出！';
  }
  if (hasResources(p.resources, HS_COSTS.settlement) && legalBuildSettlements(state, pid).length > 0) {
    return '资源足够建造新村落（木+砖+羊+麦），建议立刻扩建拿 +1 分！';
  }
  if (hasResources(p.resources, HS_COSTS.road) && legalBuildRoads(state, pid).length > 0) {
    return '可修建道路（木+砖）开辟新村落点位，或冲击 4 条连续路的「最长道路」(+2分)。';
  }
  const surplus = HS_RESOURCES.find((r) => p.resources[r] >= 4);
  if (surplus) {
    return `${HS_RES_INFO[surplus].name}已有 ${p.resources[surplus]} 份，可用银行 4:1 兑换紧缺资源。`;
  }
  return '当前暂无可建项目，建议直接结束回合积攒下一轮产出。';
}

function isResMap(x: unknown): x is HsResMap {
  if (!isObj(x)) return false;
  return HS_RESOURCES.every((k) => isInt(x[k], 0, 200));
}

export function buyDevCard(state: HsState): HsState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  if (!state.devDeck.length) return state;
  const pid = state.turn;
  const p = state.players[pid];
  if (!hasResources(p.resources, HS_COSTS.devcard)) return state;
  const card = state.devDeck[0];
  const deck = state.devDeck.slice(1);
  const players = state.players.map((pl, i) => {
    if (i !== pid) return pl;
    const resources = spend(pl.resources, HS_COSTS.devcard);
    if (card === 'vp') return { ...pl, resources, vpCards: pl.vpCards + 1, devCards: pl.devCards };
    return { ...pl, resources, devCards: [...pl.devCards, card] };
  });
  return {
    ...state,
    players,
    devDeck: deck,
    log: pushLog(state.log, p.name + (card === 'vp' ? ' 买到胜利点卡（隐分+1）。' : ' 购买发展卡：' + cardLabel(card) + '。')),
  };
}

function cardLabel(k: HsDevKind): string {
  if (k === 'knight') return '骑士';
  if (k === 'vp') return '胜利点';
  if (k === 'plenty') return '丰收年';
  if (k === 'monopoly') return '垄断';
  return '道路建设';
}

export function playDevCard(state: HsState, kind: HsDevKind, arg?: HsResource): HsState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  const pid = state.turn;
  const p = state.players[pid];
  const idx = p.devCards.indexOf(kind);
  if (idx < 0) return state;
  let players = state.players.map((pl, i) => {
    if (i !== pid) return pl;
    const devCards = [...pl.devCards];
    devCards.splice(idx, 1);
    return { ...pl, devCards };
  });
  let next: HsState = { ...state, players, log: pushLog(state.log, p.name + ' 打出发展卡：' + cardLabel(kind) + '。') };
  if (kind === 'knight') {
    players = next.players.map((pl, i) => (i === pid ? { ...pl, knightsPlayed: pl.knightsPlayed + 1 } : pl));
    next = { ...next, players, phase: 'robber' };
    // largest army
    const me = players[pid].knightsPlayed;
    if (me >= 3 && (next.largestArmyHolder === null || me > (players[next.largestArmyHolder!]?.knightsPlayed ?? 0))) {
      next = { ...next, largestArmyHolder: pid, log: pushLog(next.log, p.name + ' 获得最大军队。') };
    }
    return updateLongestRoadAndWin(next);
  }
  if (kind === 'plenty') {
    // grant wood+wheat lite
    players = next.players.map((pl, i) => i === pid ? { ...pl, resources: { ...pl.resources, wood: pl.resources.wood + 1, wheat: pl.resources.wheat + 1 } } : pl);
    return updateLongestRoadAndWin({ ...next, players });
  }
  if (kind === 'monopoly' && arg) {
    let gained = 0;
    players = next.players.map((pl, i) => {
      if (i === pid) return pl;
      const take = pl.resources[arg];
      gained += take;
      return { ...pl, resources: { ...pl.resources, [arg]: 0 } };
    });
    players = players.map((pl, i) => i === pid ? { ...pl, resources: { ...pl.resources, [arg]: pl.resources[arg] + gained } } : pl);
    return updateLongestRoadAndWin({ ...next, players, log: pushLog(next.log, p.name + ' 垄断 ' + HS_RES_INFO[arg].short + ' 共 ' + gained + '。') });
  }
  if (kind === 'roads') {
    // refund cost of two roads into hand as free build tokens via wood+brick
    players = next.players.map((pl, i) => i === pid ? { ...pl, resources: { ...pl.resources, wood: pl.resources.wood + 2, brick: pl.resources.brick + 2 } } : pl);
    return updateLongestRoadAndWin({ ...next, players, log: pushLog(next.log, p.name + ' 获得修路资源（相当于两条免费路材料）。') });
  }
  return next;
}

export function proposeHexTrade(state: HsState, to: number, give: Partial<HsResMap>, want: Partial<HsResMap>): HsState {
  if (state.phase !== 'action' || state.winner !== null) return state;
  const from = state.turn;
  if (to === from || to < 0 || to >= state.players.length) return state;
  return {
    ...state,
    phase: 'trade',
    trade: { from, to, give, want },
    log: pushLog(state.log, state.players[from].name + ' 向 ' + state.players[to].name + ' 发起资源交易。'),
  };
}

export function resolveHexTrade(state: HsState, accept: boolean): HsState {
  if (state.phase !== 'trade' || !state.trade) return state;
  const offer = state.trade;
  if (!accept) return { ...state, phase: 'action', trade: null, log: pushLog(state.log, state.players[offer.to].name + ' 拒绝交易。') };
  const from = state.players[offer.from];
  const to = state.players[offer.to];
  for (const k of HS_RESOURCES) {
    const g = offer.give[k] ?? 0;
    const w = offer.want[k] ?? 0;
    if (from.resources[k] < g || to.resources[k] < w) return { ...state, phase: 'action', trade: null };
  }
  const players = state.players.map((pl, i) => {
    if (i !== offer.from && i !== offer.to) return pl;
    const resources = { ...pl.resources };
    for (const k of HS_RESOURCES) {
      const g = offer.give[k] ?? 0;
      const w = offer.want[k] ?? 0;
      if (i === offer.from) { resources[k] = resources[k] - g + w; }
      else { resources[k] = resources[k] - w + g; }
    }
    return { ...pl, resources };
  });
  return { ...state, players, phase: 'action', trade: null, log: pushLog(state.log, '交易达成。') };
}
export function validateHexSettlersSave(data: unknown): HsState | null {
  if (!isObj(data)) return null;
  if (!oneOf(data.mode, ['ai', 'pass'] as const)) return null;
  if (!isInt(data.targetVp, 4, 20)) return null;
  if (!isInt(data.robberHex, 0, HS_TOPOLOGY.hexBase.length - 1)) return null;
  if (!isInt(data.longestRoadLen, 0, 30)) return null;
  if (!isInt(data.setupIndex, 0, 8)) return null;
  if (!isInt(data.round, 1, 10000)) return null;
  if (!oneOf(data.phase, ['setup_settlement', 'setup_road', 'roll', 'robber', 'action', 'trade', 'over'] as const)) return null;
  if (!isStr(data.winReason, 300)) return null;
  if (!isStrArr(data.log, 60)) return null;
  if (!isInt(data.rng, 0, 0xffffffff)) return null;

  if (!isArr(data.players, (item) => {
    if (!isObj(item)) return false;
    return (
      isInt(item.id, 0, 3) &&
      isStr(item.name, 40) &&
      isBool(item.ai) &&
      isStr(item.color, 30) &&
      isResMap(item.resources)
    );
  }, 4, 2)) return null;

  const players = (data.players as HsPlayer[]).map((pl) => ({
    ...pl,
    resources: pl.resources,
    devCards: Array.isArray((pl as HsPlayer).devCards) ? (pl as HsPlayer).devCards : [],
    knightsPlayed: typeof (pl as HsPlayer).knightsPlayed === 'number' ? (pl as HsPlayer).knightsPlayed : 0,
    vpCards: typeof (pl as HsPlayer).vpCards === 'number' ? (pl as HsPlayer).vpCards : 0,
  }));
  if (!isInt(data.turn, 0, players.length - 1)) return null;
  if (data.winner !== null && !isInt(data.winner, 0, players.length - 1)) return null;
  if (data.longestRoadHolder !== null && !isInt(data.longestRoadHolder, 0, players.length - 1)) return null;
  if (data.lastSetupVertex !== null && !isInt(data.lastSetupVertex, 0, HS_TOPOLOGY.vertices.length - 1)) return null;
  if (!isArr(data.setupOrder, (v) => isInt(v, 0, players.length - 1), 8, 4)) return null;

  if (data.lastDice !== null) {
    if (!isArr(data.lastDice, (d) => isInt(d, 1, 6), 2, 2)) return null;
  }

  if (!isArr(data.hexes, (h) => {
    if (!isObj(h)) return false;
    return (
      isInt(h.id, 0, 6) &&
      oneOf(h.terrain, ['wood', 'brick', 'wool', 'wheat', 'ore', 'desert'] as const) &&
      (h.number === null || isInt(h.number, 2, 12))
    );
  }, 7, 7)) return null;

  // Rebuild hex geometry from static topology to prevent tampered coordinates
  const hexes: HsHex[] = HS_TOPOLOGY.hexBase.map((base, idx) => {
    const saved = (data.hexes as Array<{ terrain: HsTerrain; number: number | null }>)[idx];
    return { ...base, terrain: saved.terrain, number: saved.number };
  });

  if (!isObj(data.buildings) || !isObj(data.roads)) return null;
  const buildings: Record<number, HsBuilding> = {};
  for (const [k, v] of Object.entries(data.buildings)) {
    const vid = Number(k);
    if (!isInt(vid, 0, HS_TOPOLOGY.vertices.length - 1)) return null;
    if (!isObj(v) || !isInt(v.owner, 0, players.length - 1) || !oneOf(v.level, [1, 2] as const)) return null;
    buildings[vid] = { owner: v.owner, level: v.level };
  }

  const roads: Record<number, number> = {};
  for (const [k, v] of Object.entries(data.roads)) {
    const eid = Number(k);
    if (!isInt(eid, 0, HS_TOPOLOGY.edges.length - 1)) return null;
    if (!isInt(v, 0, players.length - 1)) return null;
    roads[eid] = v;
  }

  return {
    mode: data.mode,
    targetVp: data.targetVp,
    players,
    hexes,
    robberHex: data.robberHex,
    buildings,
    roads,
    longestRoadHolder: data.longestRoadHolder as number | null,
    longestRoadLen: data.longestRoadLen,
    largestArmyHolder: (data as { largestArmyHolder?: number | null }).largestArmyHolder ?? null,
    devDeck: Array.isArray((data as { devDeck?: unknown }).devDeck) ? ((data as { devDeck: HsDevKind[] }).devDeck) : [],
    trade: null,
    setupOrder: data.setupOrder as number[],
    setupIndex: data.setupIndex,
    lastSetupVertex: data.lastSetupVertex as number | null,
    turn: data.turn,
    round: data.round,
    phase: data.phase,
    lastDice: data.lastDice as [number, number] | null,
    winner: data.winner as number | null,
    winReason: data.winReason,
    log: data.log as string[],
    rng: data.rng,
  };
}
