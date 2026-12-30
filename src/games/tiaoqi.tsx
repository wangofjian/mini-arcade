import {
  Page,
  Section,
  Text,
  Button,
  Select,
  useState,
  useEffect,
  useMemo,
  useGrokTheme,
  useRef,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  aiMove,
  allCells,
  applyMove,
  boardBounds,
  cellPos,
  createTiaoqi,
  destCells,
  hintMove,
  keyOf,
  legalMovesFrom,
  ownerAt,
  type Axial,
  type Player,
  type TiaoqiHint,
  type TiaoqiState,
} from '../rules/tiaoqi';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { FIFTEEN_SAVE_KEYS, validateTiaoqiSave, type TiaoqiSave } from '../rules/fifteenSaves';

const SIZE = 16;

export default function App() {
  const theme = useGrokTheme();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const bounds = useMemo(() => boardBounds(SIZE), []);
  const pad = 28;
  const vw = bounds.maxX - bounds.minX + pad * 2;
  const vh = bounds.maxY - bounds.minY + pad * 2;
  const fit = useStageFit(stageRef, vw, vh, immersive, true);
  const [restored] = useState<TiaoqiSave | null>(() => readMatchSave(FIFTEEN_SAVE_KEYS.tiaoqi, validateTiaoqiSave));
  const [mode, setMode] = useState<'ai' | 'two'>(restored?.mode ?? 'ai');
  const [human, setHuman] = useState<Player>(restored?.human ?? 1);
  const [game, setGame] = useState<TiaoqiState>(() => restored?.game ?? createTiaoqi());
  const [sel, setSel] = useState<Axial | null>(null);
  const [hint, setHint] = useState<TiaoqiHint | null>(null);

  useEffect(() => {
    writeMatchSave(FIFTEEN_SAVE_KEYS.tiaoqi, { game, mode, human });
  }, [game, mode, human]);

  const restart = (nextMode = mode, nextHuman = human) => {
    setMode(nextMode);
    setHuman(nextHuman);
    setGame(createTiaoqi());
    setSel(null);
    setHint(null);
  };

  const dests = sel ? legalMovesFrom(game, sel) : [];
  const destSet = new Set(dests.map((m) => keyOf(m.to)));

  const play = (from: Axial, to: Axial) => {
    const next = applyMove(game, { from, to, via: dests.find((m) => keyOf(m.to) === keyOf(to))?.via ?? 'step' });
    if (!next) return;
    setGame(next);
    setSel(null);
    setHint(null);
  };

  const onCell = (cell: Axial) => {
    if (game.ended) return;
    if (mode === 'ai' && game.turn !== human) return;
    if (sel && destSet.has(keyOf(cell))) {
      play(sel, cell);
      return;
    }
    if (ownerAt(game, cell) === game.turn) setSel(cell);
    else setSel(null);
  };

  useEffect(() => {
    if (mode !== 'ai' || game.ended || game.turn === human) return;
    const id = window.setTimeout(() => {
      const move = aiMove(game);
      if (!move) return;
      const next = applyMove(game, move);
      if (next) {
        setGame(next);
        setHint(null);
        setSel(null);
      }
    }, 280);
    return () => window.clearTimeout(id);
  }, [game, mode, human]);

  const pos = (c: Axial) => {
    const p = cellPos(c, SIZE);
    return { x: p.x - bounds.minX + pad, y: p.y - bounds.minY + pad };
  };
  const home1 = new Set(destCells(2).map(keyOf));
  const home2 = new Set(destCells(1).map(keyOf));
  const canHint = !game.ended && (mode === 'two' || game.turn === human);
  const status = game.ended ? (game.ended === 1 ? '暖橙方把十子走入对岸，获胜！' : '青蓝方把十子走入对岸，获胜！') : (game.turn === 1 ? '轮到暖橙方' : '轮到青蓝方');

  return (
    <Page title="跳棋" width="wide" lang="zh-Hans" summary="中国跳棋六角星棋盘的二人简化局：只坐相对两家，短跳可连跳。可人机或本机双人。提示只高亮，不会代跳。">
      <ImmersiveFrame
        layout="banded"
        stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」：点选棋子再点落点。不强加方向键。</Text>}
        hudActions={
          <>
            <Button label="提示一步" disabled={!canHint} onClick={() => setHint(hintMove(game))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <Button label="重开" onClick={() => restart()} />
          </>
        }
        hudMsg={<span>{hint ? hint.reason : status}</span>}
        pageActions={
          <>
            <Select label="模式" value={mode} onChange={(v: string) => restart(v as 'ai' | 'two', human)} options={[{ value: 'ai', label: '人机' }, { value: 'two', label: '本机双人' }]} />
            <Select label="先手" value={String(human)} onChange={(v: string) => restart(mode, Number(v) as Player)} disabled={mode === 'two'} options={[{ value: '1', label: '执暖橙先走' }, { value: '2', label: '执青蓝后走' }]} />
          </>
        }
      >
        {restored ? <p role="status" style={{ fontSize: 12, opacity: 0.85, margin: '4px 0' }}>已恢复上次棋局，刷新或离开后也会保留。</p> : null}
        <Section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <Button label="重新开始" variant="primary" onClick={() => restart()} />
            <Button label="提示一步" disabled={!canHint} onClick={() => setHint(hintMove(game))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
            <span aria-live="polite">{status}</span>
          </div>
        </Section>
        <Section>
          <div ref={stageRef} style={immersive ? { width: fit.width, height: fit.height, margin: '0 auto' } : undefined}>
            <svg viewBox={'0 0 ' + vw + ' ' + vh} width="100%" height={immersive ? '100%' : undefined} role="img" aria-label="中国跳棋棋盘" style={{ display: 'block', maxWidth: 620, margin: '0 auto', touchAction: 'manipulation', background: '#eef4ee', borderRadius: 12 }}>
              {allCells().map((c) => {
                const p = pos(c);
                const own = ownerAt(game, c);
                const selected = sel && sel.q === c.q && sel.r === c.r;
                const can = destSet.has(keyOf(c));
                const hinted = hint && ((hint.move.from.q === c.q && hint.move.from.r === c.r) || (hint.move.to.q === c.q && hint.move.to.r === c.r));
                const camp = home1.has(keyOf(c)) ? '#f3d0b3' : home2.has(keyOf(c)) ? '#c5e4ef' : '#dfe6db';
                return (
                  <g key={keyOf(c)} onClick={() => onCell(c)} style={{ cursor: 'pointer' }}>
                    <circle cx={p.x} cy={p.y} r={11} fill={camp} stroke="#9aa897" strokeWidth={1} />
                    {own ? <circle cx={p.x} cy={p.y} r={8.5} fill={own === 1 ? '#d1712c' : '#2a7d8c'} stroke={selected ? '#1a5fb8' : '#fff'} strokeWidth={selected ? 3 : 1.5} /> : null}
                    {can ? <circle cx={p.x} cy={p.y} r={own ? 12 : 4.5} fill={own ? 'none' : '#1a5fb8'} stroke="#1a5fb8" strokeWidth={own ? 2 : 0} /> : null}
                    {hinted ? <circle cx={p.x} cy={p.y} r={13} fill="none" stroke="#dd9a22" strokeWidth={3} /> : null}
                  </g>
                );
              })}
            </svg>
          </div>
        </Section>
        <div className="imm-help">
          <Section heading="规则说明（二人简化）">
            <p aria-live="polite">{hint?.reason}</p>
            <Text>
              这是中国跳棋的六角星 121 点棋盘，本页只做相对两家的二人局：暖橙从南角出发，青蓝从北角出发，目标是把己方全部十子走到对面营地。每回合可以走到相邻空点，或越过紧邻的一枚棋子（不论颜色）落到再外侧的空点，并可以连续短跳；不能隔着空点做远程跳，四角空营可作为过路，没有四人和六人规则。先把十子全部走入对岸者获胜。人机与提示都是入门启发式，只高亮不代跳，不视为最少步数。棋局自动保存在本机，刷新或离开后可继续。
            </Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
