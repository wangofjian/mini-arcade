import { describe, expect, it } from 'vitest';
import { readMatchSave, writeMatchSave } from './matchSave';
import type { StorageLike } from './progressSave';
import {
  FIFTEEN_SAVE_KEYS,
  deduceMaskPlayer, deduceNeedsMaskOnRestore, hideBluffDiceOnRestore, hideWordSpyOnRestore, planeNeedsMaskOnRestore,
  validateBackgammonSave, validateCheckersSave, validateChessSave, validateDiceBluffSave, validateDiceStopSave,
  validateGoSave, validateJungleSave, validateLandlordSave, validateMancalaSave, validateNumberDeduceSave,
  validatePartyPromptSave, validatePlaneStrikeSave, validateTiaoqiSave, validateWallPathSave, validateWordSpySave,
} from './fifteenSaves';
import { initialGame, legalMovesFrom, playMove } from './chess';
import { aiGo, createGo, place } from './go';
import { bid, deal } from './landlord';
import { applyMove, createTiaoqi, legalMovesFrom as tqMoves } from './tiaoqi';
import { applyJungleMove, createJungle, movesFrom as jMoves } from './jungleChess';
import { applyStep, createCheckers, legalSteps } from './checkers';
import { applyMancala, createMancala } from './mancala';
import { applyWallMove, createWallPath, pawnMoves } from './wallPath';
import { applySingle, createBackgammon, endTurn, playSingle, rollBackgammon, allowedMoves } from './backgammon';
import { createBluff, placeBid, revealOwn, startViewing } from './diceBluff';
import { choosePairing, createDiceStop, pairingOptions, rollDiceStop } from './diceStop';
import { emptyShots, randomPlanes } from './planeStrike';
import { autoPlaceJokers, beginTurnView, createDeduce, drawTile } from './numberDeduce';
import { defaultNames, revealWord, startWordSpy } from './wordSpy';
import { createPrompt, drawPrompt, setPlayers } from './partyPrompt';
import { allEntries } from '../catalog';

function memStorage(): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => (data.has(k) ? data.get(k)! : null),
    setItem: (k: string, v: string) => { data.set(k, v); },
    removeItem: (k: string) => { data.delete(k); },
  } as StorageLike & { data: Map<string, string> };
}

function roundTrip<T>(key: string, data: unknown, validate: (d: unknown) => T | null): T | null {
  const st = memStorage();
  expect(writeMatchSave(key, data, st)).toBe(true);
  return readMatchSave(key, validate, st);
}

// ---------- 构造进行中的局面 ----------

function chessMid() {
  let g = initialGame();
  for (const [fr, fc, tr, tc] of [[6, 4, 4, 4], [1, 4, 3, 4], [7, 6, 5, 5]]) {
    const m = legalMovesFrom(g, { r: fr, c: fc }).find((x) => x.to.r === tr && x.to.c === tc)!;
    g = playMove(g, m)!;
  }
  return g;
}

function goMid() {
  let s = createGo();
  s = place(s, 40)!;
  s = aiGo(s);
  s = place(s, 30) ?? s;
  return s;
}

function tiaoqiMid() {
  let g = createTiaoqi();
  const from = g.pieces[1].find((p) => tqMoves(g, p).length > 0)!;
  const mv = tqMoves(g, from)[0];
  g = applyMove(g, mv)!;
  return g;
}

function jungleMid() {
  const s0 = createJungle();
  for (let i = 0; i < s0.board.length; i++) {
    const ms = movesFromSafe(i);
    if (ms.length) return { s0, s1: applyJungleMove(s0, ms[0])! };
  }
  throw new Error('no move');
  function movesFromSafe(i: number) { return s0.board[i]?.side === s0.turn ? jMoves(s0, i) : []; }
}

function checkersMid() {
  const s0 = createCheckers();
  const st = legalSteps(s0)[0];
  return { s0, s1: applyStep(s0, st)! };
}

function wallMid() {
  const s0 = createWallPath();
  const to = pawnMoves(s0)[0];
  return { s0, s1: applyWallMove(s0, { kind: 'move', to })! };
}

function bgMid() {
  let s = rollBackgammon(createBackgammon());
  const m = allowedMoves(s)[0];
  if (m) s = playSingle(s, m) ?? applySingle(s, m)!;
  return s;
}

function spyGame() {
  return startWordSpy({ names: defaultNames(5), spies: 1, blanks: 0, seed: 7, usedPairs: [], custom: null }).state!;
}

describe('十五款存档键名', () => {
  it('统一使用 <slug>-match', () => {
    expect(Object.values(FIFTEEN_SAVE_KEYS)).toEqual([
      'chess-match', 'go-match', 'landlord-match', 'tiaoqi-match', 'jungle-chess-match', 'checkers-match', 'mancala-match',
      'wall-path-match', 'backgammon-match', 'dice-bluff-match', 'dice-stop-match', 'plane-strike-match', 'number-deduce-match',
      'word-spy-match', 'party-prompt-match',
    ]);
    expect(new Set(Object.values(FIFTEEN_SAVE_KEYS)).size).toBe(15);
  });
});

describe('十五款存档保存与恢复', () => {
  it('国际象棋：棋局、模式、执棋与上一手', () => {
    const game = chessMid();
    const last = { from: { r: 7, c: 6 }, to: { r: 5, c: 5 } };
    const r = roundTrip(FIFTEEN_SAVE_KEYS.chess, { game, mode: 'two', human: 'b', last }, validateChessSave);
    expect(r).toEqual({ game, mode: 'two', human: 'b', last });
  });

  it('围棋入门：棋局与双人模式', () => {
    const state = goMid();
    expect(state.ply).toBeGreaterThan(0);
    const r = roundTrip(FIFTEEN_SAVE_KEYS.go, { state, humanBoth: true }, validateGoSave);
    expect(r).toEqual({ state, humanBoth: true });
  });

  it('斗地主：叫地主后的牌局、种子与局数', () => {
    const state = bid(deal(42, 0), true);
    expect(state.phase).toBe('play');
    const r = roundTrip(FIFTEEN_SAVE_KEYS.landlord, { state, seed: 42, round: 2 }, validateLandlordSave);
    expect(r).toEqual({ state, seed: 42, round: 2 });
  });

  it('跳棋：棋局、模式与先手', () => {
    const game = tiaoqiMid();
    const r = roundTrip(FIFTEEN_SAVE_KEYS.tiaoqi, { game, mode: 'ai', human: 2 }, validateTiaoqiSave);
    expect(r).toEqual({ game, mode: 'ai', human: 2 });
  });

  it('斗兽棋：棋局、撤销记录、模式、难度与执方', () => {
    const { s0, s1 } = jungleMid();
    const r = roundTrip(FIFTEEN_SAVE_KEYS.jungleChess, { state: s1, history: [s0], mode: 'two', level: 'easy', human: 1 }, validateJungleSave);
    expect(r).toEqual({ state: s1, history: [s0], mode: 'two', level: 'easy', human: 1 });
  });

  it('国际跳棋：棋局、撤销记录与设置', () => {
    const { s0, s1 } = checkersMid();
    const r = roundTrip(FIFTEEN_SAVE_KEYS.checkers, { state: s1, history: [s0], mode: 'ai', level: 'medium', human: 0 }, validateCheckersSave);
    expect(r).toEqual({ state: s1, history: [s0], mode: 'ai', level: 'medium', human: 0 });
  });

  it('非洲播棋：棋局、撤销记录与设置', () => {
    const s0 = createMancala();
    const s1 = applyMancala(s0, 2)!;
    const r = roundTrip(FIFTEEN_SAVE_KEYS.mancala, { state: s1, history: [s0], mode: 'ai', level: 'medium', human: 0 }, validateMancalaSave);
    expect(r).toEqual({ state: s1, history: [s0], mode: 'ai', level: 'medium', human: 0 });
  });

  it('步步为营：棋局、撤销记录与设置', () => {
    const { s0, s1 } = wallMid();
    const r = roundTrip(FIFTEEN_SAVE_KEYS.wallPath, { state: s1, history: [s0], mode: 'two', level: 'easy', human: 0 }, validateWallPathSave);
    expect(r).toEqual({ state: s1, history: [s0], mode: 'two', level: 'easy', human: 0 });
  });

  it('双陆棋：掷骰后的棋局、剩余点数与撤销记录', () => {
    const s0 = createBackgammon();
    const s1 = bgMid();
    expect(s1.dice).not.toBeNull();
    const r = roundTrip(FIFTEEN_SAVE_KEYS.backgammon, { state: s1, history: [s0], mode: 'ai', level: 'medium', human: 1 }, validateBackgammonSave);
    expect(r).toEqual({ state: s1, history: [s0], mode: 'ai', level: 'medium', human: 1 });
    const ended = endTurn(s1);
    expect(validateBackgammonSave({ state: ended, history: [], mode: 'two', level: 'easy', human: 0 })).not.toBeNull();
  });

  it('大话骰：对局、玩法与人数', () => {
    const state = createBluff('pass', 4, 11);
    const r = roundTrip(FIFTEEN_SAVE_KEYS.diceBluff, { state, mode: 'pass', count: 4 }, validateDiceBluffSave);
    expect(r).toEqual({ state, mode: 'pass', count: 4 });
  });

  it('欲罢不能：掷骰选配对后的对局', () => {
    let state = rollDiceStop(createDiceStop('local', 3, 5));
    const opt = pairingOptions(state)[0];
    if (opt) state = choosePairing(state, opt.index) ?? state;
    const r = roundTrip(FIFTEEN_SAVE_KEYS.diceStop, { state, mode: 'local', count: 3 }, validateDiceStopSave);
    expect(r).toEqual({ state, mode: 'local', count: 3 });
  });

  it('炸飞机：双人布阵中的草稿与单人对局', () => {
    const draft = randomPlanes(() => 0.3).slice(0, 2);
    const two = {
      mode: 'two' as const, phase: 'place0' as const, fleets: [[], []] as [never[], never[]], shots: [emptyShots(), emptyShots()],
      draft, dir: 2 as const, attacker: 0 as const, msg: '玩家一布阵', winner: '', started: true,
    };
    expect(roundTrip(FIFTEEN_SAVE_KEYS.planeStrike, two, validatePlaneStrikeSave)).toEqual(two);
    const solo = {
      mode: 'solo' as const, phase: 'battle' as const, fleets: [randomPlanes(() => 0.7), []] as [ReturnType<typeof randomPlanes>, never[]],
      shots: [emptyShots(), emptyShots()], draft: [], dir: 0 as const, attacker: 0 as const, msg: 'x', winner: '', started: true,
    };
    solo.shots[0][5] = 'miss';
    expect(roundTrip(FIFTEEN_SAVE_KEYS.planeStrike, solo, validatePlaneStrikeSave)).toEqual(solo);
  });

  it('达芬奇密码：对局、玩法与难度', () => {
    let state = autoPlaceJokers(createDeduce('two', 9));
    state = beginTurnView(state);
    if (state.phase === 'guess' && !state.players[state.turn].drawn && state.pile.length) state = drawTile(state);
    const r = roundTrip(FIFTEEN_SAVE_KEYS.numberDeduce, { state, mode: 'two', level: 'easy' }, validateNumberDeduceSave);
    expect(r).toEqual({ state, mode: 'two', level: 'easy' });
  });

  it('谁是卧底：本局与设置', () => {
    const state = spyGame();
    const save = {
      state, count: 5, names: defaultNames(5), spies: 1, blanks: 0, useCustom: false, customA: '', customB: '', used: state.usedPairs, seed: 7,
    };
    expect(roundTrip(FIFTEEN_SAVE_KEYS.wordSpy, save, validateWordSpySave)).toEqual(save);
    expect(roundTrip(FIFTEEN_SAVE_KEYS.wordSpy, { ...save, state: null }, validateWordSpySave)).toEqual({ ...save, state: null });
  });

  it('聚会抽题器：抽题进度、已抽记录与名单文本', () => {
    let state = setPlayers(createPrompt(3, 'family', 'truth'), ['小明', '小红']);
    state = drawPrompt(state);
    state = drawPrompt(state);
    const r = roundTrip(FIFTEEN_SAVE_KEYS.partyPrompt, { state, namesText: '小明 小红' }, validatePartyPromptSave);
    expect(r).toEqual({ state, namesText: '小明 小红' });
    expect(r!.state.deck.length).toBe(state.deck.length);
  });
});

describe('十五款损坏存档兜底', () => {
  const cases: [string, (d: unknown) => unknown, unknown][] = [
    ['chess', validateChessSave, { game: chessMid(), mode: 'ai', human: 'w', last: null }],
    ['go', validateGoSave, { state: goMid(), humanBoth: false }],
    ['landlord', validateLandlordSave, { state: deal(1), seed: 1, round: 0 }],
    ['tiaoqi', validateTiaoqiSave, { game: createTiaoqi(), mode: 'ai', human: 1 }],
    ['jungle', validateJungleSave, { state: createJungle(), history: [], mode: 'ai', level: 'medium', human: 0 }],
    ['checkers', validateCheckersSave, { state: createCheckers(), history: [], mode: 'ai', level: 'medium', human: 0 }],
    ['mancala', validateMancalaSave, { state: createMancala(), history: [], mode: 'ai', level: 'medium', human: 0 }],
    ['wall', validateWallPathSave, { state: createWallPath(), history: [], mode: 'ai', level: 'medium', human: 0 }],
    ['backgammon', validateBackgammonSave, { state: createBackgammon(), history: [], mode: 'ai', level: 'medium', human: 0 }],
    ['diceBluff', validateDiceBluffSave, { state: createBluff('solo', 3, 1), mode: 'solo', count: 3 }],
    ['diceStop', validateDiceStopSave, { state: createDiceStop('ai', 2, 1), mode: 'ai', count: 2 }],
    ['plane', validatePlaneStrikeSave, { mode: 'solo', phase: 'battle', fleets: [randomPlanes(() => 0.2), []], shots: [emptyShots(), emptyShots()], draft: [], dir: 0, attacker: 0, msg: '', winner: '', started: true }],
    ['numberDeduce', validateNumberDeduceSave, { state: createDeduce('ai', 3), mode: 'ai', level: 'medium' }],
    ['wordSpy', validateWordSpySave, { state: spyGame(), count: 5, names: defaultNames(5), spies: 1, blanks: 0, useCustom: false, customA: '', customB: '', used: [], seed: 1 }],
    ['partyPrompt', validatePartyPromptSave, { state: createPrompt(1), namesText: '' }],
  ];

  it('合法的初始存档都能通过校验', () => {
    for (const [name, validate, good] of cases) expect(validate(good), name).not.toBeNull();
  });

  it('非法 JSON、版本不符、非对象一律返回 null', () => {
    for (const [name, validate, good] of cases) {
      const st = memStorage();
      st.setItem('k', '{bad json');
      expect(readMatchSave('k', validate as (d: unknown) => unknown, st), name).toBeNull();
      st.setItem('k', JSON.stringify({ v: 99, data: good }));
      expect(readMatchSave('k', validate as (d: unknown) => unknown, st), name).toBeNull();
      st.setItem('k', JSON.stringify([1, 2]));
      expect(readMatchSave('k', validate as (d: unknown) => unknown, st), name).toBeNull();
      st.setItem('k', JSON.stringify({ v: 1, data: null }));
      expect(readMatchSave('k', validate as (d: unknown) => unknown, st), name).toBeNull();
      expect((validate as (d: unknown) => unknown)('x'), name).toBeNull();
      expect((validate as (d: unknown) => unknown)({}), name).toBeNull();
    }
  });

  it('结构被篡改时拒绝', () => {
    const bad = (v: (d: unknown) => unknown, d: unknown) => expect(v(d)).toBeNull();
    bad(validateChessSave, { game: { ...chessMid(), board: [] }, mode: 'ai', human: 'w', last: null });
    bad(validateChessSave, { game: chessMid(), mode: 'online', human: 'w', last: null });
    bad(validateGoSave, { state: { ...goMid(), board: Array(80).fill(0) }, humanBoth: false });
    bad(validateGoSave, { state: { ...goMid(), turn: 3 }, humanBoth: false });
    const ld = deal(1);
    bad(validateLandlordSave, { state: { ...ld, hands: [ld.hands[0], ld.hands[0], ld.hands[2]] }, seed: 1, round: 0 });
    bad(validateLandlordSave, { state: { ...ld, turn: 7 }, seed: 1, round: 0 });
    bad(validateTiaoqiSave, { game: { ...createTiaoqi(), pieces: { 1: [], 2: [] } }, mode: 'ai', human: 1 });
    bad(validateJungleSave, { state: { ...createJungle(), board: [null] }, history: [], mode: 'ai', level: 'medium', human: 0 });
    bad(validateCheckersSave, { state: { ...createCheckers(), chain: 99 }, history: [], mode: 'ai', level: 'medium', human: 0 });
    bad(validateMancalaSave, { state: { ...createMancala(), pits: Array(14).fill(1) }, history: [], mode: 'ai', level: 'medium', human: 0 });
    bad(validateWallPathSave, { state: { ...createWallPath(), wallsLeft: [11, 10] }, history: [], mode: 'ai', level: 'medium', human: 0 });
    bad(validateBackgammonSave, { state: { ...createBackgammon(), points: Array(24).fill(0) }, history: [], mode: 'ai', level: 'medium', human: 0 });
    bad(validateDiceBluffSave, { state: { ...createBluff('solo', 3, 1), phase: 'weird' }, mode: 'solo', count: 3 });
    bad(validateDiceBluffSave, { state: createBluff('pass', 3, 1), mode: 'solo', count: 3 });
    bad(validateDiceStopSave, { state: { ...createDiceStop('ai', 2, 1), players: [] }, mode: 'ai', count: 2 });
    bad(validatePlaneStrikeSave, { mode: 'solo', phase: 'battle', fleets: [[], []], shots: [emptyShots(), emptyShots()], draft: [], dir: 0, attacker: 0, msg: '', winner: '', started: true });
    bad(validatePlaneStrikeSave, { mode: 'two', phase: 'battle', fleets: [randomPlanes(() => 0.2), []], shots: [emptyShots(), emptyShots()], draft: [], dir: 0, attacker: 0, msg: '', winner: '', started: true });
    bad(validateNumberDeduceSave, { state: { ...createDeduce('ai', 3), phase: 'zzz' }, mode: 'ai', level: 'medium' });
    bad(validateWordSpySave, { state: { ...spyGame(), phase: 'setup' }, count: 5, names: defaultNames(5), spies: 1, blanks: 0, useCustom: false, customA: '', customB: '', used: [], seed: 1 });
    bad(validateWordSpySave, { state: null, count: 5, names: defaultNames(4), spies: 1, blanks: 0, useCustom: false, customA: '', customB: '', used: [], seed: 1 });
    bad(validatePartyPromptSave, { state: { ...createPrompt(1), pack: 'other' }, namesText: '' });
  });

  it('撤销记录里的坏条目会被丢弃，不影响恢复', () => {
    const r = validateJungleSave({ state: createJungle(), history: [createJungle(), { board: [] }, 'x'], mode: 'ai', level: 'medium', human: 0 });
    expect(r?.history.length).toBe(1);
  });
});

describe('隐藏信息类恢复时的隐私遮罩', () => {
  it('谁是卧底：看词页恢复时退回交接页', () => {
    const s = spyGame();
    expect(s.phase).toBe('handoff');
    const revealed = revealWord(s);
    expect(revealed.phase).toBe('reveal');
    const hidden = hideWordSpyOnRestore(revealed);
    expect(hidden.phase).toBe('handoff');
    expect(hidden.dealIndex).toBe(revealed.dealIndex);
    expect(hideWordSpyOnRestore(s)).toBe(s);
    const talk = { ...s, phase: 'talk' as const };
    expect(hideWordSpyOnRestore(talk).phase).toBe('talk');
  });

  it('大话骰：传手机模式看骰或叫点时退回交接；单人不变', () => {
    const pass = createBluff('pass', 3, 4);
    expect(pass.phase).toBe('handover');
    const viewing = startViewing(pass);
    expect(viewing.phase).toBe('view');
    expect(hideBluffDiceOnRestore(viewing).phase).toBe('handover');
    const bidding = revealOwn(viewing);
    expect(bidding.phase).toBe('bid');
    expect(hideBluffDiceOnRestore(bidding).phase).toBe('handover');
    const afterBid = placeBid(bidding, { qty: 1, face: 3 })!;
    expect(hideBluffDiceOnRestore(afterBid).phase).toBe('handover');
    const soloView = createBluff('solo', 3, 4);
    expect(hideBluffDiceOnRestore(soloView)).toBe(soloView);
  });

  it('炸飞机：同机双人布阵或对攻中需要遮罩，交接/遮罩/结束与单人不需要', () => {
    const base = { mode: 'two' as const, started: true };
    expect(planeNeedsMaskOnRestore({ ...base, phase: 'place0' })).toBe(true);
    expect(planeNeedsMaskOnRestore({ ...base, phase: 'place1' })).toBe(true);
    expect(planeNeedsMaskOnRestore({ ...base, phase: 'battle' })).toBe(true);
    expect(planeNeedsMaskOnRestore({ ...base, phase: 'cover' })).toBe(false);
    expect(planeNeedsMaskOnRestore({ ...base, phase: 'handover' })).toBe(false);
    expect(planeNeedsMaskOnRestore({ ...base, phase: 'over' })).toBe(false);
    expect(planeNeedsMaskOnRestore({ mode: 'solo', started: true, phase: 'battle' })).toBe(false);
    expect(planeNeedsMaskOnRestore({ ...base, started: false, phase: 'battle' })).toBe(false);
  });

  it('达芬奇密码：同机双人亮手牌阶段需要遮罩，交接与人机不需要', () => {
    const two = autoPlaceJokers(createDeduce('two', 5));
    if (two.phase === 'handover') {
      expect(deduceNeedsMaskOnRestore(two)).toBe(false);
      const view = beginTurnView(two);
      expect(deduceNeedsMaskOnRestore(view)).toBe(true);
      expect(deduceMaskPlayer(view)).toBe(view.turn);
    } else {
      expect(two.phase).toBe('place');
      expect(deduceNeedsMaskOnRestore(two)).toBe(true);
      expect(deduceMaskPlayer(two)).toBe(two.placing[0]);
    }
    const raw = createDeduce('two', 5);
    if (raw.phase === 'place') expect(deduceNeedsMaskOnRestore(raw)).toBe(true);
    expect(deduceNeedsMaskOnRestore({ ...two, phase: 'over' })).toBe(false);
    const ai = createDeduce('ai', 5);
    expect(deduceNeedsMaskOnRestore(ai)).toBe(false);
    expect(deduceNeedsMaskOnRestore({ ...ai, phase: 'guess' })).toBe(false);
  });
});

describe('目录说明', () => {
  it('十五款的 saves 说明都写明本机自动保存', () => {
    const slugs = ['chess', 'go', 'landlord', 'tiaoqi', 'jungle-chess', 'checkers', 'mancala', 'wall-path', 'backgammon', 'dice-bluff', 'dice-stop', 'plane-strike', 'number-deduce', 'word-spy', 'party-prompt'];
    for (const slug of slugs) {
      const g = allEntries.find((x) => x.slug === slug);
      expect(g, slug).toBeTruthy();
      expect(g!.saves, slug).toContain('自动保存在本机浏览器');
      expect(g!.saves, slug).not.toContain('不保存未完成');
    }
  });
});
