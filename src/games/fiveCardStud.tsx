import { Page, Text, Button, useEffect, useState, useGrokTheme, type CSSProperties } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  STUD_START_CHIPS,
  STUD_STORAGE_KEY,
  applyStudAction,
  startStudHand,
  stepAiStud,
  type PokerCard,
  type StudState,
} from '../rules/fiveCardStud';
import { RANK_LABEL, SUIT_SYMBOL, evaluateFiveCards } from '../rules/texasHoldem';

interface SavedStud {
  chips: number[];
  handNo: number;
}

function loadStud(): SavedStud | null {
  try {
    const raw = localStorage.getItem(STUD_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (Array.isArray(p?.chips) && p.chips.length === 3 && p.chips.every((n: unknown) => typeof n === 'number' && Number.isFinite(n))) {
      return { chips: p.chips, handNo: Number(p.handNo) || 1 };
    }
  } catch {
    // fallback
  }
  return null;
}

function StudCard({ card, hidden, small }: { card?: PokerCard | null; hidden?: boolean; small?: boolean }) {
  const w = small ? 36 : 48;
  const h = small ? 52 : 68;
  if (hidden || !card) {
    return (
      <div
        aria-label="暗牌"
        style={{
          width: w,
          height: h,
          borderRadius: 6,
          background: 'repeating-linear-gradient(135deg, #4b2a47 0 5px, #683b62 5px 10px)',
          border: '1.5px solid #d5a6bd',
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
        background: '#fffdf9',
        color: red ? '#c62828' : '#18222c',
        border: '1.5px solid #cfd8dc',
        boxShadow: '0 2px 4px rgba(0,0,0,0.24)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: small ? '2px 4px' : '4px 5px',
        boxSizing: 'border-box',
        fontWeight: 700,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: small ? 11 : 13 }}>{RANK_LABEL[card.rank]}</span>
      <span style={{ fontSize: small ? 15 : 20, alignSelf: 'center' }}>{SUIT_SYMBOL[card.suit]}</span>
    </div>
  );
}

export default function FiveCardStud() {
  const theme = useGrokTheme();
  const [state, setState] = useState<StudState>(() => {
    const saved = loadStud();
    return startStudHand(saved?.chips, saved?.handNo ?? 1);
  });

  useEffect(() => {
    if (state.phase === 'showdown') {
      try {
        localStorage.setItem(
          STUD_STORAGE_KEY,
          JSON.stringify({ chips: state.players.map((p) => p.chips), handNo: state.handNo }),
        );
      } catch {
        // ignore
      }
    }
  }, [state]);

  useEffect(() => {
    if (state.phase !== 'playing' || state.turn < 0) return;
    const cur = state.players[state.turn];
    if (!cur || cur.isHuman) return;
    const timer = window.setTimeout(() => {
      setState((prev) => stepAiStud(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const isMyTurn = state.phase === 'playing' && state.turn === 0 && !human.folded && !human.allIn;
  const toCall = Math.max(0, state.currentBet - human.bet);

  const nextHand = () => {
    setState((prev) => startStudHand(prev.players.map((p) => p.chips), prev.handNo + 1));
  };

  const refill = () => {
    setState(startStudHand([STUD_START_CHIPS, STUD_START_CHIPS, STUD_START_CHIPS], 1));
  };

  const feltBg = theme.kind === 'dark' ? '#1c243b' : '#243052';
  const box: CSSProperties = {
    background: 'rgba(0,0,0,0.24)',
    border: '1px solid rgba(255,255,255,0.16)',
    borderRadius: 10,
    padding: 10,
  };

  const humanEval =
    human.holeCard && human.upCards.length === 4
      ? evaluateFiveCards([human.holeCard, ...human.upCards]).label
      : `已发 ${(human.holeCard ? 1 : 0) + human.upCards.length} 张`;

  return (
    <Page
      title="五张梭哈"
      width="wide"
      lang="zh-Hans"
      summary="三人五张梭哈（使用标准 52 张扑克牌）：一暗四明逐张发牌，每轮明牌最大者先说话。纯虚拟筹码，仅供娱乐。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。纯虚拟筹码仅供单机娱乐；使用标准 52 张牌，开局一暗一明，随后逐张发明牌至 5 张，每轮明牌最大者先行动，最终亮底牌比 5 张扑克牌型。
          </Text>
        }
        hudStats={<span>筹码 {human.chips} · 底池 {state.pot} · 第 {state.street} 张</span>}
        hudActions={
          <>
            {state.phase === 'showdown' && human.chips > 0 ? (
              <Button label="下一局" variant="primary" onClick={nextHand} />
            ) : null}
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
            color: '#f2f4fb',
            borderRadius: 14,
            border: `1px solid ${theme.border.default}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 13 }}>
            <span>第 {state.handNo} 局 · 第 {state.street}/5 张牌（标准 52 张）</span>
            <span style={{ fontWeight: 700, color: '#ffd97d' }}>底池：{state.pot} · 最小注：{state.minBet}</span>
            <span>你的筹码：{human.chips}</span>
          </div>

          {/* 对手区 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
            {state.players.slice(1).map((p) => {
              const active = state.phase === 'playing' && state.turn === p.id;
              const win = state.winnerIds.includes(p.id);
              const reveal = state.phase === 'showdown' && !p.folded && state.players.filter((x) => !x.folded).length > 1;
              return (
                <div
                  key={p.id}
                  style={{
                    ...box,
                    borderColor: win ? '#ffd97d' : active ? '#82d8ff' : 'rgba(255,255,255,0.16)',
                    opacity: p.folded ? 0.55 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 700 }}>
                    <span>{p.name}</span>
                    <span style={{ color: '#ffd97d' }}>{p.chips}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    <StudCard card={p.holeCard} hidden={!reveal} small />
                    {p.upCards.map((c, i) => <StudCard key={i} card={c} small />)}
                  </div>
                  <div style={{ fontSize: 11, color: '#cfd9f2' }}>
                    {reveal && p.holeCard && p.upCards.length === 4
                      ? evaluateFiveCards([p.holeCard, ...p.upCards]).label
                      : p.lastAction}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 你的手牌与操作 */}
          <div
            style={{
              ...box,
              borderColor: state.winnerIds.includes(0) ? '#ffd97d' : isMyTurn ? '#82d8ff' : 'rgba(255,255,255,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 14 }}>
              <strong>你（第 1 张为暗牌）· {humanEval}</strong>
              <span style={{ fontSize: 12, color: '#cfd9f2' }}>本轮已投 {human.bet} · 本局总投 {human.totalBet}</span>
            </div>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                <StudCard card={human.holeCard} />
                <span style={{ fontSize: 10, color: '#cfd9f2' }}>暗牌</span>
              </div>
              {human.upCards.map((c, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                  <StudCard card={c} />
                  <span style={{ fontSize: 10, color: '#cfd9f2' }}>明牌{i + 1}</span>
                </div>
              ))}
            </div>

            {state.phase === 'playing' ? (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {isMyTurn ? (
                  <>
                    {toCall === 0 ? (
                      <>
                        <Button label="过牌" variant="primary" onClick={() => setState((s) => applyStudAction(s, 0, 'check'))} />
                        {human.chips >= state.minBet ? (
                          <Button
                            label={`下注 (${state.minBet})`}
                            onClick={() => setState((s) => applyStudAction(s, 0, 'bet', state.minBet))}
                          />
                        ) : null}
                      </>
                    ) : (
                      <>
                        <Button
                          label={human.chips <= toCall ? `全押跟注 (${human.chips})` : `跟注 (${toCall})`}
                          variant="primary"
                          onClick={() => setState((s) => applyStudAction(s, 0, 'call'))}
                        />
                        {human.chips > toCall + state.minBet ? (
                          <Button
                            label={`加注至 ${state.currentBet + state.minBet}`}
                            onClick={() => setState((s) => applyStudAction(s, 0, 'raise', state.currentBet + state.minBet))}
                          />
                        ) : null}
                      </>
                    )}
                    {human.chips > 0 ? (
                      <Button label={`全押 (${human.chips})`} onClick={() => setState((s) => applyStudAction(s, 0, 'allin'))} />
                    ) : null}
                    <Button label="弃牌" onClick={() => setState((s) => applyStudAction(s, 0, 'fold'))} />
                  </>
                ) : (
                  <span style={{ fontSize: 13, color: '#cfd9f2' }}>
                    {human.folded ? '已弃牌，等待结算…' : human.allIn ? '已全押，等待亮牌…' : `等待 ${state.players[state.turn]?.name ?? '对手'} 行动…`}
                  </span>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                {human.chips > 0 ? (
                  <Button label="下一局" variant="primary" onClick={nextHand} />
                ) : (
                  <Button label="筹码耗尽，一键免费补满" variant="primary" onClick={refill} />
                )}
              </div>
            )}
          </div>

          <div style={{ ...box, fontSize: 12, lineHeight: 1.55 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>牌局播报</div>
            {state.log.slice(0, 4).map((l, i) => (
              <div key={i} style={{ opacity: i === 0 ? 1 : 0.78 }}>{l}</div>
            ))}
            <div style={{ marginTop: 6, fontSize: 11, color: '#b7c6e6' }}>
              纯虚拟筹码仅供单机娱乐，不涉及真钱交易；进度自动保存在 localStorage（{STUD_STORAGE_KEY}）。
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
