import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  aiCheckersTurn, applyStep, applyTurn, cCol, cRow, cSideName, createCheckers, hintCheckers, isDark, isDraw, legalSteps, mustCaptureNow,
  type CSide, type CheckersHint, type CheckersLevel, type CheckersState,
} from '../rules/checkers';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateCheckersSave, type CheckersSave } from '../rules/fifteenSaves';

const CELL = 44;
const PAD = 6;
const SIZE = CELL * 8 + PAD * 2;

export default function Checkers() {
  const [restored] = useState<CheckersSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.checkers, validateCheckersSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<CheckersLevel>(restored?.level ?? 'medium');
  const [human, setHuman] = useState<CSide>(restored?.human ?? 0);
  const [s, setS] = useState<CheckersState>(() => restored?.state ?? createCheckers());
  const [history, setHistory] = useState<CheckersState[]>(restored?.history ?? []);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.checkers, { state: s, history: history.slice(-1000), mode, level, human });
  }, [s, history, mode, level, human]);
  const [sel, setSel] = useState<number | null>(null);
  const [hint, setHint] = useState<CheckersHint | null>(null);

  const over = s.winner !== null || isDraw(s);
  const aiTurn = mode === 'ai' && !over && s.turn !== human;

  const restart = () => {
    setS(createCheckers());
    setHistory([]);
    setSel(null);
    setHint(null);
  };

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      const turn = aiCheckersTurn(s, level);
      if (!turn) return;
      const n = applyTurn(s, turn);
      if (n) {
        setHistory((h) => [...h, s]);
        setS(n);
        setSel(null);
        setHint(null);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [s, aiTurn, level]);

  const steps = over || aiTurn ? [] : legalSteps(s);
  const active = s.chain ?? sel;
  const dests = active === null ? [] : steps.filter((x) => x.from === active);
  const movable = new Set(steps.map((x) => x.from));

  const onCell = (i: number) => {
    if (over || aiTurn) return;
    if (active !== null) {
      const st = dests.find((x) => x.to === i);
      if (st) {
        const n = applyStep(s, st);
        if (n) {
          // 连跳中的中间状态也入栈，撤销回到上一个落点
          setHistory((h) => [...h, s]);
          setS(n);
          setSel(n.chain);
          setHint(null);
        }
        return;
      }
    }
    if (s.chain !== null) return;
    if (s.board[i]?.side === s.turn && movable.has(i)) setSel(i);
    else setSel(null);
  };

  const undo = () => {
    if (history.length === 0 || aiTurn) return;
    let h = history.slice();
    let prev = h.pop()!;
    if (mode === 'ai') {
      while (h.length > 0 && (prev.turn !== human || prev.chain !== null)) prev = h.pop()!;
    }
    setHistory(h);
    setS(prev);
    setSel(prev.chain);
    setHint(null);
  };

  const forced = !over && mustCaptureNow(s);
  const status = s.winner !== null
    ? cSideName(s.winner) + '获胜'
    : isDraw(s) ? '双方长时间无吃子，判和'
      : aiTurn ? '人机思考中…'
        : '轮到' + cSideName(s.turn) + (mode === 'ai' ? '（你）' : '') + (s.chain !== null ? '，继续跳吃' : forced ? '，必须吃子' : '');

  const hintCells = new Set<number>();
  if (hint && hint.steps.length) {
    hintCells.add(hint.steps[0].from);
    for (const st of hint.steps) hintCells.add(st.to);
  }

  const controls = (
    <>
      <Button label="提示一步" disabled={over || aiTurn} onClick={() => setHint(hintCheckers(s))} />
      <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
      <Button label="重开" onClick={restart} />
    </>
  );

  return (
    <Page title="国际跳棋" width="wide" lang="zh-Hans" summary="8×8 跳棋：斜走、斜跳吃子，有子可吃必须吃，可连续跳吃，到底线升王。可人机或同机双人。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。点选棋子，再点高亮落点；连跳时继续点下一个落点。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={controls}
        pageActions={
          <>
            <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '同机双人' }]} />
            <Select label="难度" value={level} onChange={(v: string) => setLevel(v as CheckersLevel)} disabled={mode === 'two'} options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
            <Select label="执方" value={String(human)} onChange={(v: string) => { setHuman(Number(v) as CSide); restart(); }} disabled={mode === 'two'} options={[{ value: '0', label: '执红方先走' }, { value: '1', label: '执黑方后走' }]} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 440px)', margin: '0 auto' }}>
          {restored ? <p role="status" style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次棋局（含模式与撤销记录），刷新或离开后也会保留。</p> : null}
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : status}</p>
          <svg viewBox={'0 0 ' + SIZE + ' ' + SIZE} width="100%" role="img" aria-label="国际跳棋棋盘" style={{ display: 'block', touchAction: 'manipulation', background: '#5a3b22', borderRadius: 8 }}>
            {Array.from({ length: 64 }, (_, i) => {
              const x = PAD + cCol(i) * CELL;
              const y = PAD + cRow(i) * CELL;
              const dark = isDark(i);
              const p = s.board[i];
              const selected = active === i;
              const canMove = s.chain === null && sel === null && movable.has(i) && !over;
              const dest = dests.some((d) => d.to === i);
              const hinted = hintCells.has(i);
              return (
                <g key={i} onClick={() => onCell(i)} style={{ cursor: dark ? 'pointer' : 'default' }}>
                  <rect x={x} y={y} width={CELL} height={CELL} fill={dark ? '#7a4b2a' : '#efdcb5'} />
                  {p ? (
                    <>
                      <circle cx={x + CELL / 2} cy={y + CELL / 2} r={CELL * 0.38} fill={p.side === 0 ? '#c8372d' : '#1f2328'} stroke={selected ? '#ffd23f' : '#f4e6c8'} strokeWidth={selected ? 4 : 2} />
                      {p.king ? <text x={x + CELL / 2} y={y + CELL / 2 + 6} textAnchor="middle" fontSize={18} fill="#ffd23f">♔</text> : null}
                    </>
                  ) : null}
                  {canMove && forced ? <circle cx={x + CELL / 2} cy={y + CELL / 2} r={CELL * 0.46} fill="none" stroke="#ff7a45" strokeWidth={3} strokeDasharray="4 3" /> : null}
                  {dest ? <circle cx={x + CELL / 2} cy={y + CELL / 2} r={p ? 8 : 8} fill="#3ddc84" opacity={0.9} /> : null}
                  {hinted ? <rect x={x + 2} y={y + 2} width={CELL - 4} height={CELL - 4} fill="none" stroke="#ffd23f" strokeWidth={4} /> : null}
                </g>
              );
            })}
          </svg>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            <Button label="提示一步" disabled={over || aiTurn} onClick={() => setHint(hintCheckers(s))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
            <Button label="重新开始" onClick={restart} />
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            红方在下先走。普通子只能向前斜走一格，吃子时斜跳过相邻敌子落到后面的空格；只要有子可吃就必须吃，跳完还能继续跳就必须连跳。普通子到达对方底线升为王，王可以前后斜走和斜跳；普通子跳吃升王时本回合结束。吃光对方或让对方无子可动即胜。橙色虚线圈表示必须用来吃子的棋子。提示只高亮，不会代走。棋局自动保存在本机，刷新或离开后可继续。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
