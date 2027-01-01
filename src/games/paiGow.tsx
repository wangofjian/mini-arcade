import { Page, Text, Button, useEffect, useState, useGrokTheme, type CSSProperties } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  PAIGOW_START_CHIPS,
  PAIGOW_STORAGE_KEY,
  comparePaiGowPair,
  createPaiGowDeck,
  evaluatePaiGowPair,
  recommendPaiGowSplit,
  settlePaiGow,
  shuffleDominoes,
  type DominoTile,
  type PaiGowSettleResult,
  type PaiGowSplit,
} from '../rules/paiGow';

const PIP_POS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[30, 30], [70, 70]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[30, 30], [70, 30], [30, 70], [70, 70]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[30, 22], [70, 22], [30, 50], [70, 50], [30, 78], [70, 78]],
};

function pipColor(face: number, index: number, tile: DominoTile): string {
  if (face === 1 || face === 4) return '#e53935';
  if (face === 6 && (tile.pairKey === 'tian' || tile.pairKey === 'futou' || tile.pairKey === 'hongtou')) {
    return index % 2 === 0 ? '#e53935' : '#f7f4ec';
  }
  return '#f7f4ec';
}

function DominoSvg({
  tile,
  selected,
  hidden,
  onClick,
  compact,
}: {
  tile: DominoTile;
  selected?: boolean;
  hidden?: boolean;
  onClick?: () => void;
  compact?: boolean;
}) {
  const w = compact ? 44 : 58;
  const h = compact ? 84 : 112;
  const btnStyle: CSSProperties = {
    padding: 0,
    border: selected ? '2.5px solid #ffd54f' : '1.5px solid #5c6670',
    borderRadius: 8,
    background: hidden ? '#222b35' : '#14191f',
    cursor: onClick ? 'pointer' : 'default',
    transform: selected ? 'translateY(-4px)' : 'none',
    transition: 'transform 120ms ease',
    boxShadow: selected ? '0 6px 14px rgba(255,213,79,0.35)' : '0 2px 6px rgba(0,0,0,0.35)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flexShrink: 0,
  };

  return (
    <button type="button" onClick={onClick} style={btnStyle} aria-label={hidden ? '暗骨牌' : tile.name}>
      <svg viewBox="0 0 100 190" width={w} height={h} aria-hidden>
        <rect x="4" y="4" width="92" height="182" rx="10" fill={hidden ? '#233040' : '#181e24'} stroke="#3e4954" strokeWidth="3" />
        {hidden ? (
          <path d="M22 25 L78 165 M78 25 L22 165" stroke="#4f6782" strokeWidth="4" />
        ) : (
          <>
            <line x1="14" y1="95" x2="86" y2="95" stroke="#6b7785" strokeWidth="2.5" />
            {(PIP_POS[tile.top] ?? []).map(([x, y], i) => (
              <circle key={'t' + i} cx={x} cy={y * 0.85 + 6} r={9.5} fill={pipColor(tile.top, i, tile)} />
            ))}
            {(PIP_POS[tile.bottom] ?? []).map(([x, y], i) => (
              <circle key={'b' + i} cx={x} cy={y * 0.85 + 100} r={9.5} fill={pipColor(tile.bottom, i, tile)} />
            ))}
          </>
        )}
      </svg>
      {!hidden ? (
        <span style={{ fontSize: compact ? 10 : 11, color: '#e6edf3', paddingBottom: 3, lineHeight: 1.1 }}>
          {tile.name.replace(/\(.*\)/, '')}
        </span>
      ) : null}
    </button>
  );
}

interface SavedPaiGow {
  chips: number;
  wins: number;
  rounds: number;
}

function loadPaiGow(): SavedPaiGow {
  try {
    const raw = localStorage.getItem(PAIGOW_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p?.chips === 'number' && Number.isFinite(p.chips)) {
        return { chips: Math.max(0, p.chips), wins: Number(p.wins) || 0, rounds: Number(p.rounds) || 0 };
      }
    }
  } catch {
    // fallback
  }
  return { chips: PAIGOW_START_CHIPS, wins: 0, rounds: 0 };
}

const BETS = [20, 50, 100, 200];

export default function PaiGow() {
  const theme = useGrokTheme();
  const [saved, setSaved] = useState<SavedPaiGow>(() => loadPaiGow());
  const [bet, setBet] = useState(50);
  const [phase, setPhase] = useState<'bet' | 'arrange' | 'settled'>('bet');
  const [playerTiles, setPlayerTiles] = useState<DominoTile[]>([]);
  const [bankerTiles, setBankerTiles] = useState<DominoTile[]>([]);
  const [frontIdx, setFrontIdx] = useState<number[]>([0, 1]);
  const [bankerSplit, setBankerSplit] = useState<PaiGowSplit | null>(null);
  const [playerSplit, setPlayerSplit] = useState<PaiGowSplit | null>(null);
  const [result, setResult] = useState<PaiGowSettleResult | null>(null);
  const [showRules, setShowRules] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(PAIGOW_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
  }, [saved]);

  const deal = () => {
    if (saved.chips < bet) return;
    const deck = shuffleDominoes(createPaiGowDeck());
    const p4 = deck.slice(0, 4);
    const b4 = deck.slice(4, 8);
    setPlayerTiles(p4);
    setBankerTiles(b4);
    setFrontIdx([0, 1]);
    setBankerSplit(null);
    setPlayerSplit(null);
    setResult(null);
    setPhase('arrange');
  };

  const toggleTile = (idx: number) => {
    if (phase !== 'arrange') return;
    setFrontIdx((prev) => {
      if (prev.includes(idx)) return prev.filter((i) => i !== idx);
      if (prev.length >= 2) return [prev[1], idx];
      return [...prev, idx];
    });
  };

  const applyRecommend = () => {
    if (playerTiles.length !== 4) return;
    const rec = recommendPaiGowSplit(playerTiles);
    const ids = new Set(rec.front.map((t) => t.id));
    const indices = playerTiles.map((t, i) => (ids.has(t.id) ? i : -1)).filter((i) => i >= 0);
    setFrontIdx(indices);
  };

  const confirmSplit = () => {
    if (playerTiles.length !== 4 || frontIdx.length !== 2) return;
    const backIdx = [0, 1, 2, 3].filter((i) => !frontIdx.includes(i));
    const fPair: [DominoTile, DominoTile] = [playerTiles[frontIdx[0]], playerTiles[frontIdx[1]]];
    const bPair: [DominoTile, DominoTile] = [playerTiles[backIdx[0]], playerTiles[backIdx[1]]];

    // 自动确保头道 <= 尾道（传统规则尾道不能小于头道）
    const cmp = comparePaiGowPair(fPair, bPair);
    const front = cmp <= 0 ? fPair : bPair;
    const back = cmp <= 0 ? bPair : fPair;
    const pSplit: PaiGowSplit = {
      front,
      back,
      frontEval: evaluatePaiGowPair(front[0], front[1]),
      backEval: evaluatePaiGowPair(back[0], back[1]),
    };
    const bSplit = recommendPaiGowSplit(bankerTiles);
    const res = settlePaiGow(pSplit, bSplit, bet);

    setPlayerSplit(pSplit);
    setBankerSplit(bSplit);
    setResult(res);
    setPhase('settled');
    setSaved((prev) => ({
      chips: Math.max(0, prev.chips + res.delta),
      wins: prev.wins + (res.outcome === 'win' ? 1 : 0),
      rounds: prev.rounds + 1,
    }));
  };

  const refill = () => {
    setSaved((prev) => ({ ...prev, chips: PAIGOW_START_CHIPS }));
    setPhase('bet');
  };

  // 实时预览当前所选头尾两道牌型
  const preview = (() => {
    if (phase !== 'arrange' || playerTiles.length !== 4 || frontIdx.length !== 2) return null;
    const backIdx = [0, 1, 2, 3].filter((i) => !frontIdx.includes(i));
    const fPair: [DominoTile, DominoTile] = [playerTiles[frontIdx[0]], playerTiles[frontIdx[1]]];
    const bPair: [DominoTile, DominoTile] = [playerTiles[backIdx[0]], playerTiles[backIdx[1]]];
    const swapped = comparePaiGowPair(fPair, bPair) > 0;
    const front = swapped ? bPair : fPair;
    const back = swapped ? fPair : bPair;
    return {
      frontEval: evaluatePaiGowPair(front[0], front[1]),
      backEval: evaluatePaiGowPair(back[0], back[1]),
      swapped,
    };
  })();

  const tableBg = theme.kind === 'dark' ? '#241b16' : '#3a281d';
  const boxStyle: CSSProperties = {
    background: 'rgba(255,255,255,0.09)',
    border: '1px solid rgba(255,255,255,0.16)',
    borderRadius: 10,
    padding: 10,
  };

  return (
    <Page
      title="骨牌牌九"
      width="wide"
      lang="zh-Hans"
      summary="32 张传统中国骨牌，发 4 张自主配头尾两道与庄家对决。纯虚拟筹码，仅供单机娱乐。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。纯虚拟筹码仅供单机娱乐；点击 2 张骨牌配头道、另 2 张配尾道（开牌时自动保证尾道不小于头道），两道全胜赢、全负输、一胜一负和局。
          </Text>
        }
        hudStats={<span>筹码 {saved.chips} · 胜场 {saved.wins}/{saved.rounds}</span>}
        hudActions={
          <>
            <Button label={showRules ? '收起牌型表' : '牌型表'} onClick={() => setShowRules((v) => !v)} />
            <Button label="免费补满" onClick={refill} />
          </>
        }
      >
        <div
          style={{
            width: 'min(100%, 760px)',
            margin: '0 auto',
            padding: 12,
            boxSizing: 'border-box',
            background: tableBg,
            color: '#f8f2e8',
            borderRadius: 14,
            border: `1px solid ${theme.border.default}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 13 }}>
            <span>虚拟筹码：<strong style={{ color: '#ffd54f' }}>{saved.chips}</strong></span>
            <span>当前注额：{bet}</span>
            <span>战绩：{saved.wins} 胜 / {saved.rounds} 局</span>
          </div>

          {showRules ? (
            <div style={{ ...boxStyle, fontSize: 12, lineHeight: 1.6 }}>
              <strong>传统骨牌牌型顺序（由大到小）：</strong>
              <div>1. 至尊宝（丁三 1-2 + 二四 2-4）</div>
              <div>2. 对子：双天 &gt; 双地 &gt; 双人 &gt; 双鹅 &gt; 双梅 &gt; 双长三 &gt; 双板凳 &gt; 双斧头 &gt; 双红头 &gt; 双高脚 &gt; 双零霖 &gt; 杂九 &gt; 杂八 &gt; 杂七 &gt; 杂五</div>
              <div>3. 特殊组合：天王（天+9）&gt; 地王（地+9）&gt; 天杠（天+8）&gt; 地杠（地+8）&gt; 天高九（天+7）&gt; 地高九（地+7）</div>
              <div>4. 点数牌：两牌点数之和取个位（9 点最大，0 点为蔽十）；同点比最大单牌排行，0 点或完全同级归庄家。</div>
            </div>
          ) : null}

          {phase === 'bet' ? (
            <div style={{ ...boxStyle, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
              <div style={{ fontSize: 14 }}>选择本局下注额（纯虚拟筹码）</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {BETS.map((b) => (
                  <Button
                    key={b}
                    label={String(b)}
                    variant={bet === b ? 'primary' : 'quiet'}
                    onClick={() => setBet(b)}
                  />
                ))}
              </div>
              {saved.chips >= bet ? (
                <Button label={`下注 ${bet} 并洗牌发牌`} variant="primary" onClick={deal} />
              ) : (
                <Button label="筹码不足，一键免费补满" variant="primary" onClick={refill} />
              )}
            </div>
          ) : null}

          {phase === 'arrange' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ ...boxStyle, textAlign: 'center' }}>
                <div style={{ fontSize: 13, marginBottom: 8, color: '#e6d7c3' }}>庄家骨牌（4 张暗牌）</div>
                <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {bankerTiles.map((t) => (
                    <DominoSvg key={t.id} tile={t} hidden compact />
                  ))}
                </div>
              </div>

              <div style={{ ...boxStyle, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                <div style={{ fontSize: 14, fontWeight: 700 }}>
                  点选 2 张作为「头道」（高亮），其余 2 张为「尾道」
                </div>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  {playerTiles.map((t, idx) => (
                    <DominoSvg
                      key={t.id}
                      tile={t}
                      selected={frontIdx.includes(idx)}
                      onClick={() => toggleTile(idx)}
                    />
                  ))}
                </div>
                {preview ? (
                  <div style={{ fontSize: 13, color: '#ffe082', textAlign: 'center' }}>
                    头道：{preview.frontEval.label} · 尾道：{preview.backEval.label}
                    {preview.swapped ? '（已自动将较强一道设为尾道）' : ''}
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: '#d7c6b3' }}>请选择正好 2 张骨牌</div>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  <Button label="一键推荐配牌" onClick={applyRecommend} />
                  <Button label="确认开牌比大小" variant="primary" disabled={frontIdx.length !== 2} onClick={confirmSplit} />
                </div>
              </div>
            </div>
          ) : null}

          {phase === 'settled' && playerSplit && bankerSplit && result ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  ...boxStyle,
                  textAlign: 'center',
                  borderColor: result.outcome === 'win' ? '#81c784' : result.outcome === 'lose' ? '#e57373' : '#ffd54f',
                }}
              >
                <div style={{ fontSize: 17, fontWeight: 800, color: result.outcome === 'win' ? '#a5d6a7' : result.outcome === 'lose' ? '#ef9a9a' : '#ffe082' }}>
                  {result.outcome === 'win' ? `全胜！赢得 +${result.delta}` : result.outcome === 'lose' ? `惜败 ${result.delta}` : '一胜一负，和局走水（0）'}
                </div>
                <div style={{ fontSize: 12, marginTop: 4 }}>
                  头道：{result.frontWin ? '你胜' : '庄胜'} · 尾道：{result.backWin ? '你胜' : '庄胜'}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                <div style={boxStyle}>
                  <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 13 }}>庄家配牌</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>头道：{bankerSplit.frontEval.label}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {bankerSplit.front.map((t) => <DominoSvg key={t.id} tile={t} compact />)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>尾道：{bankerSplit.backEval.label}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {bankerSplit.back.map((t) => <DominoSvg key={t.id} tile={t} compact />)}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={boxStyle}>
                  <div style={{ fontWeight: 700, marginBottom: 6, fontSize: 13 }}>你的配牌</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>头道：{playerSplit.frontEval.label}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {playerSplit.front.map((t) => <DominoSvg key={t.id} tile={t} compact />)}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, marginBottom: 4 }}>尾道：{playerSplit.backEval.label}</div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {playerSplit.back.map((t) => <DominoSvg key={t.id} tile={t} compact />)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                {saved.chips >= bet ? (
                  <Button label={`再来一局 (注额 ${bet})`} variant="primary" onClick={deal} />
                ) : (
                  <Button label="筹码不足，一键免费补满" variant="primary" onClick={refill} />
                )}
                <Button label="调整注额" onClick={() => setPhase('bet')} />
              </div>
            </div>
          ) : null}

          <div style={{ fontSize: 11, color: '#d7c6b3', textAlign: 'center' }}>
            纯虚拟筹码单机娱乐，不涉及真钱交易；进度自动保存于本机 localStorage（{PAIGOW_STORAGE_KEY}）。
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
