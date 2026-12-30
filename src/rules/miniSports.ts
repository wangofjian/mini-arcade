/** 迷你运动会：若干超短派对小项目合集，同机 2–4 人或单人对电脑累计总分。 */

export type MsMode = 'ai' | 'hotseat';
export type MsEventId = 'react' | 'highlow' | 'stopper';
export type MsPhase = 'lobby' | 'event' | 'eventResult' | 'podium';

export const MS_EVENTS: { id: MsEventId; title: string; desc: string }[] = [
  { id: 'react', title: '反应灯', desc: '灯亮后尽快按下；抢先且别抢跑。' },
  { id: 'highlow', title: '比大小', desc: '各掷一颗骰，点数大者得分。' },
  { id: 'stopper', title: '停表手', desc: '轮流按停，最接近目标毫秒者得分。' },
];

export type MsPlayer = { name: string; score: number; ai: boolean };

export type ReactState = { lit: boolean; falseStart: number[]; reacted: number[]; startedAt: number; delay: number };
export type HighLowState = { rolls: (number | null)[]; rolling: number };
export type StopperState = { target: number; running: boolean; startedAt: number; stops: (number | null)[]; current: number };

export type MsState = {
  mode: MsMode;
  players: MsPlayer[];
  phase: MsPhase;
  eventIndex: number;
  eventOrder: MsEventId[];
  message: string;
  seed: number;
  react: ReactState | null;
  highlow: HighLowState | null;
  stopper: StopperState | null;
  lastEventScores: number[];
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
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return { arr: a, seed: s };
}

export function createMiniSports(mode: MsMode, humanCount: number, seed: number): MsState {
  const humans = mode === 'ai' ? 1 : Math.max(2, Math.min(4, humanCount));
  const total = mode === 'ai' ? 2 : humans;
  const sh = shuffle(MS_EVENTS.map((e) => e.id), seed);
  return {
    mode,
    players: Array.from({ length: total }, (_, i) => ({
      name: mode === 'ai' && i === 1 ? '电脑' : (i + 1) + '号',
      score: 0,
      ai: mode === 'ai' && i === 1,
    })),
    phase: 'lobby',
    eventIndex: 0,
    eventOrder: sh.arr,
    message: '共 3 个小项目，逐项计分后排名。点「开始项目」进入第一项。',
    seed: sh.seed,
    react: null,
    highlow: null,
    stopper: null,
    lastEventScores: [],
  };
}

export function currentEvent(s: MsState): MsEventId {
  return s.eventOrder[s.eventIndex];
}

export function startEvent(s: MsState): MsState {
  if (s.phase !== 'lobby' && s.phase !== 'eventResult') return s;
  if (s.eventIndex >= s.eventOrder.length) {
    return { ...s, phase: 'podium', message: '全部项目结束，查看领奖台！' };
  }
  const id = currentEvent(s);
  const n = s.players.length;
  if (id === 'react') {
    const r = nextSeed(s.seed);
    return {
      ...s,
      phase: 'event',
      seed: r.seed,
      react: { lit: false, falseStart: [], reacted: [], startedAt: 0, delay: 800 + Math.floor(r.value * 1400) },
      highlow: null,
      stopper: null,
      message: '准备：灯亮后再按自己的按钮。抢跑记 0 分。',
      lastEventScores: [],
    };
  }
  if (id === 'highlow') {
    return {
      ...s,
      phase: 'event',
      react: null,
      highlow: { rolls: Array(n).fill(null), rolling: 0 },
      stopper: null,
      message: '每人掷一颗骰，点数最大者得 2 分，其余 0 分；并列则各得 1 分。',
      lastEventScores: [],
    };
  }
  const t = nextSeed(s.seed + 9);
  return {
    ...s,
    phase: 'event',
    seed: t.seed,
    react: null,
    highlow: null,
    stopper: {
      target: 1500 + Math.floor(t.value * 2000),
      running: false,
      startedAt: 0,
      stops: Array(n).fill(null),
      current: 0,
    },
    message: '目标时间见屏幕。点开始后，轮流按停，最接近者得 2 分。',
    lastEventScores: [],
  };
}

export function lightReact(s: MsState, now: number): MsState {
  if (!s.react || s.react.lit) return s;
  return { ...s, react: { ...s.react, lit: true, startedAt: now }, message: '灯亮了！快按！' };
}

export function pressReact(s: MsState, player: number, now: number): MsState {
  if (!s.react || s.phase !== 'event') return s;
  if (s.react.reacted.includes(player) || s.react.falseStart.includes(player)) return s;
  if (!s.react.lit) {
    return {
      ...s,
      react: { ...s.react, falseStart: [...s.react.falseStart, player] },
      message: s.players[player].name + ' 抢跑了！',
    };
  }
  const reacted = [...s.react.reacted, player];
  const react = { ...s.react, reacted };
  // 所有未抢跑的人都按过，或已有人按过且只记第一
  if (reacted.length >= 1) {
    const scores = s.players.map((_, i) => (i === reacted[0] ? 2 : 0));
    return finishEvent({ ...s, react }, scores, s.players[reacted[0]].name + ' 反应最快 +2 分！');
  }
  return { ...s, react, message: '已记录 ' + s.players[player].name + ' 的反应。' };
}

export function rollHighLow(s: MsState, player: number): MsState {
  if (!s.highlow || s.phase !== 'event') return s;
  if (s.highlow.rolling !== player || s.highlow.rolls[player] !== null) return s;
  const r = nextSeed(s.seed + player * 13);
  const rolls = s.highlow.rolls.slice() as (number | null)[];
  rolls[player] = 1 + Math.floor(r.value * 6);
  const nextPlayer = player + 1;
  if (nextPlayer >= s.players.length) {
    const vals = rolls as number[];
    const max = Math.max(...vals);
    const winners = vals.map((v, i) => (v === max ? i : -1)).filter((i) => i >= 0);
    const scores = s.players.map((_, i) => (winners.includes(i) ? (winners.length === 1 ? 2 : 1) : 0));
    return finishEvent(
      { ...s, seed: r.seed, highlow: { rolls, rolling: player } },
      scores,
      '本轮最高 ' + max + ' 点。',
    );
  }
  return {
    ...s,
    seed: r.seed,
    highlow: { rolls, rolling: nextPlayer },
    message: s.players[player].name + ' 掷出 ' + rolls[player] + '。轮到 ' + s.players[nextPlayer].name + '。',
  };
}

export function startStopper(s: MsState, now: number): MsState {
  if (!s.stopper || s.stopper.running) return s;
  return {
    ...s,
    stopper: { ...s.stopper, running: true, startedAt: now },
    message: '计时中！轮到 ' + s.players[s.stopper.current].name + ' 按停。',
  };
}

export function stopStopper(s: MsState, now: number): MsState {
  if (!s.stopper || !s.stopper.running || s.phase !== 'event') return s;
  const elapsed = now - s.stopper.startedAt;
  const stops = s.stopper.stops.slice() as (number | null)[];
  stops[s.stopper.current] = elapsed;
  const next = s.stopper.current + 1;
  if (next >= s.players.length) {
    const target = s.stopper.target;
    const errs = stops.map((v) => Math.abs((v ?? 0) - target));
    const best = Math.min(...errs);
    const winners = errs.map((e, i) => (e === best ? i : -1)).filter((i) => i >= 0);
    const scores = s.players.map((_, i) => (winners.includes(i) ? (winners.length === 1 ? 2 : 1) : 0));
    return finishEvent(
      { ...s, stopper: { ...s.stopper, stops, current: next - 1, running: false } },
      scores,
      '最接近目标 ' + target + ' ms。',
    );
  }
  return {
    ...s,
    stopper: { ...s.stopper, stops, current: next, running: true, startedAt: now },
    message: s.players[next - 1].name + ' 停在 ' + elapsed + ' ms。轮到 ' + s.players[next].name + '。',
  };
}

function finishEvent(s: MsState, scores: number[], tip: string): MsState {
  const players = s.players.map((p, i) => ({ ...p, score: p.score + scores[i] }));
  const nextIndex = s.eventIndex + 1;
  const done = nextIndex >= s.eventOrder.length;
  return {
    ...s,
    players,
    lastEventScores: scores,
    eventIndex: nextIndex,
    phase: done ? 'podium' : 'eventResult',
    message: tip + (done ? ' 全部结束！' : ' 点「下一项」继续。'),
    react: null,
    highlow: null,
    stopper: null,
  };
}

export function ranking(s: MsState): { index: number; name: string; score: number }[] {
  return s.players
    .map((p, index) => ({ index, name: p.name, score: p.score }))
    .sort((a, b) => b.score - a.score);
}
