import { Page, Text, Button, useEffect, useState, useGrokTheme, type CSSProperties } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  HOLDEM_START_CHIPS,
  HOLDEM_STORAGE_KEY,
  RANK_LABEL,
  SUIT_SYMBOL,
  applyHoldemAction,
  evaluateBestHand,
  startHoldemHand,
  stepAiHoldem,
  type HoldemState,
  type PokerCard,
} from '../rules/texasHoldem';

interface SavedHoldem {
  chips: number[];
  dealer: number;
  handNo: number;
}

function loadHoldem(): SavedHoldem | null {
  try {
    const raw = localStorage.getItem(HOLDEM_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (Array.isArray(p?.chips) && p.chips.length === 4 && p.chips.every((n: unknown) => typeof n === 'number' && Number.isFinite(n))) {
      return { chips: p.chips, dealer: Number(p.dealer) || 0, handNo: Number(p.handNo) || 1 };
    }
  } catch {
    // fallback
  }
  return null;
}

function CardTile({ card, hidden, small }: { card?: PokerCard; hidden?: boolean; small?: boolean }) {
  const w = small ? 36 : 50;
  const h = small ? 52 : 72;
  if (hidden || !card) {
    return (
      <div
        aria-label="暗牌"
        style={{
          width: w,
          height: h,
          borderRadius: 6,
          background: 'repeating-linear-gradient(45deg, #273c75 0 5px, #192a56 5px 10px)',
          border: '1.5px solid #8ea8db',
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
        boxShadow: '0 2px 4px rgba(0,0,0,0.25)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: small ? '2px 4px' : '4px 6px',
        boxSizing: 'border-box',
        fontWeight: 700,
        lineHeight: 1,
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: small ? 11 : 13 }}>{RANK_LABEL[card.rank]}</span>
      <span style={{ fontSize: small ? 15 : 21, alignSelf: 'center' }}>{SUIT_SYMBOL[card.suit]}</span>
    </div>
  );
}

const STREET_LABEL: Record<HoldemState['street'], string> = {
  preflop: '翻牌前',
  flop: '翻牌圈',
  turn: '转牌圈',
  river: '河牌圈',
  showdown: '摊牌结算',
};

export default function TexasHoldem() {
  const theme = useGrokTheme();
  const [state, setState] = useState<HoldemState>(() => {
    const saved = loadHoldem();
    return startHoldemHand(saved?.chips, saved?.dealer ?? 0, saved?.handNo ?? 1);
  });

  useEffect(() => {
    if (state.street === 'showdown') {
      try {
        localStorage.setItem(
          HOLDEM_STORAGE_KEY,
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
  }, [state]);

  useEffect(() => {
    if (state.street === 'showdown' || state.turn < 0) return;
    const p = state.players[state.turn];
    if (!p || p.isHuman) return;
    const timer = window.setTimeout(() => {
      setState((prev) => stepAiHoldem(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const isMyTurn = state.street !== 'showdown' && state.turn === 0 && !human.folded && !human.allIn;
  const toCall = Math.max(0, state.currentBet - human.bet);
  const minRaiseTo = state.currentBet + state.minRaise;
  const halfPotRaise = Math.max(minRaiseTo, state.currentBet + Math.round(state.pot * 0.5));
  const fullPotRaise = Math.max(minRaiseTo, state.currentBet + state.pot);

  const myBestLabel =
    state.community.length >= 3 && human.hole.length === 2
      ? evaluateBestHand([...human.hole, ...state.community]).label
      : '两张底牌';

  const nextHand = () => {
    setState((prev) =>
      startHoldemHand(
        prev.players.map((p) => p.chips),
        (prev.dealer + 1) % 4,
        prev.handNo + 1,
      ),
    );
  };

  const refill = () => {
    setState(startHoldemHand([HOLDEM_START_CHIPS, HOLDEM_START_CHIPS, HOLDEM_START_CHIPS, HOLDEM_START_CHIPS], 0, 1));
  };

  const feltBg = theme.kind === 'dark' ? '#0f3026' : '#164a3a';
  const box: CSSProperties = {
    background: 'rgba(0,0,0,0.22)',
    border: '1px solid rgba(255,255,255,0.16)',
    borderRadius: 10,
    padding: 10,
  };

  return (
    <Page
      title="德州扑克"
      width="wide"
      lang="zh-Hans"
      summary="四人无限注德州扑克单机桌，两张底牌加五张公共牌，完整四轮下注与精确 7 选 5 牌型评估。纯虚拟筹码，仅供娱乐。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。纯虚拟筹码仅供单机娱乐；盲注 10/20 轮转，支持过牌、跟注、加注、全押（含边池与平分底池）和弃牌。
          </Text>
        }
        hudStats={<span>筹码 {human.chips} · 底池 {state.pot} · {STREET_LABEL[state.street]}</span>}
        hudActions={
          <>
            {state.street === 'showdown' && human.chips > 0 ? (
              <Button label="下一手" variant="primary" onClick={nextHand} />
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
            color: '#f2f7f4',
            borderRadius: 14,
            border: `1px solid ${theme.border.default}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 13 }}>
            <span>第 {state.handNo} 手 · {STREET_LABEL[state.street]}</span>
            <span style={{ fontWeight: 700, color: '#ffd97d' }}>底池：{state.pot} · 当前注额：{state.currentBet}</span>
            <span>你的筹码：{human.chips}</span>
          </div>

          {/* 电脑对手 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
            {state.players.slice(1).map((p) => {
              const active = state.street !== 'showdown' && state.turn === p.id;
              const win = state.winnerIds.includes(p.id);
              const reveal = state.street === 'showdown' && !p.folded && state.players.filter((x) => !x.folded).length > 1;
              return (
                <div
                  key={p.id}
                  style={{
                    ...box,
                    borderColor: win ? '#ffd97d' : active ? '#7ef0b8' : 'rgba(255,255,255,0.16)',
                    opacity: p.folded ? 0.55 : 1,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                    minWidth: 0,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
                    <span>{p.name}{state.dealer === p.id ? ' (D)' : ''}</span>
                    <span style={{ color: '#ffd97d' }}>{p.chips}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                    {p.hole.map((c, i) => (
                      <CardTile key={i} card={c} hidden={!reveal} small />
                    ))}
                  </div>
                  <div style={{ fontSize: 11, textAlign: 'center', color: '#d0e6dc' }}>
                    {reveal && state.community.length >= 5
                      ? evaluateBestHand([...p.hole, ...state.community]).label
                      : p.lastAction}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 公共牌区 */}
          <div style={{ ...box, textAlign: 'center' }}>
            <div style={{ fontSize: 12, color: '#cde3d8', marginBottom: 8 }}>公共牌（Community Cards）</div>
            <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
              {[0, 1, 2, 3, 4].map((i) =>
                state.community[i] ? (
                  <CardTile key={i} card={state.community[i]} />
                ) : (
                  <div
                    key={i}
                    style={{
                      width: 50,
                      height: 72,
                      borderRadius: 6,
                      border: '1.5px dashed rgba(255,255,255,0.28)',
                      background: 'rgba(0,0,0,0.12)',
                    }}
                  />
                ),
              )}
            </div>
          </div>

          {/* 你的手牌与操作 */}
          <div
            style={{
              ...box,
              borderColor: state.winnerIds.includes(0) ? '#ffd97d' : isMyTurn ? '#7ef0b8' : 'rgba(255,255,255,0.2)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 14 }}>
              <strong>你{state.dealer === 0 ? ' (D)' : ''} · 当前牌型：{myBestLabel}</strong>
              <span style={{ fontSize: 12, color: '#cde3d8' }}>本轮已投 {human.bet} · 本手总投 {human.totalBet}</span>
            </div>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              {human.hole.map((c, i) => <CardTile key={i} card={c} />)}
            </div>

            {state.street !== 'showdown' ? (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
                {isMyTurn ? (
                  <>
                    {toCall === 0 ? (
                      <Button label="过牌" variant="primary" onClick={() => setState((s) => applyHoldemAction(s, 0, 'check'))} />
                    ) : (
                      <Button
                        label={human.chips <= toCall ? `全押跟注 (${human.chips})` : `跟注 (${toCall})`}
                        variant="primary"
                        onClick={() => setState((s) => applyHoldemAction(s, 0, 'call'))}
                      />
                    )}
                    {human.chips > toCall ? (
                      <>
                        <Button
                          label={`加注至 ${minRaiseTo}`}
                          onClick={() => setState((s) => applyHoldemAction(s, 0, 'raise', minRaiseTo))}
                        />
                        {halfPotRaise > minRaiseTo && human.chips + human.bet > halfPotRaise ? (
                          <Button
                            label={`半池 (${halfPotRaise})`}
                            onClick={() => setState((s) => applyHoldemAction(s, 0, 'raise', halfPotRaise))}
                          />
                        ) : null}
                        {fullPotRaise > halfPotRaise && human.chips + human.bet > fullPotRaise ? (
                          <Button
                            label={`满池 (${fullPotRaise})`}
                            onClick={() => setState((s) => applyHoldemAction(s, 0, 'raise', fullPotRaise))}
                          />
                        ) : null}
                        <Button
                          label={`全押 (${human.chips})`}
                          onClick={() => setState((s) => applyHoldemAction(s, 0, 'allin'))}
                        />
                      </>
                    ) : null}
                    <Button label="弃牌" onClick={() => setState((s) => applyHoldemAction(s, 0, 'fold'))} />
                  </>
                ) : (
                  <span style={{ fontSize: 13, color: '#cde3d8' }}>
                    {human.folded ? '已弃牌，等待本手结束…' : human.allIn ? '已全押，等待摊牌…' : `等待 ${state.players[state.turn]?.name ?? '对手'} 行动…`}
                  </span>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                {human.chips > 0 ? (
                  <Button label="发下一手" variant="primary" onClick={nextHand} />
                ) : (
                  <Button label="筹码耗尽，一键免费补满" variant="primary" onClick={refill} />
                )}
              </div>
            )}
          </div>

          <div style={{ ...box, fontSize: 12, lineHeight: 1.55 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>牌局记录</div>
            {state.log.slice(0, 4).map((l, i) => (
              <div key={i} style={{ opacity: i === 0 ? 1 : 0.78 }}>{l}</div>
            ))}
            <div style={{ marginTop: 6, fontSize: 11, color: '#b7d6c6' }}>
              纯虚拟筹码仅供单机娱乐，不涉及真钱交易；筹码进度自动保存在 localStorage（{HOLDEM_STORAGE_KEY}）。
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
