/** 传手机发身份：一夜狼 / 狼人杀思路的离线发身份与流程助手。不做实时语音。 */

export type RoleId = 'villager' | 'wolf' | 'seer' | 'guard' | 'witch' | 'hunter';
export type RolePhase = 'setup' | 'handoff' | 'reveal' | 'night' | 'day' | 'vote' | 'over';

export type RoleDef = { id: RoleId; label: string; team: 'good' | 'wolf'; nightOrder: number; desc: string };

export const ROLE_DEFS: Record<RoleId, RoleDef> = {
  villager: { id: 'villager', label: '村民', team: 'good', nightOrder: 0, desc: '白天参与发言与投票，夜晚无行动。' },
  wolf: { id: 'wolf', label: '狼人', team: 'wolf', nightOrder: 2, desc: '夜晚与同伴确认后选择击倒一名好人。本助手只提示流程，击倒人选由法官口头确认。' },
  seer: { id: 'seer', label: '预言家', team: 'good', nightOrder: 1, desc: '夜晚可查验一名玩家阵营。本助手提示顺序，结果由法官告知。' },
  guard: { id: 'guard', label: '守卫', team: 'good', nightOrder: 3, desc: '夜晚守护一名玩家，不能连续两晚守同一人（简化：由法官口头记住）。' },
  witch: { id: 'witch', label: '药师', team: 'good', nightOrder: 4, desc: '有一瓶救人药与一瓶放逐药，各限用一次（法官记录）。' },
  hunter: { id: 'hunter', label: '猎人', team: 'good', nightOrder: 0, desc: '被淘汰时可带走一名玩家（白天由法官执行）。' },
};

export type RolePlayer = { name: string; role: RoleId; alive: boolean };

export type RolePassState = {
  phase: RolePhase;
  players: RolePlayer[];
  dealIndex: number;
  nightStep: number;
  day: number;
  log: string[];
  message: string;
  winner: 'good' | 'wolf' | null;
  seed: number;
};

export function defaultNames(n: number): string[] {
  return Array.from({ length: n }, (_, i) => (i + 1) + '号');
}

/** 按人数给出推荐配置（可再手改）。 */
export function recommendRoles(count: number): RoleId[] {
  if (count < 4 || count > 10) return [];
  const wolves = count <= 5 ? 1 : count <= 8 ? 2 : 3;
  const roles: RoleId[] = [];
  for (let i = 0; i < wolves; i++) roles.push('wolf');
  if (count >= 5) roles.push('seer');
  if (count >= 6) roles.push('guard');
  if (count >= 7) roles.push('witch');
  if (count >= 8) roles.push('hunter');
  while (roles.length < count) roles.push('villager');
  return roles;
}

export function validateRoles(count: number, roles: RoleId[]): string | null {
  if (count < 4 || count > 10) return '人数需在 4 到 10 人之间。';
  if (roles.length !== count) return '身份数量必须与人数一致。';
  const wolves = roles.filter((r) => r === 'wolf').length;
  if (wolves < 1) return '至少需要 1 名狼人。';
  if (wolves >= count - wolves) return '狼人不能多于或等于好人，请减少狼人。';
  const uniqSpecial = new Set(roles.filter((r) => r !== 'villager' && r !== 'wolf'));
  if (uniqSpecial.size !== roles.filter((r) => r !== 'villager' && r !== 'wolf').length) {
    return '预言家、守卫、药师、猎人每种最多 1 名。';
  }
  return null;
}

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
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return { arr: a, seed: s };
}

export function startRolePass(names: string[], roles: RoleId[], seed: number): { state: RolePassState | null; error?: string } {
  const err = validateRoles(names.length, roles);
  if (err) return { state: null, error: err };
  if (names.some((n) => !n.trim())) return { state: null, error: '请填写每位玩家的名字。' };
  const sh = shuffle(roles, seed);
  const players: RolePlayer[] = names.map((name, i) => ({ name: name.trim(), role: sh.arr[i], alive: true }));
  return {
    state: {
      phase: 'handoff',
      players,
      dealIndex: 0,
      nightStep: 0,
      day: 1,
      log: ['身份已洗好，请按顺序传手机查看。'],
      message: '请把手机交给 ' + players[0].name + '，确认周围无人后再点「查看身份」。',
      winner: null,
      seed: sh.seed,
    },
  };
}

export function hideAndPass(s: RolePassState): RolePassState {
  if (s.phase !== 'reveal') return s;
  const next = s.dealIndex + 1;
  if (next >= s.players.length) {
    return {
      ...s,
      phase: 'night',
      dealIndex: next,
      nightStep: 0,
      message: nightPrompt(s.players, 0),
      log: [...s.log, '全部身份发完，进入第 1 夜。'],
    };
  }
  return {
    ...s,
    phase: 'handoff',
    dealIndex: next,
    message: '请把手机交给 ' + s.players[next].name + '，确认周围无人后再点「查看身份」。',
  };
}

export function revealRole(s: RolePassState): RolePassState {
  if (s.phase !== 'handoff' || s.dealIndex >= s.players.length) return s;
  const p = s.players[s.dealIndex];
  const def = ROLE_DEFS[p.role];
  return {
    ...s,
    phase: 'reveal',
    message: p.name + ' 的身份是「' + def.label + '」。' + def.desc + ' 看完后点「隐藏并传给下一位」。',
  };
}

export function nightOrderList(players: RolePlayer[]): RoleId[] {
  const present = new Set(players.filter((p) => p.alive).map((p) => p.role));
  const order: RoleId[] = ['seer', 'wolf', 'guard', 'witch'];
  return order.filter((r) => present.has(r));
}

export function nightPrompt(players: RolePlayer[], step: number): string {
  const order = nightOrderList(players);
  if (order.length === 0) return '本局没有夜间行动角色，可直接进入白天。';
  if (step >= order.length) return '夜间行动提示已结束。法官确认结果后进入白天发言。';
  const role = order[step];
  const holders = players.filter((p) => p.alive && p.role === role).map((p) => p.name).join('、');
  const tips: Record<string, string> = {
    seer: '请预言家（' + holders + '）睁眼，法官示意其查验一名玩家，并私下告知阵营。',
    wolf: '请狼人（' + holders + '）睁眼，商量后指定一名击倒目标（口头确认即可）。',
    guard: '请守卫（' + holders + '）睁眼，指定今夜守护的人（不要连续两夜守同一人）。',
    witch: '请药师（' + holders + '）睁眼：可用救人药或放逐药各一次，用完告诉法官。',
  };
  return '夜晚步骤 ' + (step + 1) + '/' + order.length + '：' + (tips[role] ?? ROLE_DEFS[role].label);
}

export function advanceNight(s: RolePassState): RolePassState {
  if (s.phase !== 'night') return s;
  const order = nightOrderList(s.players);
  const next = s.nightStep + 1;
  if (next >= order.length) {
    return {
      ...s,
      phase: 'day',
      nightStep: next,
      message: '天亮了。法官公布夜间结果后，存活玩家依次发言，然后进入投票。',
      log: [...s.log, '第 ' + s.day + ' 夜提示结束。'],
    };
  }
  return { ...s, nightStep: next, message: nightPrompt(s.players, next) };
}

export function goVote(s: RolePassState): RolePassState {
  if (s.phase !== 'day') return s;
  return { ...s, phase: 'vote', message: '请投票淘汰一名玩家。平票可重投；本助手不统计票数，由法官点选结果。' };
}

export function eliminate(s: RolePassState, index: number): RolePassState {
  if ((s.phase !== 'vote' && s.phase !== 'day') || !s.players[index]?.alive) return s;
  const players = s.players.map((p, i) => (i === index ? { ...p, alive: false } : p));
  const name = s.players[index].name;
  const role = ROLE_DEFS[s.players[index].role].label;
  const wolves = players.filter((p) => p.alive && ROLE_DEFS[p.role].team === 'wolf').length;
  const good = players.filter((p) => p.alive && ROLE_DEFS[p.role].team === 'good').length;
  let winner: 'good' | 'wolf' | null = null;
  if (wolves === 0) winner = 'good';
  else if (wolves >= good) winner = 'wolf';
  if (winner) {
    return {
      ...s,
      players,
      phase: 'over',
      winner,
      message: name + ' 被淘汰（身份：' + role + '）。' + (winner === 'good' ? '好人阵营获胜！' : '狼人阵营获胜！'),
      log: [...s.log, name + ' 出局（' + role + '）。胜负已分。'],
    };
  }
  return {
    ...s,
    players,
    phase: 'night',
    day: s.day + 1,
    nightStep: 0,
    message: name + ' 被淘汰（身份：' + role + '）。进入第 ' + (s.day + 1) + ' 夜。' + nightPrompt(players, 0),
    log: [...s.log, name + ' 出局（' + role + '）。'],
  };
}

export function aliveCount(s: RolePassState): number {
  return s.players.filter((p) => p.alive).length;
}
