import { Page, Text, Button, useEffect, useState, useGrokTheme, type CSSProperties } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  BACCARAT_CHIPS,
  BACCARAT_START_CHIPS,
  BACCARAT_STORAGE_KEY,
  RANK_LABEL,
  SUIT_SYMBOL,
  createShoe,
  dealBaccaratHand,
  settleBaccaratBets,
  type BaccaratBets,
  type BaccaratCard,
  type BaccaratHandResult,
  type BaccaratSettleResult,
  type BaccaratWinner,
} from '../rules/baccarat';

const EMPTY_BETS: BaccaratBets = { banker: 0, player: 0, tie: 0, bankerPair: 0, playerPair: 0 };

interface SavedBaccarat {
  chips: number;
  history: BaccaratWinner[];
}

function loadBaccarat(): SavedBaccarat {
  try {
    const raw = localStorage.getItem(BACCARAT_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p?.chips === 'number' && Number.isFinite(p.chips)) {
        const hist = Array.isArray(p.history)
          ? p.history.filter((x: unknown): x is BaccaratWinner => x === 'banker' || x === 'player' || x === 'tie').slice(0, 48)
          : [];
        return { chips: Math.max(0, p.chips), history: hist };
      }
    }
  } catch {
    // fallback
  }
  return { chips: BACCARAT_START_CHIPS, history: [] };
}

function BacCard({ card }: { card: BaccaratCard }) {
  const red = card.suit === 'H' || card.suit === 'D';
  return (
    <div
      style={{
        width: 48,
        height: 68,
        borderRadius: 6,
        background: '#fffdf8',
        color: red ? '#c62828' : '#18222c',
        border: '1.5px solid #cfd8dc',
        boxShadow: '0 2px 5px rgba(0,0,0,0.28)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '4px 6px',
        boxSizing: 'border-box',
        fontWeight: 700,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: 13 }}>{RANK_LABEL[card.rank]}</span>
      <span style={{ fontSize: 20, alignSelf: 'center' }}>{SUIT_SYMBOL[card.suit]}</span>
    </div>
  );
}

/** 根据历史胜负生成简洁大路列（仅庄/闲连柱，和局以小绿点标记） */
function buildBigRoadColumns(history: readonly BaccaratWinner[]): Array<{ side: 'banker' | 'player'; items: Array<{ ties: number }> }> {
  const cols: Array<{ side: 'banker' | 'player'; items: Array<{ ties: number }> }> = [];
  for (const w of history) {
    if (w === 'tie') {
      if (cols.length > 0) {
        const lastCol = cols[cols.length - 1];
        lastCol.items[lastCol.items.length - 1].ties += 1;
      }
      continue;
    }
    if (cols.length === 0 || cols[cols.length - 1].side !== w) {
      cols.push({ side: w, items: [{ ties: 0 }] });
    } else {
      cols[cols.length - 1].items.push({ ties: 0 });
    }
  }
  return cols.slice(-14);
}

export default function Baccarat() {
  const theme = useGrokTheme();
  const [saved, setSaved] = useState<SavedBaccarat>(() => loadBaccarat());
  const [shoe, setShoe] = useState<BaccaratCard[]>(() => createShoe(6));
  const [chip, setChip] = useState(50);
  const [bets, setBets] = useState<BaccaratBets>(EMPTY_BETS);
  const [lastBets, setLastBets] = useState<BaccaratBets>(EMPTY_BETS);
  const [hand, setHand] = useState<BaccaratHandResult | null>(null);
  const [settle, setSettle] = useState<BaccaratSettleResult | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(BACCARAT_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
  }, [saved]);

  const totalStaked = bets.banker + bets.player + bets.tie + bets.bankerPair + bets.playerPair;
  const available = saved.chips - totalStaked;

  const placeBet = (field: keyof BaccaratBets) => {
    if (available < chip) return;
    setBets((prev) => ({ ...prev, [field]: prev[field] + chip }));
  };

  const deal = () => {
    if (totalStaked <= 0) return;
    const activeShoe = shoe.length < 24 ? createShoe(6) : shoe;
    const res = dealBaccaratHand(activeShoe);
    const st = settleBaccaratBets(bets, res);

    setLastBets({ ...bets });
    setShoe(res.remainingShoe);
    setHand(res);
    setSettle(st);
    setSaved((prev) => ({
      chips: Math.max(0, prev.chips + st.netProfit),
      history: [...prev.history, res.winner].slice(-48),
    }));
    setBets(EMPTY_BETS);
  };

  const repeat = () => {
    const need = lastBets.banker + lastBets.player + lastBets.tie + lastBets.bankerPair + lastBets.playerPair;
    if (need > 0 && saved.chips >= need) {
      setBets({ ...lastBets });
    }
  };

  const refill = () => {
    setBets(EMPTY_BETS);
    setSaved((prev) => ({ ...prev, chips: BACCARAT_START_CHIPS }));
  };

  const feltBg = theme.kind === 'dark' ? '#102935' : '#153e52';
  const box: CSSProperties = {
    background: 'rgba(0,0,0,0.24)',
    border: '1px solid rgba(255,255,255,0.16)',
    borderRadius: 10,
    padding: 10,
  };

  const betSpot = (field: keyof BaccaratBets, title: string, odds: string, accent: string) => {
    const amt = bets[field];
    return (
      <button
        type="button"
        onClick={() => placeBet(field)}
        style={{
          position: 'relative',
          padding: '10px 6px',
          borderRadius: 8,
          border: `1.5px solid ${accent}`,
          background: 'rgba(255,255,255,0.08)',
          color: '#f5f9fc',
          cursor: 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 3,
          boxSizing: 'border-box',
        }}
      >
        <span style={{ fontWeight: 800, fontSize: 14 }}>{title}</span>
        <span style={{ fontSize: 11, opacity: 0.85 }}>{odds}</span>
        {amt > 0 ? (
          <span
            style={{
              position: 'absolute',
              top: -6,
              right: -4,
              background: '#ffd54f',
              color: '#1b1b1b',
              borderRadius: 999,
              fontSize: 10,
              padding: '0 6px',
              lineHeight: '16px',
              fontWeight: 800,
            }}
          >
            {amt}
          </span>
        ) : null}
      </button>
    );
  };

  const bankerWins = saved.history.filter((x) => x === 'banker').length;
  const playerWins = saved.history.filter((x) => x === 'player').length;
  const tieWins = saved.history.filter((x) => x === 'tie').length;
  const bigRoad = buildBigRoadColumns(saved.history);

  return (
    <Page
      title="百家乐"
      width="wide"
      lang="zh-Hans"
      summary="6 副牌牌靴百家乐，严格按标准第三张牌补牌表自动发牌结算，附珠盘路与大路缩略。纯虚拟筹码，仅供娱乐。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。纯虚拟筹码仅供单机娱乐；押庄赔 1:0.95（5% 经典抽水），押闲 1:1，押和 1:8（和局时庄/闲注退还本金），庄对/闲对 1:11。
          </Text>
        }
        hudStats={<span>筹码 {saved.chips} · 牌靴余 {shoe.length} 张</span>}
        hudActions={
          <>
            <Button label="发牌开奖" variant="primary" disabled={totalStaked <= 0} onClick={deal} />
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
            background: feltBg,
            color: '#f2f7fa',
            borderRadius: 14,
            border: `1px solid ${theme.border.default}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 13 }}>
            <span>可用筹码：<strong style={{ color: '#ffd54f' }}>{available}</strong>（总 {saved.chips}）</span>
            <span>6 副牌靴余：{shoe.length} / 312 张</span>
            <span>庄 {bankerWins} · 闲 {playerWins} · 和 {tieWins}</span>
          </div>

          {/* 闲家 / 庄家牌面 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <div style={{ ...box, borderColor: hand?.winner === 'player' ? '#64b5f6' : 'rgba(255,255,255,0.16)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontWeight: 700, fontSize: 14 }}>
                <span style={{ color: '#90caf9' }}>闲家 (Player)</span>
                <span>{hand ? `${hand.playerPoints} 点` : '-'}</span>
              </div>
              <div style={{ display: 'flex', gap: 6, minHeight: 70, alignItems: 'center', flexWrap: 'wrap' }}>
                {hand ? hand.playerCards.map((c, i) => <BacCard key={i} card={c} />) : <span style={{ fontSize: 12, opacity: 0.65 }}>下注后点发牌</span>}
              </div>
            </div>

            <div style={{ ...box, borderColor: hand?.winner === 'banker' ? '#ef9a9a' : 'rgba(255,255,255,0.16)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontWeight: 700, fontSize: 14 }}>
                <span style={{ color: '#ef9a9a' }}>庄家 (Banker)</span>
                <span>{hand ? `${hand.bankerPoints} 点` : '-'}</span>
              </div>
              <div style={{ display: 'flex', gap: 6, minHeight: 70, alignItems: 'center', flexWrap: 'wrap' }}>
                {hand ? hand.bankerCards.map((c, i) => <BacCard key={i} card={c} />) : <span style={{ fontSize: 12, opacity: 0.65 }}>自动执行补牌表</span>}
              </div>
            </div>
          </div>

          {hand && settle ? (
            <div style={{ ...box, textAlign: 'center', fontSize: 13, fontWeight: 700 }}>
              <span>
                {hand.natural ? '天牌！' : ''}
                {hand.winner === 'banker' ? '庄胜' : hand.winner === 'player' ? '闲胜' : '和局（庄/闲退本金）'}
                {hand.playerPair ? ' · 闲对' : ''}
                {hand.bankerPair ? ' · 庄对' : ''}
              </span>
              <span style={{ marginLeft: 10, color: settle.netProfit >= 0 ? '#a5d6a7' : '#ef9a9a' }}>
                {settle.netProfit >= 0 ? `本局 +${settle.netProfit}` : `本局 ${settle.netProfit}`}
              </span>
            </div>
          ) : null}

          {/* 筹码与动作 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
              <span style={{ fontSize: 12 }}>筹码：</span>
              {BACCARAT_CHIPS.map((c) => (
                <Button key={c} label={String(c)} variant={chip === c ? 'primary' : 'quiet'} onClick={() => setChip(c)} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button label={`发牌结算 (已押 ${totalStaked})`} variant="primary" disabled={totalStaked <= 0} onClick={deal} />
              <Button label="重复上局" disabled={lastBets.banker + lastBets.player + lastBets.tie + lastBets.bankerPair + lastBets.playerPair === 0} onClick={repeat} />
              <Button label="清空下注" disabled={totalStaked === 0} onClick={() => setBets(EMPTY_BETS)} />
              {saved.chips < 20 ? <Button label="免费补满" onClick={refill} /> : null}
            </div>
          </div>

          {/* 押注区 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {betSpot('player', '押闲', '1 : 1', '#64b5f6')}
            {betSpot('tie', '押和', '1 : 8', '#81c784')}
            {betSpot('banker', '押庄', '1 : 0.95', '#e57373')}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
            {betSpot('playerPair', '闲对', '1 : 11', '#90caf9')}
            {betSpot('bankerPair', '庄对', '1 : 11', '#ef9a9a')}
          </div>

          {/* 珠盘路 + 大路缩略 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>珠盘路（近 24 局）</div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {saved.history.length === 0 ? (
                <span style={{ fontSize: 12, opacity: 0.65 }}>暂无路单记录</span>
              ) : (
                saved.history.slice(-24).map((w, i) => (
                  <span
                    key={i}
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 999,
                      background: w === 'banker' ? '#c62828' : w === 'player' ? '#1565c0' : '#2e7d32',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  >
                    {w === 'banker' ? '庄' : w === 'player' ? '闲' : '和'}
                  </span>
                ))
              )}
            </div>

            <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>大路缩略</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              {bigRoad.length === 0 ? (
                <span style={{ fontSize: 12, opacity: 0.65 }}>开局后自动绘制连庄/连闲走势</span>
              ) : (
                bigRoad.map((col, ci) => (
                  <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                    {col.items.slice(0, 6).map((item, ri) => (
                      <span
                        key={ri}
                        style={{
                          width: 16,
                          height: 16,
                          borderRadius: 999,
                          border: `2.5px solid ${col.side === 'banker' ? '#ef5350' : '#42a5f5'}`,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 9,
                          color: '#a5d6a7',
                          boxSizing: 'border-box',
                        }}
                      >
                        {item.ties > 0 ? item.ties : ''}
                      </span>
                    ))}
                  </div>
                ))
              )}
            </div>
            <div style={{ fontSize: 11, color: '#b7d3e0' }}>
              纯虚拟筹码仅供单机娱乐，不涉及真钱交易；进度保存在 localStorage（{BACCARAT_STORAGE_KEY}）。
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
