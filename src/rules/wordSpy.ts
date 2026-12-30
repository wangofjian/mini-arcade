/** 传手机发词：谁是卧底思路的离线传手机版。3–10 人，1–2 名卧底，可选 0–1 名白板。 */

import { nextRand } from './partyPrompt';

export type WordPair = { a: string; b: string };

export const WORD_PAIRS: WordPair[] = [
  { a: '包子', b: '饺子' },
  { a: '奶茶', b: '咖啡' },
  { a: '豆浆', b: '牛奶' },
  { a: '馒头', b: '花卷' },
  { a: '油条', b: '麻花' },
  { a: '汤圆', b: '元宵' },
  { a: '粽子', b: '青团' },
  { a: '月饼', b: '蛋黄酥' },
  { a: '西瓜', b: '哈密瓜' },
  { a: '草莓', b: '樱桃' },
  { a: '土豆', b: '红薯' },
  { a: '黄瓜', b: '丝瓜' },
  { a: '白菜', b: '生菜' },
  { a: '面条', b: '米粉' },
  { a: '火锅', b: '麻辣烫' },
  { a: '烧烤', b: '烤肉' },
  { a: '可乐', b: '雪碧' },
  { a: '蛋糕', b: '面包' },
  { a: '饼干', b: '薯片' },
  { a: '冰淇淋', b: '雪糕' },
  { a: '毛笔', b: '钢笔' },
  { a: '铅笔', b: '圆珠笔' },
  { a: '雨伞', b: '雨衣' },
  { a: '拖鞋', b: '凉鞋' },
  { a: '围巾', b: '披肩' },
  { a: '手表', b: '手环' },
  { a: '手机', b: '平板' },
  { a: '耳机', b: '音箱' },
  { a: '自行车', b: '电动车' },
  { a: '公交车', b: '地铁' },
  { a: '火车', b: '高铁' },
  { a: '玫瑰', b: '月季' },
  { a: '荷花', b: '睡莲' },
  { a: '图书馆', b: '书店' },
  { a: '超市', b: '菜市场' },
  { a: '足球', b: '篮球' },
  { a: '乒乓球', b: '羽毛球' },
  { a: '钢琴', b: '电子琴' },
  { a: '枕头', b: '靠垫' },
  { a: '毛巾', b: '浴巾' },
  { a: '台灯', b: '吊灯' },
  { a: '沙发', b: '椅子' },
  { a: '冰箱', b: '冰柜' },
  { a: '空调', b: '风扇' },
  { a: '电梯', b: '扶梯' },
  { a: '钱包', b: '卡包' },
  { a: '蝴蝶', b: '蜜蜂' },
  { a: '麻雀', b: '燕子' },
];

export type SpyRole = 'civilian' | 'spy' | 'blank';
export type SpyPhase = 'setup' | 'handoff' | 'reveal' | 'talk' | 'over';
export type SpyWinner = 'civilian' | 'spy' | 'blank' | null;

export type SpyPlayer = { name: string; role: SpyRole; alive: boolean };

export type WordSpyState = {
  phase: SpyPhase;
  players: SpyPlayer[];
  civilianWord: string;
  spyWord: string;
  pairLabel: string;
  /** 发词进行到第几位 */
  dealIndex: number;
  usedPairs: number[];
  seed: number;
  winner: SpyWinner;
  log: string[];
  message: string;
};

export const ROLE_LABEL: Record<SpyRole, string> = { civilian: '平民', spy: '卧底', blank: '白板' };

export function defaultNames(n: number): string[] {
  return Array.from({ length: n }, (_, i) => (i + 1) + '号');
}

export function validateSetup(count: number, spies: number, blanks: number): string | null {
  if (count < 3 || count > 10) return '人数需在 3 到 10 人之间。';
  if (spies < 1 || spies > 2) return '卧底人数只能是 1 或 2。';
  if (blanks < 0 || blanks > 1) return '白板最多 1 名。';
  const civilians = count - spies - blanks;
  if (civilians <= spies) return '平民人数必须多于卧底，请减少卧底或增加人数。';
  return null;
}

function shuffleIdx(n: number, seed: number): { order: number[]; seed: number } {
  const order = Array.from({ length: n }, (_, i) => i);
  let s = seed;
  for (let i = n - 1; i > 0; i--) {
    const r = nextRand(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    const t = order[i];
    order[i] = order[j];
    order[j] = t;
  }
  return { order, seed: s };
}

export type StartOptions = {
  names: string[];
  spies: number;
  blanks: number;
  seed: number;
  usedPairs?: number[];
  custom?: WordPair | null;
};

export function startWordSpy(opts: StartOptions): { state: WordSpyState | null; error: string | null } {
  const names = opts.names.map((n, i) => n.trim().slice(0, 8) || (i + 1) + '号');
  const err = validateSetup(names.length, opts.spies, opts.blanks);
  if (err) return { state: null, error: err };
  let seed = opts.seed >>> 0;
  let used = (opts.usedPairs ?? []).filter((i) => i >= 0 && i < WORD_PAIRS.length);
  let pair: WordPair;
  let label: string;
  if (opts.custom && opts.custom.a.trim() && opts.custom.b.trim()) {
    pair = { a: opts.custom.a.trim().slice(0, 10), b: opts.custom.b.trim().slice(0, 10) };
    if (pair.a === pair.b) return { state: null, error: '自定义的两个词不能相同。' };
    label = '自定义词对';
  } else {
    let pool = WORD_PAIRS.map((_, i) => i).filter((i) => !used.includes(i));
    if (pool.length === 0) {
      used = [];
      pool = WORD_PAIRS.map((_, i) => i);
    }
    const r = nextRand(seed);
    seed = r.seed;
    const pick = pool[Math.floor(r.value * pool.length)];
    used = [...used, pick];
    pair = WORD_PAIRS[pick];
    label = '内置词对';
  }
  const r2 = nextRand(seed);
  seed = r2.seed;
  const swap = r2.value < 0.5;
  const civilianWord = swap ? pair.b : pair.a;
  const spyWord = swap ? pair.a : pair.b;
  const sh = shuffleIdx(names.length, seed);
  seed = sh.seed;
  const roles: SpyRole[] = names.map(() => 'civilian');
  let k = 0;
  for (let i = 0; i < opts.spies; i++) roles[sh.order[k++]] = 'spy';
  for (let i = 0; i < opts.blanks; i++) roles[sh.order[k++]] = 'blank';
  const players = names.map((name, i) => ({ name, role: roles[i], alive: true }));
  return {
    state: {
      phase: 'handoff',
      players,
      civilianWord,
      spyWord,
      pairLabel: label,
      dealIndex: 0,
      usedPairs: used,
      seed,
      winner: null,
      log: [],
      message: '请把手机交给 ' + players[0].name + '，其他人请回避。',
    },
    error: null,
  };
}

export function wordFor(s: WordSpyState, index: number): string {
  const p = s.players[index];
  if (!p) return '';
  if (p.role === 'blank') return '你是白板，没有词语';
  return p.role === 'spy' ? s.spyWord : s.civilianWord;
}

export function revealWord(s: WordSpyState): WordSpyState {
  if (s.phase !== 'handoff') return s;
  return { ...s, phase: 'reveal' };
}

/** 记住了，隐藏并传给下一位；全部看完进入发言。 */
export function hideAndPass(s: WordSpyState): WordSpyState {
  if (s.phase !== 'reveal') return s;
  const next = s.dealIndex + 1;
  if (next >= s.players.length) {
    return { ...s, phase: 'talk', dealIndex: next, message: '所有人都看过了。请从 ' + s.players[0].name + ' 开始依次发言描述自己的词，然后投票。' };
  }
  return { ...s, phase: 'handoff', dealIndex: next, message: '请把手机交给 ' + s.players[next].name + '，其他人请回避。' };
}

export function aliveCounts(s: WordSpyState): { civilians: number; spies: number; blanks: number } {
  const alive = s.players.filter((p) => p.alive);
  return {
    civilians: alive.filter((p) => p.role === 'civilian').length,
    spies: alive.filter((p) => p.role === 'spy').length,
    blanks: alive.filter((p) => p.role === 'blank').length,
  };
}

/**
 * 判定：
 * - 卧底全部出局：白板仍在场则白板胜，否则平民胜。
 * - 存活卧底人数不少于存活的平民加白板：卧底胜。
 */
export function judge(s: WordSpyState): SpyWinner {
  const c = aliveCounts(s);
  if (c.spies === 0) return c.blanks > 0 ? 'blank' : 'civilian';
  if (c.spies >= c.civilians + c.blanks) return 'spy';
  return null;
}

export function eliminate(s: WordSpyState, index: number): WordSpyState {
  if (s.phase !== 'talk') return s;
  const p = s.players[index];
  if (!p || !p.alive) return s;
  const players = s.players.map((x, i) => (i === index ? { ...x, alive: false } : x));
  const next: WordSpyState = { ...s, players, log: [...s.log, p.name + ' 被投票出局，身份是' + ROLE_LABEL[p.role] + '。'] };
  const w = judge(next);
  if (w) {
    const text = w === 'civilian' ? '平民获胜！' : w === 'spy' ? '卧底获胜！' : '白板获胜！';
    return { ...next, phase: 'over', winner: w, message: text };
  }
  return { ...next, message: p.name + ' 出局。继续发言，再投票淘汰一人。' };
}

export const WINNER_LABEL: Record<Exclude<SpyWinner, null>, string> = { civilian: '平民胜', spy: '卧底胜', blank: '白板胜' };
