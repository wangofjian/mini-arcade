export interface DominoTile {
  id: string;
  name: string;
  top: number;    // 上半点数 1..6
  bottom: number; // 下半点数 1..6
  points: number; // 牌面总点数 (top + bottom)
  suit: 'civil' | 'military';
  pairKey: string; // 成对标识（如 tian, di, za9, supreme 等）
  singleRank: number; // 单牌大小排行，越大越强
}

export interface PaiGowPairEval {
  tier: number;       // 越大越强：至尊宝 100，双天 99 ... 点数 0..9
  label: string;
  points: number;     // 0..9 (特殊牌型也为参考值)
  highTileRank: number;
}

// 32 张传统骨牌：11 对文牌（22 张）+ 10 张武牌
export function createPaiGowDeck(): DominoTile[] {
  const civilSpecs: Array<[string, string, number, number, number]> = [
    ['tian', '天牌', 6, 6, 16],
    ['di', '地牌', 1, 1, 15],
    ['ren', '人牌', 4, 4, 14],
    ['e', '鹅牌', 1, 3, 13],
    ['mei', '梅花', 5, 5, 12],
    ['chang3', '长三', 3, 3, 11],
    ['bandeng', '板凳', 2, 2, 10],
    ['futou', '斧头', 5, 6, 9],
    ['hongtou', '红头', 4, 6, 8],
    ['gaojiao', '高脚七', 1, 6, 7],
    ['linglin', '零霖六', 1, 5, 6],
  ];

  const deck: DominoTile[] = [];
  for (const [key, name, top, bottom, singleRank] of civilSpecs) {
    for (let copy = 1; copy <= 2; copy++) {
      deck.push({
        id: `${key}-${copy}`,
        name,
        top,
        bottom,
        points: top + bottom,
        suit: 'civil',
        pairKey: key,
        singleRank,
      });
    }
  }

  const militarySpecs: Array<[string, string, number, number, string, number]> = [
    ['za9-a', '杂九(3-6)', 3, 6, 'za9', 5],
    ['za9-b', '杂九(4-5)', 4, 5, 'za9', 5],
    ['za8-a', '杂八(2-6)', 2, 6, 'za8', 4],
    ['za8-b', '杂八(3-5)', 3, 5, 'za8', 4],
    ['za7-a', '杂七(2-5)', 2, 5, 'za7', 3],
    ['za7-b', '杂七(3-4)', 3, 4, 'za7', 3],
    ['za5-a', '杂五(1-4)', 1, 4, 'za5', 2],
    ['za5-b', '杂五(2-3)', 2, 3, 'za5', 2],
    ['er4', '二四(大猴)', 2, 4, 'supreme', 1],
    ['ding3', '丁三(细猴)', 1, 2, 'supreme', 1],
  ];

  for (const [id, name, top, bottom, pairKey, singleRank] of militarySpecs) {
    deck.push({
      id,
      name,
      top,
      bottom,
      points: top + bottom,
      suit: 'military',
      pairKey,
      singleRank,
    });
  }

  return deck;
}

export function shuffleDominoes(deck: DominoTile[], rng: () => number = Math.random): DominoTile[] {
  const arr = deck.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const PAIR_TIERS: Record<string, { tier: number; label: string }> = {
  supreme: { tier: 100, label: '至尊宝' },
  tian: { tier: 99, label: '双天' },
  di: { tier: 98, label: '双地' },
  ren: { tier: 97, label: '双人' },
  e: { tier: 96, label: '双鹅' },
  mei: { tier: 95, label: '双梅' },
  chang3: { tier: 94, label: '双长三' },
  bandeng: { tier: 93, label: '双板凳' },
  futou: { tier: 92, label: '双斧头' },
  hongtou: { tier: 91, label: '双红头' },
  gaojiao: { tier: 90, label: '双高脚' },
  linglin: { tier: 89, label: '双零霖' },
  za9: { tier: 88, label: '杂九' },
  za8: { tier: 87, label: '杂八' },
  za7: { tier: 86, label: '杂七' },
  za5: { tier: 85, label: '杂五' },
};

export function evaluatePaiGowPair(a: DominoTile, b: DominoTile): PaiGowPairEval {
  const highTileRank = Math.max(a.singleRank, b.singleRank);

  // 1. 成对（含至尊宝）
  if (a.pairKey === b.pairKey && PAIR_TIERS[a.pairKey]) {
    const info = PAIR_TIERS[a.pairKey];
    return { tier: info.tier, label: info.label, points: (a.points + b.points) % 10, highTileRank };
  }

  const hasTian = a.pairKey === 'tian' || b.pairKey === 'tian';
  const hasDi = a.pairKey === 'di' || b.pairKey === 'di';
  const other = a.pairKey === 'tian' || a.pairKey === 'di' ? b : a;

  // 2. 天王 / 地王（天牌或地牌 + 9点牌）
  if (hasTian && other.points === 9) {
    return { tier: 80, label: '天王', points: 1, highTileRank };
  }
  if (hasDi && other.points === 9) {
    return { tier: 79, label: '地王', points: 1, highTileRank };
  }

  // 3. 天杠 / 地杠（天牌或地牌 + 8点牌）
  if (hasTian && other.points === 8) {
    return { tier: 78, label: '天杠', points: 0, highTileRank };
  }
  if (hasDi && other.points === 8) {
    return { tier: 77, label: '地杠', points: 0, highTileRank };
  }

  // 4. 天高九 / 地高九（天牌或地牌 + 7点牌）
  if (hasTian && other.points === 7) {
    return { tier: 76, label: '天高九', points: 9, highTileRank };
  }
  if (hasDi && other.points === 7) {
    return { tier: 75, label: '地高九', points: 9, highTileRank };
  }

  // 5. 普通点数 (0..9，0 称为蔽十)
  const pts = (a.points + b.points) % 10;
  return {
    tier: pts,
    label: pts === 0 ? '蔽十 (0点)' : `${pts} 点`,
    points: pts,
    highTileRank,
  };
}

/**
 * 比较两道牌力（从闲家视角 vs 庄家视角）：
 * >0 表示 player 胜，<0 表示 banker 胜，0 表示完全同级（传统牌九同点同牌归庄家）。
 */
export function comparePaiGowPair(playerPair: [DominoTile, DominoTile], bankerPair: [DominoTile, DominoTile]): number {
  const ep = evaluatePaiGowPair(playerPair[0], playerPair[1]);
  const eb = evaluatePaiGowPair(bankerPair[0], bankerPair[1]);
  if (ep.tier !== eb.tier) return ep.tier - eb.tier;
  // 0 点蔽十同为 0 点时，不比单牌直接判平/归庄
  if (ep.tier === 0) return 0;
  return ep.highTileRank - eb.highTileRank;
}

export interface PaiGowSplit {
  front: [DominoTile, DominoTile]; // 头道（较弱）
  back: [DominoTile, DominoTile];  // 尾道（较强）
  frontEval: PaiGowPairEval;
  backEval: PaiGowPairEval;
}

/** 给定 4 张牌，返回全部 3 种配牌方案（每种自动将较弱的放头道、较强的放尾道） */
export function allPaiGowSplits(four: readonly DominoTile[]): PaiGowSplit[] {
  if (four.length !== 4) throw new Error('牌九每人必须发 4 张牌');
  const combos: Array<[[number, number], [number, number]]> = [
    [[0, 1], [2, 3]],
    [[0, 2], [1, 3]],
    [[0, 3], [1, 2]],
  ];
  return combos.map(([c1, c2]) => {
    const p1: [DominoTile, DominoTile] = [four[c1[0]], four[c1[1]]];
    const p2: [DominoTile, DominoTile] = [four[c2[0]], four[c2[1]]];
    const cmp = comparePaiGowPair(p1, p2);
    const front = cmp <= 0 ? p1 : p2;
    const back = cmp <= 0 ? p2 : p1;
    return {
      front,
      back,
      frontEval: evaluatePaiGowPair(front[0], front[1]),
      backEval: evaluatePaiGowPair(back[0], back[1]),
    };
  });
}

/** 推荐最佳配牌（也用于庄家自动配牌）：尽量两道均衡且高牌型优先 */
export function recommendPaiGowSplit(four: readonly DominoTile[]): PaiGowSplit {
  const splits = allPaiGowSplits(four);
  const scoreSplit = (s: PaiGowSplit): number => {
    const fScore = s.frontEval.tier >= 75 ? 12 + (s.frontEval.tier - 74) * 0.5 : s.frontEval.tier;
    const bScore = s.backEval.tier >= 75 ? 12 + (s.backEval.tier - 74) * 0.5 : s.backEval.tier;
    // 兼顾头道下限与两道总强度
    return fScore * 1.35 + bScore + s.frontEval.highTileRank * 0.03 + s.backEval.highTileRank * 0.02;
  };
  return splits.reduce((best, cur) => (scoreSplit(cur) > scoreSplit(best) ? cur : best), splits[0]);
}

export type PaiGowOutcome = 'win' | 'lose' | 'push';

export interface PaiGowSettleResult {
  frontWin: boolean; // true 闲胜，false 庄胜（同级归庄）
  backWin: boolean;
  outcome: PaiGowOutcome;
  delta: number;     // 闲家净盈亏
}

export function settlePaiGow(playerSplit: PaiGowSplit, bankerSplit: PaiGowSplit, bet: number): PaiGowSettleResult {
  const frontCmp = comparePaiGowPair(playerSplit.front, bankerSplit.front);
  const backCmp = comparePaiGowPair(playerSplit.back, bankerSplit.back);
  const frontWin = frontCmp > 0;
  const backWin = backCmp > 0;

  if (frontWin && backWin) {
    return { frontWin, backWin, outcome: 'win', delta: bet };
  }
  if (!frontWin && !backWin) {
    return { frontWin, backWin, outcome: 'lose', delta: -bet };
  }
  return { frontWin, backWin, outcome: 'push', delta: 0 };
}

export const PAIGOW_STORAGE_KEY = 'pai-gow-match';
export const PAIGOW_START_CHIPS = 2000;
