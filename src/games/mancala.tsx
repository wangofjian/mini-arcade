import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  aiMancalaPit, applyMancala, createMancala, hintMancala, legalPits, mSideName,
  type MancalaHint, type MancalaLevel, type MancalaState, type MSide,
} from '../rules/mancala';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateMancalaSave, type MancalaSave } from '../rules/fifteenSaves';

const SEED_COLORS = ['#d9534f', '#f0ad4e', '#5bc0de', '#5cb85c', '#9b59b6', '#e67e22'];

function Seeds({ n, cx, cy, r }: { n: number; cx: number; cy: number; r: number }) {
  const shown = Math.min(n, 12);
  return (
    <>
      {Array.from({ length: shown }, (_, i) => {
        const ring = i < 6 ? 0 : 1;
        const k = i % 6;
        const ang = (k / 6) * Math.PI * 2 + ring * 0.5;
        const rr = shown <= 1 ? 0 : ring === 0 ? r * 0.42 : r * 0.75;
        return <circle key={i} cx={cx + Math.cos(ang) * rr} cy={cy + Math.sin(ang) * rr} r={Math.max(3, r * 0.16)} fill={SEED_COLORS[i % SEED_COLORS.length]} stroke="#3b2a1a" strokeWidth={0.6} />;
      })}
    </>
  );
}

export default function Mancala() {
  const [restored] = useState<MancalaSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.mancala, validateMancalaSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<MancalaLevel>(restored?.level ?? 'medium');
  const [human, setHuman] = useState<MSide>(restored?.human ?? 0);
  const [s, setS] = useState<MancalaState>(() => restored?.state ?? createMancala());
  const [history, setHistory] = useState<MancalaState[]>(restored?.history ?? []);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.mancala, { state: s, history: history.slice(-1000), mode, level, human });
  }, [s, history, mode, level, human]);
  const [hint, setHint] = useState<MancalaHint | null>(null);

  const restart = () => { setS(createMancala()); setHistory([]); setHint(null); };
  const aiTurn = mode === 'ai' && s.winner === null && s.turn !== human;

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      const p = aiMancalaPit(s, level);
      if (p === null) return;
      const n = applyMancala(s, p);
      if (n) { setHistory((h) => [...h, s]); setS(n); setHint(null); }
    }, 520);
    return () => window.clearTimeout(t);
  }, [s, aiTurn, level]);

  const legal = !aiTurn && s.winner === null ? legalPits(s) : [];

  const onPit = (i: number) => {
    if (!legal.includes(i)) return;
    const n = applyMancala(s, i);
    if (n) { setHistory((h) => [...h, s]); setS(n); setHint(null); }
  };

  const undo = () => {
    if (history.length === 0) return;
    const h = history.slice();
    let prev = h.pop()!;
    if (mode === 'ai') while (h.length > 0 && prev.turn !== human) prev = h.pop()!;
    setHistory(h); setS(prev); setHint(null);
  };

  const last = s.lastMove;
  const note = last
    ? '上一手：' + (last.extra ? '最后一子落入己方仓，同一方再走一步。' : last.captured > 0 ? '吃到 ' + last.captured + ' 子。' : '播种完成。')
    : '';

  const status = s.winner !== null
    ? s.winner === 'draw' ? '和棋，双方仓内都是 ' + s.pits[6] + ' 子' : mSideName(s.winner) + '获胜，' + s.pits[6] + ' : ' + s.pits[13]
    : aiTurn ? '人机思考中…' : '轮到' + mSideName(s.turn) + (mode === 'ai' ? '（你）' : '') + (last?.extra ? '，再走一步' : '');

  const controls = (
    <>
      <Button label="提示一步" disabled={s.winner !== null || aiTurn} onClick={() => setHint(hintMancala(s))} />
      <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
      <Button label="重开" onClick={restart} />
    </>
  );

  const W = 380;
  const H = 190;
  const storeW = 52;
  const pitW = (W - storeW * 2 - 16) / 6;
  const pitR = pitW / 2 - 3;

  const pitBox = (i: number) => {
    const top = i >= 7;
    const col = top ? 12 - i : i;
    const x = 8 + storeW + col * pitW;
    const y = top ? 12 : 12 + 82;
    return { x, y };
  };

  return (
    <Page title="非洲播棋" width="wide" lang="zh-Hans" summary="两排各 6 坑、两端各一仓的播棋：逆时针播种，落入己方仓可再走，末子落入己方空坑可吃对面。可人机或同机双人。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。点己方高亮的坑播种。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={controls}
        pageActions={
          <>
            <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '同机双人' }]} />
            <Select label="难度" value={level} onChange={(v: string) => setLevel(v as MancalaLevel)} disabled={mode === 'two'} options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
            <Select label="执方" value={String(human)} onChange={(v: string) => { setHuman(Number(v) as MSide); restart(); }} disabled={mode === 'two'} options={[{ value: '0', label: '执下方先走' }, { value: '1', label: '执上方后走' }]} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 440px)', margin: '0 auto' }}>
          {restored ? <p role="status" style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次棋局（含模式与撤销记录），刷新或离开后也会保留。</p> : null}
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : status}</p>
          <svg viewBox={'0 0 ' + W + ' ' + H} width="100%" role="img" aria-label="非洲播棋棋盘" style={{ display: 'block', touchAction: 'manipulation', background: '#b9824b', borderRadius: 14 }}>
            {[{ i: 13, x: 8, label: '上仓' }, { i: 6, x: W - 8 - storeW, label: '下仓' }].map((st) => (
              <g key={st.i}>
                <rect x={st.x} y={12} width={storeW} height={H - 24} rx={24} fill="#8d5a2b" stroke="#5a3717" strokeWidth={2} />
                <Seeds n={s.pits[st.i]} cx={st.x + storeW / 2} cy={H / 2 - 6} r={22} />
                <text x={st.x + storeW / 2} y={H - 22} textAnchor="middle" fontSize={16} fontWeight={700} fill="#fff">{s.pits[st.i]}</text>
              </g>
            ))}
            {Array.from({ length: 14 }, (_, i) => i).filter((i) => i !== 6 && i !== 13).map((i) => {
              const { x, y } = pitBox(i);
              const cx = x + pitW / 2;
              const cy = y + 38;
              const can = legal.includes(i);
              const hinted = hint?.pit === i;
              const passed = last?.path.includes(i);
              return (
                <g key={i} onClick={() => onPit(i)} style={{ cursor: can ? 'pointer' : 'default' }} role="button" aria-label={(i < 6 ? '下方' : '上方') + '坑，' + s.pits[i] + ' 子'}>
                  <rect x={x} y={y} width={pitW} height={76} fill="transparent" />
                  <circle cx={cx} cy={cy} r={pitR} fill={passed ? '#a8703c' : '#7a4a22'} stroke={hinted ? '#ffd23f' : can ? '#7CFC9A' : '#5a3717'} strokeWidth={hinted || can ? 4 : 2} />
                  <Seeds n={s.pits[i]} cx={cx} cy={cy} r={pitR} />
                  <text x={cx} y={y + 72} textAnchor="middle" fontSize={14} fontWeight={700} fill="#fff">{s.pits[i]}</text>
                </g>
              );
            })}
          </svg>
          <p style={{ fontSize: 13, margin: '6px 0' }}>{note}　下方仓 {s.pits[6]} · 上方仓 {s.pits[13]}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button label="提示一步" disabled={s.winner !== null || aiTurn} onClick={() => setHint(hintMancala(s))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
            <Button label="重新开始" onClick={restart} />
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            下方先走。选己方一个有子的坑，拿起全部棋子按逆时针（下方从左往右，经右仓后沿上方从右往左，再经左仓回到下方）每坑放一颗；经过对方的仓时跳过。最后一颗落入己方仓，可以再走一步。最后一颗落入己方原本为空的坑，且正对面的坑有子时，把对面的子和这一颗一起收入己方仓。一方 6 坑全空时结束，另一方把剩下的子收进自己的仓，仓里多的一方获胜，相等为和棋。绿圈是可走的坑，提示只高亮，不会代走。棋局自动保存在本机，刷新或离开后可继续。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
