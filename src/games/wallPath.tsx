import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  aiWallMove, applyWallMove, createWallPath, hintWallPath, pawnMoves, wallPlacementError, wSideName,
  type Wall, type WallHint, type WallLevel, type WallOri, type WallPathState, type WSide,
} from '../rules/wallPath';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateWallPathSave, type WallPathSave } from '../rules/fifteenSaves';

const CELL = 32;
const GAP = 8;
const PAD = 6;
const STEP = CELL + GAP;
const SIZE = PAD * 2 + 9 * CELL + 8 * GAP;

export default function WallPath() {
  const [restored] = useState<WallPathSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.wallPath, validateWallPathSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<WallLevel>(restored?.level ?? 'medium');
  const [human, setHuman] = useState<WSide>(restored?.human ?? 0);
  const [s, setS] = useState<WallPathState>(() => restored?.state ?? createWallPath());
  const [history, setHistory] = useState<WallPathState[]>(restored?.history ?? []);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.wallPath, { state: s, history: history.slice(-1000), mode, level, human });
  }, [s, history, mode, level, human]);
  const [action, setAction] = useState<'move' | 'wall'>('move');
  const [ori, setOri] = useState<WallOri>('h');
  const [pending, setPending] = useState<Wall | null>(null);
  const [hint, setHint] = useState<WallHint | null>(null);
  const [msg, setMsg] = useState('');

  const restart = () => { setS(createWallPath()); setHistory([]); setPending(null); setHint(null); setMsg(''); setAction('move'); };
  const aiTurn = mode === 'ai' && s.winner === null && s.turn !== human;

  const commit = (n: WallPathState | null) => {
    if (!n) return;
    setHistory((h) => [...h, s]);
    setS(n);
    setPending(null);
    setHint(null);
    setMsg('');
  };

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      const m = aiWallMove(s, level);
      if (m) commit(applyWallMove(s, m));
    }, 480);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, aiTurn, level]);

  const moves = !aiTurn && s.winner === null ? pawnMoves(s) : [];

  const onCell = (r: number, c: number) => {
    if (aiTurn || s.winner !== null || action !== 'move') return;
    if (!moves.some((p) => p.r === r && p.c === c)) { setMsg('这里走不到。'); return; }
    commit(applyWallMove(s, { kind: 'move', to: { r, c } }));
  };

  const onSlot = (r: number, c: number) => {
    if (aiTurn || s.winner !== null || action !== 'wall') return;
    const wall: Wall = { o: ori, r, c };
    const err = wallPlacementError(s, wall);
    if (err) { setMsg(err); setPending(null); return; }
    setPending(wall);
    setMsg('已选好位置，点「确认放墙」放下，或另选位置。');
  };

  const undo = () => {
    if (history.length === 0) return;
    const h = history.slice();
    let prev = h.pop()!;
    if (mode === 'ai') while (h.length > 0 && prev.turn !== human) prev = h.pop()!;
    setHistory(h); setS(prev); setPending(null); setHint(null); setMsg('');
  };

  const status = s.winner !== null
    ? wSideName(s.winner) + '先到达对面，获胜！'
    : aiTurn ? '人机思考中…' : '轮到' + wSideName(s.turn) + (mode === 'ai' ? '（你）' : '');

  const controls = (
    <>
      <Button label="提示一步" disabled={s.winner !== null || aiTurn} onClick={() => setHint(hintWallPath(s))} />
      <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
      <Button label="重开" onClick={restart} />
    </>
  );

  const cellXY = (r: number, c: number) => ({ x: PAD + c * STEP, y: PAD + r * STEP });
  const hintMove = hint?.move ?? null;

  const slotRect = (w: Wall) => {
    if (w.o === 'h') return { x: PAD + w.c * STEP, y: PAD + (w.r + 1) * STEP - GAP, width: CELL * 2 + GAP, height: GAP };
    return { x: PAD + (w.c + 1) * STEP - GAP, y: PAD + w.r * STEP, width: GAP, height: CELL * 2 + GAP };
  };

  const tabBtn = (on: boolean) => ({ minHeight: 44, padding: '6px 12px', borderRadius: 8, border: on ? '3px solid #f0c14b' : '2px solid #9aa7ad', background: on ? '#fff6d6' : '#fff', color: '#1b2a32', fontWeight: 700, cursor: 'pointer' });

  return (
    <Page title="步步为营" width="wide" lang="zh-Hans" summary="9×9 点阵：走一步或放一面墙挡住对方，先到达对面一边者胜。每人 10 面墙。可人机或同机双人。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。走子时点高亮格；放墙时先选横墙或竖墙，点墙槽预览，再确认。</Text>}
        hudStats={<span>{status}</span>}
        hudActions={controls}
        pageActions={
          <>
            <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '同机双人' }]} />
            <Select label="难度" value={level} onChange={(v: string) => setLevel(v as WallLevel)} disabled={mode === 'two'} options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
            <Select label="执方" value={String(human)} onChange={(v: string) => { setHuman(Number(v) as WSide); restart(); }} disabled={mode === 'two'} options={[{ value: '0', label: '执红方（下方）' }, { value: '1', label: '执蓝方（上方）' }]} />
          </>
        }
      >
        <div style={{ width: 'min(94vw, 400px)', margin: '0 auto' }}>
          {restored ? <p role="status" style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次棋局（含模式与撤销记录），刷新或离开后也会保留。</p> : null}
          <p role="status" style={{ margin: '4px 0' }}>{hint ? hint.reason : msg || status}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
            <button type="button" aria-pressed={action === 'move'} style={tabBtn(action === 'move')} onClick={() => { setAction('move'); setPending(null); }}>走一步</button>
            <button type="button" aria-pressed={action === 'wall'} style={tabBtn(action === 'wall')} onClick={() => { setAction('wall'); setMsg('先选横墙或竖墙，再点交叉点附近选择位置。'); }}>放墙</button>
          </div>
          {action === 'wall' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 6 }}>
              <button type="button" aria-pressed={ori === 'h'} style={tabBtn(ori === 'h')} onClick={() => { setOri('h'); setPending(null); }}>横墙</button>
              <button type="button" aria-pressed={ori === 'v'} style={tabBtn(ori === 'v')} onClick={() => { setOri('v'); setPending(null); }}>竖墙</button>
              <button type="button" style={{ ...tabBtn(false), background: pending ? '#2e7d32' : '#e0e0e0', color: pending ? '#fff' : '#555' }} disabled={!pending} onClick={() => pending && commit(applyWallMove(s, { kind: 'wall', wall: pending }))}>确认放墙</button>
            </div>
          ) : null}
          <p style={{ fontSize: 13, margin: '2px 0 6px' }}>红方剩 {s.wallsLeft[0]} 面墙 · 蓝方剩 {s.wallsLeft[1]} 面墙</p>
          <svg viewBox={'0 0 ' + SIZE + ' ' + SIZE} width="100%" role="img" aria-label="步步为营棋盘" style={{ display: 'block', touchAction: 'manipulation', background: '#d8b98a', borderRadius: 10 }}>
            <rect x={PAD} y={PAD} width={9 * CELL + 8 * GAP} height={CELL} fill="#cfe3f7" opacity={0.55} />
            <rect x={PAD} y={PAD + 8 * STEP} width={9 * CELL + 8 * GAP} height={CELL} fill="#f6cfcf" opacity={0.6} />
            {Array.from({ length: 81 }, (_, i) => {
              const r = Math.floor(i / 9);
              const c = i % 9;
              const { x, y } = cellXY(r, c);
              const can = action === 'move' && moves.some((p) => p.r === r && p.c === c);
              const hinted = hintMove?.kind === 'move' && hintMove.to.r === r && hintMove.to.c === c;
              const pawn = s.pawns[0].r === r && s.pawns[0].c === c ? 0 : s.pawns[1].r === r && s.pawns[1].c === c ? 1 : null;
              return (
                <g key={i} onClick={() => onCell(r, c)} style={{ cursor: can ? 'pointer' : 'default' }}>
                  <rect x={x} y={y} width={CELL} height={CELL} rx={4} fill="#f4e6c8" stroke="#a08458" />
                  {can ? <circle cx={x + CELL / 2} cy={y + CELL / 2} r={7} fill="#1f8a4c" /> : null}
                  {pawn !== null ? <circle cx={x + CELL / 2} cy={y + CELL / 2} r={12} fill={pawn === 0 ? '#c8452d' : '#2b5fa8'} stroke="#fff" strokeWidth={2} /> : null}
                  {hinted ? <rect x={x + 2} y={y + 2} width={CELL - 4} height={CELL - 4} fill="none" stroke="#f08c00" strokeWidth={3} /> : null}
                </g>
              );
            })}
            {s.walls.map((w, i) => {
              const rc = slotRect(w);
              return <rect key={'w' + i} x={rc.x} y={rc.y} width={rc.width} height={rc.height} rx={3} fill="#5a3717" />;
            })}
            {pending ? <rect {...slotRect(pending)} rx={3} fill="#f0c14b" opacity={0.85} /> : null}
            {hintMove?.kind === 'wall' ? <rect {...slotRect(hintMove.wall)} rx={3} fill="none" stroke="#f08c00" strokeWidth={3} /> : null}
            {action === 'wall' && !aiTurn ? Array.from({ length: 64 }, (_, i) => {
              const r = Math.floor(i / 8);
              const c = i % 8;
              const cx = PAD + (c + 1) * STEP - GAP / 2;
              const cy = PAD + (r + 1) * STEP - GAP / 2;
              const w = STEP - 6;
              const h = STEP - 6;
              return <rect key={'s' + i} x={cx - w / 2} y={cy - h / 2} width={w} height={h} fill="transparent" onClick={() => onSlot(r, c)} style={{ cursor: 'pointer' }} />;
            }) : null}
          </svg>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            <Button label="提示一步" disabled={s.winner !== null || aiTurn} onClick={() => setHint(hintWallPath(s))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <Button label="撤销" disabled={history.length === 0 || aiTurn} onClick={undo} />
            <Button label="重新开始" onClick={restart} />
          </div>
          <p style={{ fontSize: 13, lineHeight: 1.7 }}>
            红方从下方中央出发，目标是最上边一行；蓝方从上方中央出发，目标是最下边一行。每回合要么上下左右走一格（不能穿墙），要么放一面占两格边的墙。与对方棋子相邻且中间无墙时可以跳过它；若正后方被墙或边界挡住，可以斜跳到它的侧面。墙不能重叠或交叉，也不能把任何一方完全封死。每人 10 面墙。提示只高亮，不会代走。棋局自动保存在本机，刷新或离开后可继续。
          </p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
