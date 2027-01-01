import { Page, Text, Button, useEffect, useState, useGrokTheme, type CSSProperties } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  RANK_TEXT,
  SUIT_SYMBOL,
  ZJH_BET_TIERS,
  ZJH_START_CHIPS,
  ZJH_STORAGE_KEY,
  activePlayers,
  allInShowdown,
  callBet,
  callCostFor,
  compareCostFor,
  compareWithTarget,
  evaluateZjhHand,
  foldPlayer,
  lookAtCards,
  raiseBet,
  startZjhHand,
  stepAiZjh,
  type ZjhCard,
  type ZjhState,
} from '../rules/zhajinhua';

interface SavedZjh {
  chips: number[];
  dealer: number;
  handNo: number;
}

function loadSaved(): SavedZjh | null {
  try {
    const raw = localStorage.getItem(ZJH_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (Array.isArray(p?.chips) && p.chips.length === 4 && p.chips.every((n: unknown) => typeof n === 'number' && Number.isFinite(n))) {
      return { chips: p.chips, dealer: Number(p.dealer) || 0, handNo: Number(p.handNo) || 1 };
    }
  } catch {
    // 损坏时自动回退新局
  }
  return null;
}

function saveProgress(state: ZjhState) {
  try {
    localStorage.setItem(
      ZJH_STORAGE_KEY,
      JSON.stringify({
        chips: state.players.map((p) => p.chips),
        dealer: state.dealer,
        handNo: state.handNo,
      }),
    );
  } catch {
    // ignore
  }
}

function CardView({ card, hidden, small }: { card?: ZjhCard; hidden?: boolean; small?: boolean }) {
  const w = small ? 26 : 52;
  const h = small ? 38 : 74;
  if (hidden || !card) {
    return (
      <div
        aria-label="暗牌"
        style={{
          width: w,
          height: h,
          borderRadius: 6,
          background: 'repeating-linear-gradient(135deg, #1f3b5c 0 5px, #2b507a 5px 10px)',
          border: '1.5px solid #9ec2e6',
          boxShadow: '0 2px 5px rgba(0,0,0,0.28)',
          flexShrink: 0,
        }}
      />
    );
  }
  const red = card.suit === 'H' || card.suit === 'D';
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: 6,
        background: '#fffdf8',
        color: red ? '#c62828' : '#18222c',
        border: '1.5px solid #cfd8dc',
        boxShadow: '0 2px 5px rgba(0,0,0,0.25)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: small ? '2px 3px' : '4px 6px',
        boxSizing: 'border-box',
        fontWeight: 700,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: small ? 11 : 14 }}>{RANK_TEXT[card.rank]}</span>
      <span style={{ fontSize: small ? 13 : 22, alignSelf: 'center' }}>{SUIT_SYMBOL[card.suit]}</span>
    </div>
  );
}

export default function Zhajinhua() {
  const theme = useGrokTheme();
  const [state, setState] = useState<ZjhState>(() => {
    const saved = loadSaved();
    return startZjhHand(saved?.chips, saved?.dealer ?? 0, saved?.handNo ?? 1);
  });
  const [pickingCompare, setPickingCompare] = useState(false);

  useEffect(() => {
    if (state.phase === 'settled') {
      saveProgress(state);
    }
  }, [state]);

  // 电脑对手自动按节奏行动
  useEffect(() => {
    if (state.phase !== 'playing') return;
    const cur = state.players[state.turn];
    if (!cur || cur.isHuman) return;
    const timer = window.setTimeout(() => {
      setState((prev) => stepAiZjh(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const isMyTurn = state.phase === 'playing' && state.turn === 0 && !human.folded && !human.out;
  const callCost = callCostFor(human, state.unitBet);
  const compareCost = compareCostFor(human, state.unitBet);
  const nextTier = ZJH_BET_TIERS.find((t) => t > state.unitBet);
  const raiseCost = nextTier ? (human.seen ? nextTier * 2 : nextTier) : 0;
  const compareTargets = activePlayers(state.players).filter((p) => p.id !== 0);

  const nextHand = () => {
    setPickingCompare(false);
    setState((prev) =>
      startZjhHand(
        prev.players.map((p) => p.chips),
        (prev.dealer + 1) % 4,
        prev.handNo + 1,
      ),
    );
  };

  const refillChips = () => {
    setPickingCompare(false);
    setState(startZjhHand([ZJH_START_CHIPS, ZJH_START_CHIPS, ZJH_START_CHIPS, ZJH_START_CHIPS], 0, 1));
  };

  const feltBg = theme.kind === 'dark' ? '#123828' : '#184d37';
  const cardPanel: CSSProperties = {
    background: theme.kind === 'dark' ? 'rgba(10, 22, 17, 0.72)' : 'rgba(255, 255, 255, 0.14)',
    border: '1px solid rgba(255,255,255,0.18)',
    borderRadius: 10,
    padding: 10,
    color: '#f4f7f5',
  };

  const humanEval = human.cards.length === 3 ? evaluateZjhHand(human.cards) : null;

  return (
    <Page
      title="炸金花"
      width="wide"
      lang="zh-Hans"
      summary="四人三张牌对局，支持闷牌跟注、看牌加倍、加注、指定对手比牌、弃牌与孤注一掷。纯虚拟筹码，仅供单机娱乐。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。纯虚拟筹码仅供单机娱乐；牌型顺序：豹子 &gt; 顺金 &gt; 金花 &gt; 顺子（A-K-Q 最大，A-2-3 最小）&gt; 对子 &gt; 单张，不同花 2-3-5 克制豹子。
          </Text>
        }
        hudStats={
          <span>
            筹码 {human.chips} · 底池 {state.pot} · 单注 {state.unitBet}
          </span>
        }
        hudActions={
          <>
            {state.phase === 'settled' && human.chips >= state.ante ? (
              <Button label="下一局" variant="primary" onClick={nextHand} />
            ) : null}
            <Button label="免费补满" onClick={refillChips} />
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
            color: '#f4f7f5',
            borderRadius: 14,
            border: `1px solid ${theme.border.default}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* 顶部筹码与轮次状态 */}
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 13 }}>
            <span>第 {state.handNo} 局 · 第 {state.round}/{state.maxRounds} 轮</span>
            <span style={{ fontWeight: 700, color: '#ffd97d' }}>底池：{state.pot} · 当前闷注：{state.unitBet}</span>
            <span>你的筹码：{human.chips}</span>
          </div>

          {/* 电脑对手区 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {state.players.slice(1).map((p) => {
              const active = state.phase === 'playing' && state.turn === p.id;
              const isWinner = state.winnerIds.includes(p.id);
              const showFace = state.phase === 'settled' && !p.folded && p.cards.length === 3;
              return (
                <div
                  key={p.id}
                  style={{
                    ...cardPanel,
                    borderColor: isWinner ? '#ffd97d' : active ? '#7ef0b8' : 'rgba(255,255,255,0.18)',
                    opacity: p.folded || p.out ? 0.58 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    minWidth: 0,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 4, fontSize: 12, fontWeight: 700 }}>
                    <span>{p.name}{state.dealer === p.id ? ' (庄)' : ''}</span>
                    <span style={{ color: '#ffd97d' }}>{p.chips}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                    {[0, 1, 2].map((idx) => (
                      <CardView key={idx} card={p.cards[idx]} hidden={!showFace} small />
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: '#d8e9df', textAlign: 'center', wordBreak: 'break-word' }}>
                    {showFace ? evaluateZjhHand(p.cards).label : p.lastAction}
                    {!showFace && p.seen && !p.folded && !p.out ? ' · 已看牌' : ''}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 你的手牌与操作区 */}
          <div
            style={{
              ...cardPanel,
              borderColor: state.winnerIds.includes(0) ? '#ffd97d' : isMyTurn ? '#7ef0b8' : 'rgba(255,255,255,0.22)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 15 }}>
                你{state.dealer === 0 ? ' (庄)' : ''} · {human.seen || state.phase === 'settled' ? (humanEval?.label ?? '无牌') : '闷牌中（未看牌）'}
              </strong>
              <span style={{ fontSize: 12, color: '#d8e9df' }}>本局已投入 {human.contributed} · {human.lastAction}</span>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              {human.cards.map((card, idx) => (
                <CardView key={idx} card={card} hidden={!human.seen && state.phase !== 'settled'} />
              ))}
            </div>

            {/* 行动按钮 */}
            {state.phase === 'playing' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {!human.seen && !human.folded && !human.out ? (
                    <Button label="看牌" onClick={() => setState((prev) => lookAtCards(prev, 0))} />
                  ) : null}
                  {isMyTurn ? (
                    <>
                      {human.chips >= callCost ? (
                        <Button
                          label={`${human.seen ? '跟注' : '闷牌跟注'} (${callCost})`}
                          variant="primary"
                          onClick={() => {
                            setPickingCompare(false);
                            setState((prev) => callBet(prev, 0));
                          }}
                        />
                      ) : (
                        <Button
                          label={`孤注一掷 (${human.chips})`}
                          variant="primary"
                          onClick={() => {
                            setPickingCompare(false);
                            setState((prev) => allInShowdown(prev, 0));
                          }}
                        />
                      )}
                      {nextTier && human.chips >= raiseCost ? (
                        <Button
                          label={`加注至 ${nextTier} (出 ${raiseCost})`}
                          onClick={() => {
                            setPickingCompare(false);
                            setState((prev) => raiseBet(prev, 0, nextTier));
                          }}
                        />
                      ) : null}
                      {compareTargets.length > 0 && human.chips >= compareCost ? (
                        <Button
                          label={`比牌 (${compareCost})`}
                          onClick={() => {
                            if (compareTargets.length === 1) {
                              setState((prev) => compareWithTarget(prev, 0, compareTargets[0].id));
                            } else {
                              setPickingCompare((v) => !v);
                            }
                          }}
                        />
                      ) : null}
                      <Button
                        label="弃牌"
                        onClick={() => {
                          setPickingCompare(false);
                          setState((prev) => foldPlayer(prev, 0));
                        }}
                      />
                    </>
                  ) : (
                    <span style={{ fontSize: 13, color: '#cfe6d9' }}>
                      {human.folded || human.out ? '你已退出本局，等待电脑结算…' : `等待 ${state.players[state.turn]?.name ?? '对手'} 行动…`}
                    </span>
                  )}
                </div>

                {pickingCompare && isMyTurn ? (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
                    <span style={{ fontSize: 12 }}>选择比牌对象：</span>
                    {compareTargets.map((t) => (
                      <Button
                        key={t.id}
                        label={`与 ${t.name} 比牌`}
                        onClick={() => {
                          setPickingCompare(false);
                          setState((prev) => compareWithTarget(prev, 0, t.id));
                        }}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                {human.chips >= state.ante ? (
                  <Button label="开始下一局" variant="primary" onClick={nextHand} />
                ) : (
                  <Button label="筹码不足，一键免费补满" variant="primary" onClick={refillChips} />
                )}
              </div>
            )}
          </div>

          {/* 牌局记录与纯虚拟筹码声明 */}
          <div style={{ ...cardPanel, fontSize: 12, lineHeight: 1.55 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>牌局播报</div>
            {state.log.slice(0, 4).map((line, i) => (
              <div key={i} style={{ opacity: i === 0 ? 1 : 0.78 }}>{line}</div>
            ))}
            <div style={{ marginTop: 6, fontSize: 11, color: '#b7d6c6' }}>
              提示：全部为纯虚拟筹码单机娱乐，不涉及真钱与支付；筹码输光可随时免费补满。进度保存在本机 localStorage（{ZJH_STORAGE_KEY}）。
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
