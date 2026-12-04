import { Page, Section, Text, Button, useMemo, useState, useGrokTheme, type CSSProperties, type ReactNode } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  RANK_LABEL, SUIT_SYM, canMove, cardLabel, dealOpenCell, hintOpenCell, isRed, isWon, moveCards, undoMove,
  type CellCard, type OpenCellState, type PileRef,
} from '../rules/openCell';

const CW = 54;
const CH = 72;
const STEP = 22;

function sameRef(a: PileRef | null, b: PileRef): boolean {
  if (!a) return false;
  if (a.kind !== b.kind || a.i !== b.i) return false;
  if (a.kind === 'col' && b.kind === 'col') return a.index === b.index;
  return true;
}

function Face({ card, selected, style, onClick }: { card: CellCard; selected?: boolean; style?: CSSProperties; onClick: () => void }) {
  const theme = useGrokTheme();
  const color = isRed(card.suit) ? '#b42318' : theme.kind === 'dark' ? '#e8eef6' : '#1a1d23';
  return (
    <button type="button" aria-label={cardLabel(card)} aria-pressed={!!selected} onClick={onClick}
      style={{
        position: 'absolute', width: CW, height: CH, borderRadius: 7, padding: '4px 6px',
        border: selected ? '3px solid #f0c14b' : '1px solid #c9c1b2',
        background: '#f7f4ee', color, fontWeight: 700, fontSize: 14, textAlign: 'left',
        boxShadow: '0 1px 2px #0002', cursor: 'pointer', ...style,
      }}>
      {RANK_LABEL[card.rank]}{SUIT_SYM[card.suit]}
    </button>
  );
}

function Slot({ label, selected, onClick, children }: { label: string; selected?: boolean; onClick: () => void; children?: ReactNode }) {
  return (
    <div style={{ position: 'relative', width: CW, height: CH, flex: '0 0 auto' }}>
      <button type="button" aria-label={label} onClick={onClick} style={{
        width: CW, height: CH, borderRadius: 7, border: selected ? '3px solid #f0c14b' : '1px dashed #8a93a0',
        background: '#ffffff14', color: '#9aa3b0', fontSize: 16,
      }}>{children ? '' : label}</button>
      {children}
    </div>
  );
}

export default function OpenCell() {
  const [seed, setSeed] = useState(20261204);
  const [s, setS] = useState<OpenCellState>(() => dealOpenCell(20261204));
  const [sel, setSel] = useState<PileRef | null>(null);
  const [msg, setMsg] = useState('点选一张或一组牌，再点空位、归位或另一列。');
  const won = useMemo(() => isWon(s), [s]);

  const restart = () => {
    const next = (seed + 7919) >>> 0;
    setSeed(next);
    setS(dealOpenCell(next));
    setSel(null);
    setMsg('新的一局，点牌移动。可撤销。');
  };

  const tryMove = (from: PileRef, to: PileRef) => {
    if (!canMove(s, from, to)) {
      setMsg('这样走不合规则。');
      setSel(to.kind === 'col' || to.kind === 'cell' || to.kind === 'found' ? to : from);
      return false;
    }
    setS(moveCards(s, from, to));
    setSel(null);
    setMsg('已移动。');
    return true;
  };

  const selectOrMove = (ref: PileRef) => {
    if (won) return;
    if (!sel) { setSel(ref); setMsg('已选中，再点目标位置。'); return; }
    if (sameRef(sel, ref)) { setSel(null); setMsg('取消选择。'); return; }
    if (!tryMove(sel, ref)) {
      setSel(ref);
    }
  };

  const doHint = () => {
    const h = hintOpenCell(s);
    if (!h) { setMsg('暂未找到明显可走的牌，可先把牌送入空位。提示不会代走。'); return; }
    setSel(h.from);
    setMsg(h.reason);
  };

  const controls = (
    <>
      <Button label="撤销" disabled={!s.history.length} onClick={() => { setS(undoMove(s)); setSel(null); setMsg('已撤销。'); }} />
      <Button label="提示" disabled={won} onClick={doHint} />
      <Button label="重开" onClick={restart} />
    </>
  );

  return (
    <Page title="空当接龙" width="wide" lang="zh-Hans" summary="标准空当接龙：八列牌、四个空位、四个归位花色。列上异色降序叠放，归位按同花从 A 升到 K。可撤销。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。点选再点目标位置。棋盘较长时可滚动。不强加方向键。</Text>}
        hudStats={<span>{won ? '全部归位，胜出！' : '已走 ' + s.history.length + ' 步'}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(96vw, 920px)', padding: 10, boxSizing: 'border-box', background: '#1c4a3a', borderRadius: 12, color: '#f4f1ea' }}>
          <p role="status">{msg}</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              {s.cells.map((c, i) => (
                <Slot key={'c' + i} label={'空位' + (i + 1)} selected={sameRef(sel, { kind: 'cell', i })} onClick={() => selectOrMove({ kind: 'cell', i })}>
                  {c ? <Face card={c} selected={sameRef(sel, { kind: 'cell', i })} style={{ inset: 0 }} onClick={() => selectOrMove({ kind: 'cell', i })} /> : null}
                </Slot>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              {s.foundations.map((pile, i) => {
                const top = pile[pile.length - 1];
                return (
                  <Slot key={'f' + i} label={SUIT_SYM[['S', 'H', 'D', 'C'][i] as 'S']} selected={sameRef(sel, { kind: 'found', i })} onClick={() => selectOrMove({ kind: 'found', i })}>
                    {top ? <Face card={top} selected={sameRef(sel, { kind: 'found', i })} style={{ inset: 0 }} onClick={() => selectOrMove({ kind: 'found', i })} /> : null}
                  </Slot>
                );
              })}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', justifyContent: 'space-between', overflowX: 'auto' }}>
            {s.columns.map((col, i) => {
              const height = col.length ? CH + Math.max(0, col.length - 1) * STEP : CH;
              return (
                <div key={'t' + i} style={{ position: 'relative', width: CW, minHeight: height, flex: '0 0 auto' }}
                  onClick={(e) => { if (e.target === e.currentTarget) selectOrMove({ kind: 'col', i, index: Math.max(0, col.length - 1) }); }}>
                  {col.length === 0 ? (
                    <Slot label="空列" selected={sameRef(sel, { kind: 'col', i, index: 0 })} onClick={() => selectOrMove({ kind: 'col', i, index: 0 })} />
                  ) : col.map((card, ci) => (
                    <Face key={card.id} card={card} selected={!!sel && sel.kind === 'col' && sel.i === i && sel.index <= ci}
                      style={{ top: ci * STEP, left: 0 }} onClick={() => selectOrMove({ kind: 'col', i, index: ci })} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
        <div className="imm-help">
          <Section heading="规则摘要">
            <Text>52 张牌一次发完：前四列 7 张，后四列 6 张，全部正面朝上。四个空位各只能放一张。归位四个花色，从 A 到 K 升序。列与列之间须红黑相间、点数递减，只要空位和空列足够，可以一次搬动一整段已排好的牌。空列不限只能放 K。提示只建议一步，不会代走。不保存未完成牌局，刷新即重开。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
