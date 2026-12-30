import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  SG_LABEL, SHOGI_RULES_NOTE, aiShogi, applyMove, createShogi, hintShogi, legalMoves, sideLabel,
  type SgKind, type SgLevel, type SgMove, type SgPos, type SgSide, type SgState,
} from '../rules/shogi';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, validateShogiSave, type ShogiSave } from '../rules/nineSaves';

export default function Shogi() {
  const [restored] = useState<ShogiSave | null>(() => readMatchSave(NINE_SAVE_KEYS.shogi, validateShogiSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [level, setLevel] = useState<SgLevel>(restored?.level ?? 'medium');
  const [human, setHuman] = useState<SgSide>(restored?.human ?? 'b');
  const [s, setS] = useState<SgState>(() => restored?.state ?? createShogi());
  const [history, setHistory] = useState<SgState[]>(restored?.history ?? []);

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.shogi, { state: s, history: history.slice(-600), mode, level, human });
  }, [s, history, mode, level, human]);
  const [from, setFrom] = useState<SgPos | null>(null);
  const [dropKind, setDropKind] = useState<SgKind | null>(null);
  const [hint, setHint] = useState('');

  const restart = () => {
    setS(createShogi());
    setHistory([]);
    setFrom(null);
    setDropKind(null);
    setHint('');
  };

  const aiTurn = mode === 'ai' && s.winner === null && s.turn !== human;

  useEffect(() => {
    if (!aiTurn) return;
    const t = window.setTimeout(() => {
      const n = aiShogi(s, level);
      if (n) { setHistory((h) => [...h, s]); setS(n); setHint(''); }
    }, 480);
    return () => window.clearTimeout(t);
  }, [s, aiTurn, level]);

  const moves = !aiTurn && !s.winner ? legalMoves(s) : [];
  const dests = from
    ? moves.filter((m): m is Extract<SgMove, { type: 'move' }> => m.type === 'move' && m.from.r === from.r && m.from.c === from.c)
    : [];
  const dropDests = dropKind
    ? moves.filter((m): m is Extract<SgMove, { type: 'drop' }> => m.type === 'drop' && m.kind === dropKind)
    : [];

  const play = (move: SgMove) => {
    const n = applyMove(s, move);
    if (!n) return;
    setHistory((h) => [...h, s]);
    setS(n);
    setFrom(null);
    setDropKind(null);
    setHint('');
  };

  const onCell = (r: number, c: number) => {
    if (aiTurn || s.winner) return;
    if (dropKind) {
      const m = dropDests.find((d) => d.to.r === r && d.to.c === c);
      if (m) play(m);
      return;
    }
    const piece = s.board[r][c];
    if (from && dests.length) {
      const options = dests.filter((d) => d.to.r === r && d.to.c === c);
      if (options.length === 1) { play(options[0]); return; }
      if (options.length === 2) {
        // prefer promote when available — ask via confirm
        const promo = options.find((o) => o.promote);
        const stay = options.find((o) => !o.promote);
        if (promo && stay) {
          if (window.confirm('升成？确定=升成，取消=不升')) play(promo);
          else play(stay);
          return;
        }
        if (options[0]) play(options[0]);
        return;
      }
    }
    if (piece && piece.side === s.turn) {
      setFrom({ r, c });
      setDropKind(null);
    } else {
      setFrom(null);
    }
  };

  const handEntries = (side: SgSide) => Object.entries(s.hand[side] || {}) as [SgKind, number][];

  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { setMode(v as 'ai' | 'two'); restart(); }}
        options={[{ value: 'ai', label: '人对电脑' }, { value: 'two', label: '同机双人' }]} />
      {mode === 'ai' ? (
        <>
          <Select label="难度" value={level} onChange={(v: string) => setLevel(v as SgLevel)}
            options={[{ value: 'easy', label: '简单' }, { value: 'medium', label: '中等' }]} />
          <Select label="你执" value={human} onChange={(v: string) => { setHuman(v as SgSide); restart(); }}
            options={[{ value: 'b', label: '先手' }, { value: 'w', label: '后手' }]} />
        </>
      ) : null}
      <Button label="撤销" disabled={!history.length || aiTurn} onClick={() => { const p = history[history.length - 1]; if (!p) return; setHistory((h) => h.slice(0, -1)); setS(p); setFrom(null); setDropKind(null); }} />
      <Button label="提示" disabled={aiTurn || !!s.winner} onClick={() => {
        const h = hintShogi(s);
        setHint(h?.text ?? '无着');
        if (h?.move.type === 'move') setFrom(h.move.from);
        if (h?.move.type === 'drop') setDropKind(h.move.kind);
      }} />
      <Button label="新局" onClick={restart} />
    </>
  );

  // 上方是后手，下方先手；显示时不翻转坐标，固定先手下
  return (
    <Page title="将棋" width="wide" lang="zh-Hans"
      summary="9×9 日本将棋简化可玩版：成驹与打入（禁二步与底线非法打）。人机或同机双人，提示只高亮不代走。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。点棋子再点落点；手牌可打入。棋盘自适应宽度，避免横向溢出。</Text>}
        hudStats={<span>{s.winner ? sideLabel(s.winner) + '胜（' + s.winReason + '）' : sideLabel(s.turn) + (s.checked ? '（被将军）' : '')}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(96vw, 420px)', padding: 6, boxSizing: 'border-box', background: '#3e2723', color: '#f5e6d3', borderRadius: 12 }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85, marginTop: 0 }}>已恢复上次棋局，刷新或离开后也会保留。</p> : null}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, minHeight: 28, marginBottom: 4 }}>
            <span style={{ fontSize: 12 }}>后手持驹</span>
            {handEntries('w').map(([k, n]) => (
              <button key={k} type="button" disabled={s.turn !== 'w' || aiTurn}
                onClick={() => { setDropKind(k); setFrom(null); }}
                style={{ fontSize: 11, padding: '2px 6px', borderRadius: 6, border: dropKind === k ? '2px solid #f1c40f' : '1px solid #888', background: '#5d4037', color: '#fff' }}>
                {SG_LABEL[k]}×{n}
              </button>
            ))}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(9, minmax(0, 1fr))', gap: 1, width: '100%' }}>
            {s.board.map((row, r) => row.map((cell, c) => {
              const selected = from?.r === r && from?.c === c;
              const isDest = dests.some((d) => d.to.r === r && d.to.c === c) || dropDests.some((d) => d.to.r === r && d.to.c === c);
              return (
                <button key={r + '-' + c} type="button" onClick={() => onCell(r, c)}
                  style={{
                    aspectRatio: '1', width: '100%', padding: 0, border: '1px solid #6d4c41',
                    background: selected ? '#ffcc80' : isDest ? '#a5d6a7' : '#d7ccc8',
                    color: cell?.side === 'b' ? '#1a237e' : '#b71c1c',
                    fontSize: 'clamp(9px, 2.6vw, 13px)', fontWeight: 800, lineHeight: 1,
                  }}>
                  {cell ? SG_LABEL[cell.kind] : ''}
                </button>
              );
            }))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, minHeight: 28, marginTop: 4 }}>
            <span style={{ fontSize: 12 }}>先手持驹</span>
            {handEntries('b').map(([k, n]) => (
              <button key={k} type="button" disabled={s.turn !== 'b' || aiTurn}
                onClick={() => { setDropKind(k); setFrom(null); }}
                style={{ fontSize: 11, padding: '2px 6px', borderRadius: 6, border: dropKind === k ? '2px solid #f1c40f' : '1px solid #888', background: '#5d4037', color: '#fff' }}>
                {SG_LABEL[k]}×{n}
              </button>
            ))}
          </div>
          {hint ? <p style={{ fontSize: 12 }}>{hint}</p> : null}
          <p style={{ fontSize: 11, lineHeight: 1.45, opacity: 0.9 }}>{SHOGI_RULES_NOTE}</p>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
