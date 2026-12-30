import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  aiBackgammonTurn, allowedMoves, applySingle, bgSideName, createBackgammon, endTurn, hasAnyMove, hintBackgammon, playSingle,
  rollBackgammon, turnDone,
  type BackgammonState, type BgHint, type BgLevel, type BgMove, type BSide,
} from '../rules/backgammon';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateBackgammonSave, type BackgammonSave } from '../rules/fifteenSaves';

const PW = 26;
const PH = 120;
const BAR = 22;
const OFFW = 30;
const TOP = 18;
const W = OFFW + 12 * PW + BAR + 16;
const H = TOP * 2 + PH * 2 + 26;

/** 上排从左到右：12..17 | bar | 18..23 | off；下排从左到右：11..6 | bar | 5..0 | off */
function pointPos(i: number): { x: number; top: boolean } {
  if (i >= 12) {
    const k = i - 12;
    const x = OFFW + 8 + k * PW + (k >= 6 ? BAR : 0);
    return { x, top: true };
  }
  const k = 11 - i;
  const x = OFFW + 8 + k * PW + (k >= 6 ? BAR : 0);
  return { x, top: false };
}

export default function Backgammon() {
  const [restored] = useState<BackgammonSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.backgammon, validateBackgammonSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<BgLevel>(restored?.level ?? 'medium');
  const [human, setHuman] = useState<BSide>(restored?.human ?? 0);
  const [s, setS] = useState<BackgammonState>(() => restored?.state ?? createBackgammon());
  const [history, setHistory] = useState<BackgammonState[]>(restored?.history ?? []);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.backgammon, { state: s, history: history.slice(-1000), mode, level, human });
  }, [s, history, mode, level, human]);
  const [sel, setSel] = useState<number | null>(null);
  const [hint, setHint] = useState<BgHint | null>(null);
  const [msg, setMsg] = useState('');

  const restart = () => { setS(createBackgammon()); setHistory([]); setSel(null); setHint(null); setMsg(''); };
  const aiTurn = mode === 'ai' && s.winner === null && s.turn !== human;

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      let n = s;
      if (n.dice === null) n = rollBackgammon(n);
      for (const m of aiBackgammonTurn(n, level)) n = applySingle(n, m)!;
      if (n.winner === null) n = endTurn(n);
      setHistory((h) => [...h, s]);
      setS(n);
      setSel(null);
      setHint(null);
    }, 650);
    return () => window.clearTimeout(t);
  }, [s, aiTurn, level]);

  const myTurn = !aiTurn && s.winner === null;
  const allowed = myTurn && s.dice !== null ? allowedMoves(s) : [];
  const sources = new Set(allowed.map((m) => m.from));
  const dests = sel !== null ? allowed.filter((m) => m.from === sel) : [];

  const snapshot = () => setHistory((h) => (h.length && h[h.length - 1] === s ? h : [...h, s]));

  const roll = () => {
    if (!myTurn || s.dice !== null) return;
    setHistory((h) => [...h, s]);
    const n = rollBackgammon(s);
    setS(n);
    setSel(null);
    setHint(null);
    setMsg(hasAnyMove(n) ? '' : '这次没有可走的棋，请结束回合。');
  };

  const chooseSource = (from: number) => {
    if (!myTurn || s.dice === null) return;
    if (sources.has(from)) setSel(from);
    else setMsg(s.bar[s.turn] > 0 ? '有被打回的子，必须先让它重新进入。' : '这颗子现在不能走。');
  };

  const chooseDest = (to: number) => {
    const m = dests.find((x) => x.to === to);
    if (!m) return;
    const n = playSingle(s, m);
    if (!n) return;
    snapshot();
    setS(n);
    setSel(null);
    setHint(null);
    setMsg(n.winner !== null ? '' : turnDone(n) ? '骰子已用完或无法继续，请结束回合。' : '');
  };

  const onPoint = (i: number) => {
    if (sel !== null && dests.some((m) => m.to === i)) { chooseDest(i); return; }
    chooseSource(i);
  };

  const finish = () => {
    if (!myTurn || s.dice === null || !turnDone(s)) return;
    setHistory((h) => [...h, s]);
    setS(endTurn(s));
    setSel(null);
    setHint(null);
    setMsg('');
  };

  const undo = () => {
    if (history.length === 0) return;
    const h = history.slice();
    let prev = h.pop()!;
    if (mode === 'ai') while (h.length > 0 && (prev.turn !== human || prev.dice !== null)) prev = h.pop()!;
    setHistory(h); setS(prev); setSel(null); setHint(null); setMsg('');
  };

  const status = s.winner !== null
    ? bgSideName(s.winner) + '率先把 15 子全部离盘，获胜！'
    : aiTurn ? '人机思考中…' : '轮到' + bgSideName(s.turn) + (mode === 'ai' ? '（你）' : '') + (s.dice ? '，骰子 ' + s.dice.join(' 和 ') + '，剩余 ' + (s.remaining.join('、') || '无') : '，请掷骰');

  const controls = (
    <>
      <Button label="掷骰" disabled={!myTurn || s.dice !== null} onClick={roll} />
      <Button label="结束回合" disabled={!myTurn || s.dice === null || !turnDone(s)} onClick={finish} />
      <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
    </>
  );

  const checker = (side: BSide, x: number, y: number, key: string) => (
    <circle key={key} cx={x} cy={y} r={11} fill={side === 0 ? '#f7f1e3' : '#2c2c34'} stroke={side === 0 ? '#8a7a5a' : '#000'} strokeWidth={1.5} />
  );

  const hintMove: BgMove | null = hint?.move ?? null;

  return (
    <Page title="双陆棋" width="wide" lang="zh-Hans" summary="24 点双陆棋：掷两颗骰子走子，对子走四次，单子可被打回，全部进入内盘后离盘。可人机或同机双人。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。先掷骰，再点自己的棋子，然后点高亮的落点。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={controls}
        pageActions={
          <>
            <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '同机双人' }]} />
            <Select label="难度" value={level} onChange={(v: string) => setLevel(v as BgLevel)} disabled={mode === 'two'} options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
            <Select label="执方" value={String(human)} onChange={(v: string) => { setHuman(Number(v) as BSide); restart(); }} disabled={mode === 'two'} options={[{ value: '0', label: '执白方先掷' }, { value: '1', label: '执黑方' }]} />
          </>
        }
      >
        <div style={{ width: 'min(96vw, 520px)', margin: '0 auto' }}>
          {restored ? <p role="status" style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次棋局（含模式与撤销记录），刷新或离开后也会保留。</p> : null}
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : msg || status}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 6 }}>
            <Button label="掷骰" variant="primary" disabled={!myTurn || s.dice !== null} onClick={roll} />
            <Button label="结束回合" disabled={!myTurn || s.dice === null || !turnDone(s)} onClick={finish} />
          </div>
          <svg viewBox={'0 0 ' + W + ' ' + H} width="100%" role="img" aria-label="双陆棋棋盘" style={{ display: 'block', touchAction: 'manipulation', background: '#1f6b4a', borderRadius: 10 }}>
            <rect x={OFFW + 6} y={TOP - 4} width={12 * PW + BAR + 4} height={H - TOP * 2 + 8} fill="#c89b63" />
            {Array.from({ length: 24 }, (_, i) => {
              const { x, top } = pointPos(i);
              const tipY = top ? TOP + PH : TOP + PH + 26;
              const baseY = top ? TOP : H - TOP;
              const tri = top ? (i % 2 === 0 ? '#8e3b2f' : '#e8d3a2') : (i % 2 === 0 ? '#e8d3a2' : '#8e3b2f');
              const v = s.points[i];
              const n = Math.abs(v);
              const side: BSide = v > 0 ? 0 : 1;
              const isSource = sources.has(i);
              const isDest = dests.some((m) => m.to === i);
              const hinted = hintMove && (hintMove.from === i || hintMove.to === i);
              const shown = Math.min(n, 5);
              return (
                <g key={i} onClick={() => onPoint(i)} style={{ cursor: 'pointer' }}>
                  <polygon points={x + ',' + baseY + ' ' + (x + PW) + ',' + baseY + ' ' + (x + PW / 2) + ',' + tipY} fill={tri} stroke={hinted ? '#ffd23f' : isDest ? '#3dff8a' : isSource ? '#7fd3ff' : 'none'} strokeWidth={hinted || isDest || isSource ? 3 : 0} />
                  <rect x={x} y={top ? 0 : H - TOP} width={PW} height={TOP} fill="transparent" />
                  {Array.from({ length: shown }, (_, k) => checker(side, x + PW / 2, top ? TOP + 12 + k * 22 : H - TOP - 12 - k * 22, 'c' + k))}
                  {n > 5 ? <text x={x + PW / 2} y={top ? TOP + 12 + 4 * 22 + 4 : H - TOP - 12 - 4 * 22 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={side === 0 ? '#222' : '#fff'}>{n}</text> : null}
                  <text x={x + PW / 2} y={top ? 13 : H - 5} textAnchor="middle" fontSize={9} fill="#f4f1ea">{i + 1}</text>
                </g>
              );
            })}
            {/* 中间 bar */}
            {(() => {
              const bx = OFFW + 8 + 6 * PW;
              return (
                <g onClick={() => chooseSource(-1)} style={{ cursor: 'pointer' }}>
                  <rect x={bx} y={TOP - 4} width={BAR} height={H - TOP * 2 + 8} fill={sources.has(-1) ? '#3f7fbf' : '#6b4a2b'} stroke={hintMove?.from === -1 ? '#ffd23f' : 'none'} strokeWidth={3} />
                  {Array.from({ length: Math.min(s.bar[1], 4) }, (_, k) => checker(1, bx + BAR / 2, TOP + 14 + k * 22, 'b1' + k))}
                  {Array.from({ length: Math.min(s.bar[0], 4) }, (_, k) => checker(0, bx + BAR / 2, H - TOP - 14 - k * 22, 'b0' + k))}
                  {s.bar[1] > 0 ? <text x={bx + BAR / 2} y={TOP + 14 + Math.min(s.bar[1], 4) * 22} textAnchor="middle" fontSize={10} fill="#fff">{s.bar[1]}</text> : null}
                  {s.bar[0] > 0 ? <text x={bx + BAR / 2} y={H - TOP - 14 - Math.min(s.bar[0], 4) * 22} textAnchor="middle" fontSize={10} fill="#222">{s.bar[0]}</text> : null}
                </g>
              );
            })()}
            {/* 离盘区 */}
            <g onClick={() => chooseDest(24)} style={{ cursor: dests.some((m) => m.to === 24) ? 'pointer' : 'default' }}>
              <rect x={2} y={TOP - 4} width={OFFW - 4} height={H - TOP * 2 + 8} rx={4} fill="#3b2a1a" stroke={dests.some((m) => m.to === 24) || hintMove?.to === 24 ? '#3dff8a' : '#1b120a'} strokeWidth={3} />
              <text x={OFFW / 2} y={H / 2 - 22} textAnchor="middle" fontSize={10} fill="#f4f1ea">离盘</text>
              <text x={OFFW / 2} y={H / 2 - 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="#cfe0ff">黑{s.off[1]}</text>
              <text x={OFFW / 2} y={H / 2 + 14} textAnchor="middle" fontSize={12} fontWeight={700} fill="#fff6df">白{s.off[0]}</text>
            </g>
          </svg>
          <p style={{ fontSize: 13, margin: '6px 0' }}>
            被打回：白 {s.bar[0]} · 黑 {s.bar[1]}　已离盘：白 {s.off[0]} · 黑 {s.off[1]}
            {sel !== null ? '　已选' + (sel === -1 ? '被打回的子' : '第 ' + (sel + 1) + ' 点') + '，可去：' + (dests.map((m) => (m.to === 24 ? '离盘' : '第 ' + (m.to + 1) + ' 点')).join('、') || '无') : ''}
          </p>
          {sel === -1 && dests.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {dests.map((m) => <Button key={m.to} label={'进入第 ' + (m.to + 1) + ' 点'} onClick={() => chooseDest(m.to)} />)}
            </div>
          ) : null}
          {dests.some((m) => m.to === 24) ? <Button label="离盘" variant="primary" onClick={() => chooseDest(24)} /> : null}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            <Button label="提示一步" disabled={!myTurn} onClick={() => setHint(hintBackgammon(s))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
            <Button label="重新开始" onClick={restart} />
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            白方从第 24 点走向第 1 点，黑方方向相反。每回合掷两颗骰子，按点数各走一步；掷出对子可走四次。能走就必须尽量用完骰子；如果只能走其中一颗，必须用较大的那颗（若它能走）。落到只有一颗对方棋子的点上，会把对方这颗子打回中间，被打回的子必须先从对方内盘重新进入。只有自己的 15 颗子全部进入己方内盘（白方第 1–6 点，黑方第 19–24 点）后才能离盘；点数正好可离盘，点数更大时只有没有更远的子才能离盘。先让 15 子全部离盘者胜。本版不做加倍骰。蓝边是可走的子，绿边是可选落点，提示只高亮，不会代走。棋局自动保存在本机，刷新或离开后可继续。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
