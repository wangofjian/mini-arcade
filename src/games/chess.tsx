import {
  Page,
  Section,
  Text,
  Button,
  Select,
  useState,
  useCallback,
  useEffect,
  useMemo,
  useGrokTheme,
  useRef,
  type CSSProperties,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  LABELS,
  N,
  aiMove,
  alg,
  endMessage,
  hintMove,
  initialGame,
  isChecked,
  legalMovesFrom,
  playMove,
  sideLabel,
  type ChessGame,
  type ChessHint,
  type Kind,
  type Move,
  type Side,
  type Sq,
} from '../rules/chess';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateChessSave, type ChessSave } from '../rules/fifteenSaves';

function keyOf(s: Sq): string {
  return s.r + ',' + s.c;
}

export default function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, 8, 8, immersive, true);
  const theme = useGrokTheme();
  const [restored] = useState<ChessSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.chess, validateChessSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [human, setHuman] = useState<Side>(restored?.human ?? 'w');
  const [game, setGame] = useState<ChessGame>(() => restored?.game ?? initialGame());
  const [sel, setSel] = useState<Sq | null>(null);
  const [hint, setHint] = useState<ChessHint | null>(null);
  const [pending, setPending] = useState<Move | null>(null);
  const [last, setLast] = useState<{ from: Sq; to: Sq } | null>(restored?.last ?? null);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.chess, { game, mode, human, last });
  }, [game, mode, human, last]);
  const flip = mode === 'ai' && human === 'b';

  const restart = useCallback((nextMode = mode, nextHuman = human) => {
    setMode(nextMode);
    setHuman(nextHuman);
    setGame(initialGame());
    setSel(null);
    setHint(null);
    setPending(null);
    setLast(null);
  }, [mode, human]);

  const dests = useMemo(() => (sel ? legalMovesFrom(game, sel) : []), [game, sel]);
  const destSet = useMemo(() => {
    const s = new Set<string>();
    for (const m of dests) s.add(keyOf(m.to));
    return s;
  }, [dests]);

  const apply = useCallback((move: Move) => {
    const next = playMove(game, move);
    if (!next) return;
    setGame(next);
    setSel(null);
    setHint(null);
    setPending(null);
    setLast({ from: move.from, to: move.to });
  }, [game]);

  const onPoint = (r: number, c: number) => {
    if (game.ended || pending) return;
    if (mode === 'ai' && game.turn !== human) return;
    const sq = { r, c };
    if (sel && destSet.has(keyOf(sq))) {
      const candidates = dests.filter((m) => m.to.r === r && m.to.c === c);
      if (candidates.some((m) => m.promo)) {
        setPending({ from: sel, to: sq });
        return;
      }
      apply({ from: sel, to: sq });
      return;
    }
    const p = game.board[r][c];
    if (p && p.side === game.turn) setSel(sq);
    else setSel(null);
  };

  useEffect(() => {
    if (mode !== 'ai' || game.ended || game.turn === human) return;
    const id = window.setTimeout(() => {
      const move = aiMove(game);
      if (move) {
        const next = playMove(game, move);
        if (next) {
          setGame(next);
          setLast({ from: move.from, to: move.to });
          setHint(null);
          setSel(null);
        }
      }
    }, 280);
    return () => window.clearTimeout(id);
  }, [game, mode, human]);

  const cell = 56;
  const pad = 28;
  const size = pad * 2 + cell * 8;
  const viewR = (r: number) => (flip ? 7 - r : r);
  const viewC = (c: number) => (flip ? 7 - c : c);
  const px = (c: number) => pad + viewC(c) * cell + cell / 2;
  const py = (r: number) => pad + viewR(r) * cell + cell / 2;
  const light = '#f3e4c4';
  const dark = '#b58863';
  const wrap: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' };
  const canHint = !game.ended && (mode === 'two' || game.turn === human);

  return (
    <Page title="国际象棋" width="wide" lang="zh-Hans" summary="标准 8×8 国际象棋：升变、吃过路兵与王车易位按常规实现。可与入门人机对弈，或本机双人轮流。提示只高亮合法着，不会代走。">
      <ImmersiveFrame
        layout="banded"
        stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」：棋盘铺满屏幕，点选走子。不强加方向键。</Text>}
        hudActions={
          <>
            <Button label="提示一步" disabled={!canHint} onClick={() => setHint(hintMove(game))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <Button label="重开" onClick={() => restart()} />
          </>
        }
        hudMsg={hint ? <span>{hint.reason}（不会自动走子）</span> : <span>{endMessage(game)}</span>}
        pageActions={
          <>
            <Select label="模式" value={mode} onChange={(v: string) => restart(v as 'ai' | 'two', human)} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '本机双人' }]} />
            <Select label="执棋" value={human} onChange={(v: string) => restart(mode, v as Side)} disabled={mode === 'two'} options={[{ value: 'w', label: '执白先行' }, { value: 'b', label: '执黑后行' }]} />
          </>
        }
      >
        {restored ? <p role="status" style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次棋局，刷新或离开后也会保留。</p> : null}
        <Section>
          <div style={wrap}>
            <Button label="重新开始" variant="primary" onClick={() => restart()} />
            <Button label="提示一步" disabled={!canHint} onClick={() => setHint(hintMove(game))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <span aria-live="polite">{endMessage(game)}{isChecked(game.board, game.turn) && !game.ended ? '（将军）' : ''}</span>
          </div>
        </Section>
        {pending ? (
          <Section>
            <Text>兵已到达底线，请选择升变：</Text>
            <div style={wrap}>
              {(['Q', 'R', 'B', 'N'] as Kind[]).map((k) => (
                <Button key={k} label={LABELS.w[k]} onClick={() => apply({ ...pending, promo: k })} />
              ))}
              <Button label="取消" onClick={() => setPending(null)} />
            </div>
          </Section>
        ) : null}
        <Section>
          <div ref={stageRef} style={immersive ? { width: fit.width, height: fit.height, margin: '0 auto' } : undefined}>
            <svg
              viewBox={'0 0 ' + size + ' ' + size}
              width="100%"
              height={immersive ? '100%' : undefined}
              role="img"
              aria-label="国际象棋棋盘"
              style={{ display: 'block', maxWidth: 560, margin: '0 auto', touchAction: 'manipulation', borderRadius: 12 }}
            >
              <rect x={0} y={0} width={size} height={size} fill={theme.bg.subtle} rx={12} />
              {Array.from({ length: N }, (_, r) =>
                Array.from({ length: N }, (_, c) => {
                  const vr = viewR(r);
                  const vc = viewC(c);
                  const shade = (r + c) % 2 === 1;
                  const p = game.board[r][c];
                  const selected = sel && sel.r === r && sel.c === c;
                  const can = destSet.has(keyOf({ r, c }));
                  const was = last && ((last.from.r === r && last.from.c === c) || (last.to.r === r && last.to.c === c));
                  const hintHere = hint && ((hint.move.from.r === r && hint.move.from.c === c) || (hint.move.to.r === r && hint.move.to.c === c));
                  return (
                    <g key={keyOf({ r, c })} onClick={() => onPoint(r, c)} style={{ cursor: 'pointer' }}>
                      <rect x={pad + vc * cell} y={pad + vr * cell} width={cell} height={cell} fill={shade ? dark : light} />
                      {was ? <rect x={pad + vc * cell} y={pad + vr * cell} width={cell} height={cell} fill="#e6c35a55" /> : null}
                      {p ? (
                        <g>
                          <circle cx={px(c)} cy={py(r)} r={20} fill={p.side === 'w' ? '#f7f4ee' : '#2b2b2b'} stroke={selected ? theme.text.accent : p.side === 'w' ? '#8a7350' : '#d9d9d9'} strokeWidth={selected ? 3 : 2} />
                          <text x={px(c)} y={py(r) + 7} textAnchor="middle" fontSize={18} fontWeight={700} fontFamily={theme.font.family} fill={p.side === 'w' ? '#1f1a14' : '#f3f3f3'} style={{ pointerEvents: 'none' }}>
                            {LABELS[p.side][p.kind]}
                          </text>
                        </g>
                      ) : null}
                      {can ? <circle cx={px(c)} cy={py(r)} r={p ? 22 : 8} fill={p ? 'none' : '#1a5fb8'} stroke={p ? '#1a5fb8' : 'none'} strokeWidth={p ? 3 : 0} opacity={0.9} style={{ pointerEvents: 'none' }} /> : null}
                      {hintHere ? <circle cx={px(c)} cy={py(r)} r={24} fill="none" stroke="#dd9a22" strokeWidth={4} style={{ pointerEvents: 'none' }} /> : null}
                    </g>
                  );
                }),
              )}
              {Array.from({ length: N }, (_, i) => (
                <g key={'lab' + i}>
                  <text x={pad + i * cell + cell / 2} y={size - 8} textAnchor="middle" fontSize={11} fill={theme.text.secondary}>{(flip ? 'hgfedcba' : 'abcdefgh')[i]}</text>
                  <text x={10} y={pad + i * cell + cell / 2 + 4} textAnchor="middle" fontSize={11} fill={theme.text.secondary}>{flip ? i + 1 : 8 - i}</text>
                </g>
              ))}
            </svg>
          </div>
        </Section>
        <div className="imm-help">
          <Section heading="规则说明">
            <p aria-live="polite">{hint ? hint.reason + '（不会自动走子）' : sideLabel(game.turn) + (last ? ' 上一手 ' + alg(last.from) + alg(last.to) : '')}</p>
            <Text>
              白先行。王、后、车、象、马、兵按国际象棋常规走法；兵到底线可升变为后、车、象或马；刚走两格的兵可被相邻兵过路吃掉；满足条件时可短易位或长易位（王不能处于或经过被攻击的格子）。被将军必须应将，无法应将为将死；无子可动且未被将军为逼和。人机只是入门启发式，不保证棋力。提示只高亮一个合法着，从不自动走子，也不视为最佳着。棋局自动保存在本机，刷新或离开后可继续。不裁决三次重复或其他长循环，遇到循环可自行协商或重开。
            </Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
