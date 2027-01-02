import {
  Button,
  Page,
  Text,
  useEffect,
  useMemo,
  useState,
  useGrokTheme,
  type CSSProperties,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  JP_CHARM_MAP,
  JP_HAND_NAMES,
  JP_STAGES,
  buyJpShopItem,
  createJpRun,
  discardJpCards,
  evaluateJpPlay,
  loadJpState,
  nextJpStage,
  playJpCards,
  rankLabel,
  rerollJpShop,
  saveJpState,
  sellJpCharm,
  suitLabel,
  type JpHandType,
  type JpState,
} from '../rules/jokerPoker';

export default function JokerPoker() {
  const theme = useGrokTheme();
  const [state, setState] = useState<JpState>(() => loadJpState() ?? createJpRun());
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  useEffect(() => {
    saveJpState(state);
  }, [state]);

  const spec = JP_STAGES[state.stage - 1] ?? JP_STAGES[0];
  const maxSelect = spec.constraint === 'max_four_cards' ? 4 : 5;

  const selectedCards = useMemo(
    () => state.hand.filter((c) => selectedIds.includes(c.id)),
    [state.hand, selectedIds],
  );

  const preview = useMemo(
    () => (selectedCards.length > 0 ? evaluateJpPlay(state, selectedCards) : null),
    [state, selectedCards],
  );

  const toggleCard = (id: number) => {
    setSelectedIds((cur) => {
      if (cur.includes(id)) return cur.filter((x) => x !== id);
      if (cur.length >= maxSelect) return cur;
      return [...cur, id];
    });
  };

  const onPlay = () => {
    if (selectedIds.length === 0) return;
    setState((prev) => playJpCards(prev, selectedIds));
    setSelectedIds([]);
  };

  const onDiscard = () => {
    if (selectedIds.length === 0) return;
    setState((prev) => discardJpCards(prev, selectedIds));
    setSelectedIds([]);
  };

  const restart = () => {
    setSelectedIds([]);
    setState(createJpRun());
  };

  const dark = theme.kind === 'dark';
  const panelStyle: CSSProperties = {
    background: dark ? '#1d2530' : '#fffdf9',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 10,
    boxSizing: 'border-box',
  };

  return (
    <Page
      title="小丑牌"
      width="wide"
      lang="zh-Hans"
      summary="原创八关扑克倍率构筑：打扑克牌型计「筹码 × 倍率」，关间逛商店购入奇牌与牌型秘卷叠加连招。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。从 8 张手牌中选 1–5 张打出标准扑克牌型凑够本关目标分；通关后在商店购买奇牌（最多 5 张）与牌型秘卷放大倍率。存档保存在本机。
          </Text>
        }
        hudStats={
          <span>
            第 {state.stage}/8 关 · 分数 {state.score}/{spec.target} · 金币 {state.gold}
          </span>
        }
        hudActions={
          <Button variant="quiet" onClick={restart} label="重开一局" />
        }
      >
        <div
          style={{
            background: dark ? '#131922' : '#eef2ec',
            borderRadius: 12,
            padding: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            boxSizing: 'border-box',
            maxWidth: '100%',
            overflowX: 'hidden',
          }}
        >
          {/* 关卡信息栏 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 14 }}>
                第 {state.stage} 关 · {spec.name}（目标 {spec.target} 分）
              </strong>
              <span style={{ fontSize: 13, fontWeight: 700, color: theme.text.accent }}>
                当前 {state.score} 分 · 金币 {state.gold}
              </span>
            </div>
            <div style={{ fontSize: 12, color: theme.text.secondary }}>
              剩余出牌：{state.handsLeft} 次 · 剩余弃牌：{state.discardsLeft} 次 · 牌堆余 {state.deck.length} 张
            </div>
            {spec.constraintDesc ? (
              <div style={{ fontSize: 12, color: theme.text.warning, fontWeight: 600 }}>
                {spec.constraintDesc}
              </div>
            ) : null}
          </div>

          {/* 奇牌槽（最多 5 张） */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <strong style={{ fontSize: 12 }}>已装备奇牌（{state.charms.length}/5）</strong>
            {state.charms.length === 0 ? (
              <span style={{ fontSize: 12, color: theme.text.tertiary }}>暂无奇牌，过关后可在商店购入。</span>
            ) : (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {state.charms.map((cid, idx) => {
                  const def = JP_CHARM_MAP[cid];
                  return (
                    <div
                      key={cid + idx}
                      style={{
                        fontSize: 11,
                        padding: '5px 8px',
                        borderRadius: 8,
                        border: `1px solid ${theme.fill.accent}`,
                        background: theme.fill.accentSubtle,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        maxWidth: 165,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                        <strong>{def?.name ?? cid}</strong>
                        <button
                          type="button"
                          onClick={() => setState((prev) => sellJpCharm(prev, idx))}
                          style={{
                            fontSize: 10,
                            padding: '0 4px',
                            border: 'none',
                            borderRadius: 4,
                            cursor: 'pointer',
                            background: theme.fill.secondary,
                            color: theme.text.primary,
                          }}
                        >
                          卖
                        </button>
                      </div>
                      <span style={{ color: theme.text.secondary }}>{def?.desc}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 出牌阶段 */}
          {state.phase === 'play' ? (
            <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div
                style={{
                  padding: 8,
                  borderRadius: 8,
                  background: dark ? '#243040' : '#f5f8f2',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 6,
                }}
              >
                {preview ? (
                  <>
                    <strong style={{ fontSize: 13 }}>
                      预估：{preview.handName}（{preview.chips} × {preview.mult} = {preview.total} 分）
                    </strong>
                    <span style={{ fontSize: 11, color: theme.text.secondary }}>
                      {preview.notes.slice(0, 3).join(' · ')}
                    </span>
                  </>
                ) : (
                  <span style={{ fontSize: 12, color: theme.text.secondary }}>
                    点选 1–{maxSelect} 张手牌预览牌型与倍率
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                {state.hand.map((card) => {
                  const sel = selectedIds.includes(card.id);
                  const red = card.suit === 'H' || card.suit === 'D';
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => toggleCard(card.id)}
                      style={{
                        width: 42,
                        height: 64,
                        borderRadius: 8,
                        border: `2px solid ${sel ? theme.fill.accent : '#cfd8dc'}`,
                        background: sel ? '#fff6d6' : '#fffdf8',
                        color: red ? '#c62828' : '#1b2430',
                        transform: sel ? 'translateY(-6px)' : 'none',
                        transition: 'transform 120ms ease',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '4px 2px',
                        fontWeight: 700,
                        boxSizing: 'border-box',
                      }}
                    >
                      <span style={{ fontSize: 13 }}>{rankLabel(card.rank)}</span>
                      <span style={{ fontSize: 18 }}>{suitLabel(card.suit)}</span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                <Button variant="primary" disabled={selectedIds.length === 0} onClick={onPlay} label={`打出选中 (${selectedIds.length})`} />
                <Button
                  variant="quiet"
                  disabled={selectedIds.length === 0 || state.discardsLeft <= 0}
                  onClick={onDiscard}
                 label={`弃牌换新 (${state.discardsLeft})`} />
                <Button variant="quiet" disabled={selectedIds.length === 0} onClick={() => setSelectedIds([])} label="清空选择" />
              </div>
            </div>
          ) : null}

          {/* 商店阶段 */}
          {state.phase === 'shop' ? (
            <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <strong style={{ fontSize: 14 }}>关间商店 · 金币 {state.gold}</strong>
                <div style={{ display: 'flex', gap: 6 }}>
                  <Button
                    variant="quiet"
                    disabled={state.gold < state.rerollCost}
                    onClick={() => setState((prev) => rerollJpShop(prev))}
                   label={`刷新商店 (${state.rerollCost}金)`} />
                  <Button variant="primary" onClick={() => setState((prev) => nextJpStage(prev))} label={`进入第 ${state.stage + 1} 关`} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                {state.shopItems.map((item, idx) => {
                  const full = item.kind === 'charm' && state.charms.length >= 5;
                  const canBuy = !item.sold && !full && state.gold >= item.price;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!canBuy}
                      onClick={() => setState((prev) => buyJpShopItem(prev, idx))}
                      style={{
                        ...panelStyle,
                        textAlign: 'left',
                        opacity: canBuy ? 1 : 0.45,
                        cursor: canBuy ? 'pointer' : 'not-allowed',
                        color: theme.text.primary,
                      }}
                    >
                      <div style={{ fontSize: 11, color: theme.text.accent }}>
                        {item.sold ? '已购入' : `${item.price} 金币 · ${item.kind === 'charm' ? '奇牌' : '秘卷'}`}
                      </div>
                      <strong style={{ fontSize: 13 }}>{item.name}</strong>
                      <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 4 }}>{item.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 终局 */}
          {state.phase === 'victory' || state.phase === 'defeat' ? (
            <div
              style={{
                ...panelStyle,
                borderColor: theme.fill.accent,
                background: theme.fill.accentSubtle,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <strong>
                {state.phase === 'victory' ? '八关全破！小丑牌大获全胜！' : `止步第 ${state.stage} 关，重开凑更强奇牌组合。`}
              </strong>
              <Button variant="primary" onClick={restart} label="再来一局" />
            </div>
          ) : null}

          {/* 牌型等级速查与日志 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <strong style={{ fontSize: 12 }}>当前牌型基础分</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 11, color: theme.text.secondary }}>
              {(Object.keys(JP_HAND_NAMES) as JpHandType[]).map((ht) => (
                <span key={ht} style={{ padding: '2px 6px', borderRadius: 6, background: theme.fill.secondary }}>
                  {JP_HAND_NAMES[ht]} Lv.{state.handLevels[ht].level} ({state.handLevels[ht].chips}×{state.handLevels[ht].mult})
                </span>
              ))}
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
