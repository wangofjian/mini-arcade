import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  aiMove, applyMove, createMoveCards, hintMove, legalMoves, sideName, type McLevel, type McPos, type McState, type MoveCard,
} from '../rules/moveCards';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, validateMoveCardsSave, type MoveCardsSave } from '../rules/nineSaves';

function CardView({ card, active, onClick }: { card: MoveCard; active?: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick}
      style={{
        width: 88, minHeight: 72, borderRadius: 10, border: active ? '3px solid #f1c40f' : '1px solid #666',
        background: '#1f3a5f', color: '#fff', padding: 6, cursor: onClick ? 'pointer' : 'default',
      }}>
      <div style={{ fontWeight: 800, fontSize: 14 }}>{card.name}</div>
      <div style={{ fontSize: 11, opacity: 0.9 }}>{card.steps.map((s) => (s.r >= 0 ? '+' : '') + s.r + ',' + (s.c >= 0 ? '+' : '') + s.c).join(' ')}</div>
    </button>
  );
}

export default function MoveCards() {
  const [restored] = useState<MoveCardsSave | null>(() => readMatchSave(NINE_SAVE_KEYS.moveCards, validateMoveCardsSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<McLevel>(restored?.level ?? 'medium');
  const [s, setS] = useState<McState>(() => restored?.state ?? createMoveCards((Date.now() % 1000) + 1));
  const [history, setHistory] = useState<McState[]>(restored?.history ?? []);

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.moveCards, { state: s, history: history.slice(-400), mode, level });
  }, [s, history, mode, level]);
  const [selCard, setSelCard] = useState<string | null>(null);
  const [selFrom, setSelFrom] = useState<McPos | null>(null);
  const [hint, setHint] = useState<string>('');

  const restart = () => {
    setS(createMoveCards((Date.now() % 100000) + 3));
    setHistory([]);
    setSelCard(null);
    setSelFrom(null);
    setHint('');
  };

  const humanSide = 0;
  const aiTurn = mode === 'ai' && s.winner === null && s.turn !== humanSide;

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      const n = aiMove(s, level);
      if (n) { setHistory((h) => [...h, s]); setS(n); setHint(''); }
    }, 480);
    return () => window.clearTimeout(t);
  }, [s, aiTurn, level]);

  const moves = !aiTurn && s.winner === null ? legalMoves(s) : [];
  const targets = selCard && selFrom
    ? moves.filter((m) => m.cardId === selCard && m.from.r === selFrom.r && m.from.c === selFrom.c)
    : [];

  const onCell = (r: number, c: number) => {
    if (aiTurn || s.winner !== null) return;
    const piece = s.board[r][c];
    if (!selCard) {
      if (piece && piece.side === s.turn) setSelFrom({ r, c });
      return;
    }
    if (piece && piece.side === s.turn) {
      setSelFrom({ r, c });
      return;
    }
    if (!selFrom) return;
    const ok = targets.find((m) => m.to.r === r && m.to.c === c);
    if (!ok) return;
    const n = applyMove(s, selFrom, { r, c }, selCard);
    if (!n) return;
    setHistory((h) => [...h, s]);
    setS(n);
    setSelCard(null);
    setSelFrom(null);
    setHint('');
  };

  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }}
        options={[{ value: 'ai', label: '人对电脑' }, { value: 'two', label: '同机双人' }]} />
      {mode === 'ai' ? (
        <Select label="难度" value={level} onChange={(v: string) => setLevel(v as McLevel)}
          options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
      ) : null}
      <Button label="撤销" onClick={() => { const p = history[history.length - 1]; if (!p) return; setHistory((h) => h.slice(0, -1)); setS(p); setHint(''); }} disabled={!history.length || aiTurn} />
      <Button label="提示" onClick={() => { const h = hintMove(s); setHint(h?.text ?? '无着'); if (h) { setSelCard(h.cardId); setSelFrom(h.from); } }} disabled={aiTurn || !!s.winner} />
      <Button label="新局" onClick={restart} />
    </>
  );

  return (
    <Page title="角斗士棋" width="wide" lang="zh-Hans"
      summary="5×5 招式牌移动棋：各 1 主将 + 4 弟子。走出招式后与中间牌交换。吃主将或主将抵达对方主阵即胜。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。先点招式牌，再点己方棋子，最后点落点。提示只建议不代走。</Text>}
        hudStats={<span>{s.winner !== null ? sideName(s.winner) + '胜（' + s.winReason + '）' : sideName(s.turn) + '行动'}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(96vw, 420px)', padding: 8, boxSizing: 'border-box', background: '#0f2740', color: '#f4f1ea', borderRadius: 12 }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85, marginTop: 0 }}>已恢复上次棋局，刷新或离开后也会保留。</p> : null}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginBottom: 6, flexWrap: 'wrap' }}>
            {s.hands[1].map((c) => <CardView key={c.id} card={c} />)}
          </div>
          <div style={{ textAlign: 'center', marginBottom: 6 }}>中间：<CardView card={s.mid} /></div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 3 }}>
            {s.board.map((row, r) => row.map((cell, c) => {
              const selected = selFrom?.r === r && selFrom?.c === c;
              const dest = targets.some((m) => m.to.r === r && m.to.c === c);
              const bg = selected ? '#f1c40f' : dest ? '#27ae60' : (r + c) % 2 ? '#3d5a40' : '#2d4a30';
              return (
                <button key={r + '-' + c} type="button" onClick={() => onCell(r, c)}
                  style={{
                    aspectRatio: '1', borderRadius: 6, border: '1px solid #234', background: bg, color: cell?.side === 0 ? '#ffeaa7' : '#dfe6e9',
                    fontWeight: 800, fontSize: cell?.master ? 16 : 13, padding: 0,
                  }}>
                  {cell ? (cell.master ? '将' : '兵') : ''}
                </button>
              );
            }))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
            {s.hands[0].map((c) => (
              <CardView key={c.id} card={c} active={selCard === c.id} onClick={() => { if (!aiTurn) setSelCard(c.id); }} />
            ))}
          </div>
          {hint ? <p style={{ fontSize: 13 }}>{hint}</p> : null}
          <p style={{ fontSize: 12, opacity: 0.85 }}>下方为先手。招式偏移以「向前」为正。吃掉对方主将，或己方主将走进对方主将起始格（中央底/顶）即胜。</p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
