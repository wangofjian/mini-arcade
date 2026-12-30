import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  ANIMAL_NAME, J_COLS, J_ROWS, aiJungleMove, applyJungleMove, colOf, createJungle, denOwner, isRiver,   movesFrom, rowOf, sideName, trapOwner, hintJungle,
  type JungleHint, type JungleLevel, type JungleState, type Side,
} from '../rules/jungleChess';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateJungleSave, type JungleSave } from '../rules/fifteenSaves';

const CELL = 48;
const PAD = 10;
const W = J_COLS * CELL + PAD * 2;
const H = J_ROWS * CELL + PAD * 2;

export default function JungleChess() {
  const [restored] = useState<JungleSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.jungleChess, validateJungleSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<JungleLevel>(restored?.level ?? 'medium');
  const [human, setHuman] = useState<Side>(restored?.human ?? 0);
  const [s, setS] = useState<JungleState>(() => restored?.state ?? createJungle());
  const [history, setHistory] = useState<JungleState[]>(restored?.history ?? []);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.jungleChess, { state: s, history: history.slice(-1000), mode, level, human });
  }, [s, history, mode, level, human]);
  const [sel, setSel] = useState<number | null>(null);
  const [hint, setHint] = useState<JungleHint | null>(null);

  const restart = () => {
    setS(createJungle());
    setHistory([]);
    setSel(null);
    setHint(null);
  };

  const aiTurn = mode === 'ai' && s.winner === null && s.turn !== human;

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      const m = aiJungleMove(s, level);
      if (!m) return;
      const n = applyJungleMove(s, m);
      if (n) {
        setHistory((h) => [...h, s]);
        setS(n);
        setSel(null);
        setHint(null);
      }
    }, 420);
    return () => window.clearTimeout(t);
  }, [s, aiTurn, level]);

  const dests = sel !== null && !aiTurn ? movesFrom(s, sel) : [];
  const destSet = new Set(dests.map((m) => m.to));

  const onCell = (i: number) => {
    if (s.winner !== null || aiTurn) return;
    if (sel !== null && destSet.has(i)) {
      const m = dests.find((x) => x.to === i)!;
      const n = applyJungleMove(s, m);
      if (n) {
        setHistory((h) => [...h, s]);
        setS(n);
        setSel(null);
        setHint(null);
      }
      return;
    }
    const p = s.board[i];
    if (p && p.side === s.turn) setSel(i);
    else setSel(null);
  };

  const undo = () => {
    if (history.length === 0) return;
    let h = history.slice();
    let prev = h.pop()!;
    if (mode === 'ai') {
      while (h.length > 0 && prev.turn !== human) prev = h.pop()!;
    }
    setHistory(h);
    setS(prev);
    setSel(null);
    setHint(null);
  };

  const canHint = s.winner === null && !aiTurn;
  const status = s.winner !== null
    ? sideName(s.winner) + '获胜（' + s.winReason + '）'
    : aiTurn ? '人机思考中…' : '轮到' + sideName(s.turn) + (mode === 'ai' ? '（你）' : '');

  const controls = (
    <>
      <Button label="提示一步" disabled={!canHint} onClick={() => setHint(hintJungle(s))} />
      <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
      <Button label="重开" onClick={restart} />
    </>
  );

  const hintCells = new Set<number>();
  if (hint?.move) { hintCells.add(hint.move.from); hintCells.add(hint.move.to); }

  return (
    <Page title="斗兽棋" width="wide" lang="zh-Hans" summary="7×9 斗兽棋：八种动物按等级吃子，鼠能吃象、能下水，狮虎可跳河。可人机或同机双人，提示只高亮不代走。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。点选己方棋子，再点高亮的落点。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={controls}
        pageActions={
          <>
            <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '同机双人' }]} />
            <Select label="难度" value={level} onChange={(v: string) => setLevel(v as JungleLevel)} disabled={mode === 'two'} options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
            <Select label="执方" value={String(human)} onChange={(v: string) => { setHuman(Number(v) as Side); restart(); }} disabled={mode === 'two'} options={[{ value: '0', label: '执红方先走' }, { value: '1', label: '执蓝方后走' }]} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 420px)', margin: '0 auto' }}>
          {restored ? <p role="status" style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次棋局（含模式与撤销记录），刷新或离开后也会保留。</p> : null}
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : status}</p>
          <svg viewBox={'0 0 ' + W + ' ' + H} width="100%" role="img" aria-label="斗兽棋棋盘" style={{ display: 'block', touchAction: 'manipulation', background: '#e9d7a8', borderRadius: 10 }}>
            {Array.from({ length: J_ROWS * J_COLS }, (_, i) => {
              const r = rowOf(i);
              const c = colOf(i);
              const x = PAD + c * CELL;
              const y = PAD + r * CELL;
              const river = isRiver(i);
              const den = denOwner(i);
              const trap = trapOwner(i);
              const fill = river ? '#7fb6d9' : den !== null ? '#f2c46d' : trap !== null ? '#d9b48f' : '#f6ecc9';
              const p = s.board[i];
              const selected = sel === i;
              const can = destSet.has(i);
              const hinted = hintCells.has(i);
              const weakened = p && trap !== null && trap !== p.side;
              return (
                <g key={i} onClick={() => onCell(i)} style={{ cursor: 'pointer' }}>
                  <rect x={x} y={y} width={CELL} height={CELL} fill={fill} stroke="#8a7444" strokeWidth={1} />
                  {river ? <text x={x + CELL / 2} y={y + CELL / 2 + 4} textAnchor="middle" fontSize={11} fill="#2d5f80" opacity={0.7}>水</text> : null}
                  {den !== null ? <text x={x + CELL / 2} y={y + CELL - 5} textAnchor="middle" fontSize={10} fill="#6b4a12">{den === 0 ? '红穴' : '蓝穴'}</text> : null}
                  {trap !== null ? <text x={x + CELL / 2} y={y + CELL - 5} textAnchor="middle" fontSize={10} fill="#6b4a12">陷阱</text> : null}
                  {p ? (
                    <>
                      <circle cx={x + CELL / 2} cy={y + CELL / 2 - 2} r={18} fill={p.side === 0 ? '#c8452d' : '#2b5fa8'} stroke={selected ? '#ffd23f' : '#fff'} strokeWidth={selected ? 4 : 2} />
                      <text x={x + CELL / 2} y={y + CELL / 2 + 5} textAnchor="middle" fontSize={19} fontWeight={700} fill="#fff">{ANIMAL_NAME[p.rank]}</text>
                      {weakened ? <text x={x + CELL - 8} y={y + 12} textAnchor="middle" fontSize={10} fill="#7a1f1f">弱</text> : null}
                    </>
                  ) : null}
                  {can ? <circle cx={x + CELL / 2} cy={y + CELL / 2} r={p ? 21 : 7} fill={p ? 'none' : '#1f8a4c'} stroke="#1f8a4c" strokeWidth={p ? 3 : 0} opacity={0.9} /> : null}
                  {hinted ? <rect x={x + 2} y={y + 2} width={CELL - 4} height={CELL - 4} fill="none" stroke="#f08c00" strokeWidth={4} /> : null}
                </g>
              );
            })}
          </svg>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            <Button label="提示一步" disabled={!canHint} onClick={() => setHint(hintJungle(s))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
            <Button label="重新开始" onClick={restart} />
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            红方在下、蓝方在上，红方先走。每次横或竖走一格。等级：象 8、狮 7、虎 6、豹 5、狼 4、狗 3、猫 2、鼠 1，可吃同级或较低的敌子；鼠可吃象，象不能吃鼠。只有鼠能下水，水里的鼠与岸上的棋不能互相吃。狮、虎可直线跳过小河，河中有鼠挡路则不能跳。走进对方陷阱的棋子战力归零，对方任何棋子都能吃掉它。进入对方兽穴或吃光对方棋子即胜，不能进入己方兽穴。提示只高亮建议，不会代走。棋局自动保存在本机，刷新或离开后可继续。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
