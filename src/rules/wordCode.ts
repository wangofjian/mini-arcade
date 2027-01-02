/** 行动代号：行动代号思路的同机传手机版。5×5 词板，红蓝队长给线索，队员猜词。 */

export type Camp = 'red' | 'blue' | 'neutral' | 'assassin';
export type CodePhase = 'setup' | 'captain' | 'guess' | 'over';

export const WORD_BANK: string[] = [
  '月亮', '火车', '企鹅', '钢琴', '火山', '雨伞', '长城', '蜜蜂', '沙漠', '火箭',
  '草莓', '法官', '气球', '医生', '雪人', '桥梁', '海豚', '城堡', '咖啡', '磁铁',
  '飞机', '西瓜', '骑士', '镜子', '老虎', '灯塔', '香蕉', '船长', '恐龙', '风筝',
  '图书馆', '南瓜', '机器人', '彩虹', '手套', '金字塔', '蜗牛', '望远镜', '足球', '蜡烛',
  '电梯', '蘑菇', '警察', '珊瑚', '吉他', '帐篷', '企鹅帽', '豆浆', '导弹', '花园',
  '口哨', '骆驼', '书包', '极光', '哑铃', '珍珠', '滑雪', '枫叶', '潜艇', '面包',
  '哨兵', '瀑布', '黑板', '柠檬', '王冠', '露营', '斑马', '望远镜架', '手套箱', '墨镜',
  '帆船', '奶酪', '剧院', '仙人掌', '头盔', '温泉', '猫头鹰', '算盘', '火花', '邮筒',
  '风车', '海龟', '扫帚', '石榴', '闹钟', '斗篷', '麦田', '徽章', '浆果', '滑板',
  '灯笼', '峡谷', '墨水', '孔雀', '竹筏', '霜花', '号角', '藤蔓', '矿灯', '漩涡',
];

export type CodeCell = { word: string; camp: Camp; revealed: boolean };

export type WordCodeState = {
  phase: CodePhase;
  grid: CodeCell[];
  /** 先手阵营 */
  starter: 'red' | 'blue';
  turn: 'red' | 'blue';
  clue: string;
  clueCount: number;
  guessesLeft: number;
  redLeft: number;
  blueLeft: number;
  winner: 'red' | 'blue' | null;
  winReason: string;
  message: string;
  seed: number;
  showKey: boolean;
};

function nextSeed(seed: number): { seed: number; value: number } {
  let s = (seed + 0x6d2b79f5) >>> 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return { seed: s, value: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
}

function shuffle<T>(arr: T[], seed: number): { arr: T[]; seed: number } {
  const a = arr.slice();
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    const r = nextSeed(s);
    s = r.seed;
    const j = Math.floor(r.value * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return { arr: a, seed: s };
}

export function campLabel(c: Camp): string {
  return c === 'red' ? '红方' : c === 'blue' ? '蓝方' : c === 'assassin' ? '刺客' : '中立';
}

export function createWordCode(seed: number, starter: 'red' | 'blue' = 'red'): WordCodeState {
  let s = seed;
  const picked: string[] = [];
  const bank = shuffle(WORD_BANK, s);
  s = bank.seed;
  for (let i = 0; i < 25; i++) picked.push(bank.arr[i % bank.arr.length]);
  // 去重不够时用后缀
  const seen = new Set<string>();
  for (let i = 0; i < 25; i++) {
    let w = picked[i];
    if (seen.has(w)) w = w + (i + 1);
    seen.add(w);
    picked[i] = w;
  }
  const firstCount = 9;
  const secondCount = 8;
  const camps: Camp[] = [];
  for (let i = 0; i < firstCount; i++) camps.push(starter);
  const other = starter === 'red' ? 'blue' : 'red';
  for (let i = 0; i < secondCount; i++) camps.push(other);
  for (let i = 0; i < 7; i++) camps.push('neutral');
  camps.push('assassin');
  const sh = shuffle(camps, s);
  s = sh.seed;
  const grid: CodeCell[] = picked.map((word, i) => ({ word, camp: sh.arr[i], revealed: false }));
  return {
    phase: 'captain',
    grid,
    starter,
    turn: starter,
    clue: '',
    clueCount: 0,
    guessesLeft: 0,
    redLeft: starter === 'red' ? 9 : 8,
    blueLeft: starter === 'blue' ? 9 : 8,
    winner: null,
    winReason: '',
    message: campLabel(starter) + ' 队长请独自查看颜色图，想好线索后点「写下线索并交给队员」。',
    seed: s,
    showKey: true,
  };
}

export function submitClue(s: WordCodeState, clue: string, count: number): WordCodeState {
  if (s.phase !== 'captain' || s.winner) return s;
  const c = clue.trim();
  if (!c) return { ...s, message: '请填写一个线索词。' };
  if (count < 0 || count > 9) return { ...s, message: '线索数量需在 0 到 9 之间。' };
  return {
    ...s,
    phase: 'guess',
    clue: c,
    clueCount: count,
    guessesLeft: count === 0 ? 1 : count + 1,
    showKey: false,
    message: campLabel(s.turn) + ' 队员根据线索「' + c + '」猜词，最多可猜 ' + (count === 0 ? 1 : count + 1) + ' 次；也可提前结束回合。',
  };
}

export function guessCell(s: WordCodeState, index: number): WordCodeState {
  if (s.phase !== 'guess' || s.winner || s.guessesLeft <= 0) return s;
  const cell = s.grid[index];
  if (!cell || cell.revealed) return s;
  const grid = s.grid.map((c, i) => (i === index ? { ...c, revealed: true } : c));
  let redLeft = s.redLeft;
  let blueLeft = s.blueLeft;
  if (cell.camp === 'red') redLeft--;
  if (cell.camp === 'blue') blueLeft--;

  if (cell.camp === 'assassin') {
    const winner = s.turn === 'red' ? 'blue' : 'red';
    return {
      ...s, grid, redLeft, blueLeft, phase: 'over', winner,
      winReason: '猜到了刺客',
      message: '点到了刺客！' + campLabel(winner) + ' 获胜。',
      showKey: true,
    };
  }
  if (redLeft === 0 || blueLeft === 0) {
    const winner = redLeft === 0 ? 'red' : 'blue';
    return {
      ...s, grid, redLeft, blueLeft, phase: 'over', winner,
      winReason: '词已全部找完',
      message: campLabel(winner) + ' 的词已全部找出，获胜！',
      showKey: true,
    };
  }

  if (cell.camp === s.turn) {
    const left = s.guessesLeft - 1;
    if (left <= 0) {
      const next = s.turn === 'red' ? 'blue' : 'red';
      return {
        ...s, grid, redLeft, blueLeft, guessesLeft: 0, turn: next, phase: 'captain',
        showKey: true, clue: '', clueCount: 0,
        message: '猜对了，但次数用完。轮到 ' + campLabel(next) + ' 队长查看颜色图。',
      };
    }
    return {
      ...s, grid, redLeft, blueLeft, guessesLeft: left,
      message: '猜对了！还可再猜 ' + left + ' 次，或点「结束回合」。',
    };
  }

  // 猜错（中立或对方）
  const next = s.turn === 'red' ? 'blue' : 'red';
  const tip = cell.camp === 'neutral' ? '中立词' : '对方的词';
  return {
    ...s, grid, redLeft, blueLeft, guessesLeft: 0, turn: next, phase: 'captain',
    showKey: true, clue: '', clueCount: 0,
    message: '猜到了' + tip + '，回合结束。轮到 ' + campLabel(next) + ' 队长。',
  };
}

export function endGuessTurn(s: WordCodeState): WordCodeState {
  if (s.phase !== 'guess' || s.winner) return s;
  const next = s.turn === 'red' ? 'blue' : 'red';
  return {
    ...s, phase: 'captain', turn: next, guessesLeft: 0, showKey: true, clue: '', clueCount: 0,
    message: '队员选择结束回合。轮到 ' + campLabel(next) + ' 队长查看颜色图。',
  };
}
