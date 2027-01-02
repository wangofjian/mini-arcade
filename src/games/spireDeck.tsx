import {
  Button,
  Page,
  Text,
  useEffect,
  useState,
  useGrokTheme,
  type CSSProperties,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  SPIRE_CARDS,
  SPIRE_CLASSES,
  SPIRE_FLOOR_PLAN,
  SPIRE_NODE_LABEL,
  campRestOrUpgrade,
  createSpireRun,
  endSpireTurn,
  getEnemyIntent,
  leaveSpireShop,
  loadSpireState,
  pickSpireReward,
  playSpireCard,
  resolveSpireCard,
  saveSpireState,
  shopBuyCard,
  shopRemoveCard,
  type SpireClassId,
  type SpireState,
} from '../rules/spireDeck';

export default function SpireDeck() {
  const theme = useGrokTheme();
  const [state, setState] = useState<SpireState>(() => loadSpireState() ?? createSpireRun('ironclad'));
  const [showDeck, setShowDeck] = useState(false);

  useEffect(() => {
    saveSpireState(state);
  }, [state]);

  const dark = theme.kind === 'dark';
  const panelStyle: CSSProperties = {
    background: dark ? '#1d2430' : '#fffdf8',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 10,
    boxSizing: 'border-box',
  };

  const restart = (cls: SpireClassId) => {
    setShowDeck(false);
    setState(createSpireRun(cls));
  };

  const intent = state.enemy ? getEnemyIntent(state.enemy) : null;

  return (
    <Page
      title="杀戮尖塔"
      width="wide"
      lang="zh-Hans"
      summary="原创十层爬塔肉鸽构筑：双职业「铁卫」「灵刃」，看敌方意图出攻防牌，过关三选一、营地锻造、商店删牌并挑战塔顶首领。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。每回合 3 点能量，留意敌人下回合意图决定攻防，通关后可三选一加牌、营地回血或升级卡牌、商店购牌删牌。存档自动保存在本机。
          </Text>
        }
        hudStats={
          <span>
            {SPIRE_CLASSES[state.classId].name} · 第 {state.floor}/{state.maxFloor} 层 · 血量 {state.hp}/{state.maxHp} · 金币 {state.gold}
          </span>
        }
        hudActions={
          <div style={{ display: 'flex', gap: 6 }}>
            <Button variant="quiet" onClick={() => setShowDeck((v) => !v)} label={`牌库 (${state.deck.length})`} />
            <Button variant="quiet" onClick={() => restart(state.classId)} label="重开" />
          </div>
        }
      >
        <div
          style={{
            background: dark ? '#131820' : '#f2efe9',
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
          {/* 职业切换与路线图 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['ironclad', 'blade'] as SpireClassId[]).map((cid) => (
                  <Button
                    key={cid}
                    variant={state.classId === cid ? 'primary' : 'quiet'}
                    onClick={() => restart(cid)}
                   label={`${SPIRE_CLASSES[cid].name}·${SPIRE_CLASSES[cid].title}`} />
                ))}
              </div>
              <Button variant="quiet" onClick={() => setShowDeck((v) => !v)} label={`${showDeck ? '收起牌库' : `查看牌库 (${state.deck.length})`}`} />
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              {SPIRE_FLOOR_PLAN.map((node, i) => {
                const f = i + 1;
                const active = f === state.floor;
                const done = f < state.floor;
                return (
                  <span
                    key={f}
                    style={{
                      fontSize: 11,
                      padding: '2px 6px',
                      borderRadius: 6,
                      border: `1px solid ${active ? theme.fill.accent : theme.border.subtle}`,
                      background: active ? theme.fill.accentSubtle : done ? theme.fill.secondary : 'transparent',
                      color: active ? theme.text.primary : theme.text.secondary,
                      fontWeight: active ? 700 : 400,
                    }}
                  >
                    {f}.{SPIRE_NODE_LABEL[node].slice(0, 2)}
                  </span>
                );
              })}
            </div>
            <div style={{ fontSize: 12, color: theme.text.secondary }}>
              遗物：{state.relics.map((r) => `【${r.name}】${r.desc}`).join(' ')}
            </div>
          </div>

          {/* 牌库弹窗 */}
          {showDeck ? (
            <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>当前完整牌库（共 {state.deck.length} 张）</strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {state.deck.map((inst) => {
                  const def = resolveSpireCard(inst);
                  return (
                    <div
                      key={inst.uid}
                      style={{
                        fontSize: 11,
                        padding: '4px 8px',
                        borderRadius: 6,
                        border: `1px solid ${theme.border.default}`,
                        background: dark ? '#263040' : '#f9f6f0',
                      }}
                    >
                      [{def.cost}费] <strong>{def.name}</strong> · {def.desc}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 战斗界面 */}
          {state.phase === 'combat' && state.enemy ? (
            <>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                  gap: 8,
                }}
              >
                <div style={panelStyle}>
                  <strong style={{ fontSize: 14 }}>{SPIRE_CLASSES[state.classId].name}（你）</strong>
                  <div style={{ fontSize: 13, marginTop: 4 }}>
                    生命：{state.hp} / {state.maxHp} · 护盾：{state.block}
                  </div>
                  <div style={{ fontSize: 12, color: theme.text.accent, marginTop: 2 }}>
                    能量：{state.energy} / {state.maxEnergy}
                    {state.strength > 0 ? ` · 力量 +${state.strength}` : ''}
                    {state.vulnerable > 0 ? ` · 易伤 ${state.vulnerable}` : ''}
                    {state.weak > 0 ? ` · 虚弱 ${state.weak}` : ''}
                  </div>
                  <div style={{ fontSize: 11, color: theme.text.tertiary, marginTop: 4 }}>
                    抽牌堆 {state.drawPile.length} · 弃牌堆 {state.discardPile.length} · 消耗 {state.exhaustPile.length}
                  </div>
                </div>

                <div style={{ ...panelStyle, borderColor: theme.text.danger }}>
                  <strong style={{ fontSize: 14 }}>{state.enemy.name}</strong>
                  <div style={{ fontSize: 13, marginTop: 4 }}>
                    生命：{state.enemy.hp} / {state.enemy.maxHp} · 护盾：{state.enemy.block}
                  </div>
                  <div style={{ fontSize: 12, color: theme.text.warning, marginTop: 2, fontWeight: 600 }}>
                    下回合意图：{intent?.label}
                  </div>
                  <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 4 }}>
                    {state.enemy.strength > 0 ? `力量+${state.enemy.strength} ` : ''}
                    {state.enemy.vulnerable > 0 ? `易伤${state.enemy.vulnerable} ` : ''}
                    {state.enemy.weak > 0 ? `虚弱${state.enemy.weak} ` : ''}
                    {state.enemy.poison > 0 ? `中毒${state.enemy.poison}` : ''}
                  </div>
                </div>
              </div>

              <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 13 }}>手牌（点击打出）</strong>
                  <Button variant="primary" onClick={() => setState((prev) => endSpireTurn(prev))} label="结束回合" />
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {state.hand.map((inst) => {
                    const card = resolveSpireCard(inst);
                    const canPlay = card.cost <= state.energy;
                    return (
                      <button
                        key={inst.uid}
                        type="button"
                        disabled={!canPlay}
                        onClick={() => setState((prev) => playSpireCard(prev, inst.uid))}
                        style={{
                          width: 106,
                          minHeight: 104,
                          padding: 8,
                          borderRadius: 8,
                          border: `1.5px solid ${canPlay ? theme.fill.accent : theme.border.subtle}`,
                          background: dark ? '#252e3c' : '#ffffff',
                          color: theme.text.primary,
                          opacity: canPlay ? 1 : 0.45,
                          cursor: canPlay ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          textAlign: 'left',
                          boxSizing: 'border-box',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                          <span style={{ fontWeight: 700, color: theme.text.accent }}>{card.cost} 费</span>
                          <span style={{ color: theme.text.tertiary }}>
                            {card.type === 'attack' ? '攻击' : card.type === 'skill' ? '技能' : '能力'}
                          </span>
                        </div>
                        <strong style={{ fontSize: 13 }}>{card.name}</strong>
                        <span style={{ fontSize: 11, color: theme.text.secondary, lineHeight: 1.25 }}>
                          {card.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : null}

          {/* 过关三选一奖励 */}
          {state.phase === 'reward' ? (
            <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ fontSize: 14 }}>战利品 · 三选一加入牌库</strong>
              {state.rewardRelic ? (
                <div style={{ fontSize: 12, color: theme.text.success }}>
                  精英掉落遗物：【{state.rewardRelic.name}】{state.rewardRelic.desc}
                </div>
              ) : null}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {state.rewardChoices.map((id) => {
                  const def = SPIRE_CARDS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setState((prev) => pickSpireReward(prev, id))}
                      style={{
                        ...panelStyle,
                        width: 150,
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: theme.text.primary,
                      }}
                    >
                      <div style={{ fontSize: 11, color: theme.text.accent }}>{def.cost} 费</div>
                      <strong style={{ fontSize: 13 }}>{def.name}</strong>
                      <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 4 }}>{def.desc}</div>
                    </button>
                  );
                })}
              </div>
              <div>
                <Button variant="quiet" onClick={() => setState((prev) => pickSpireReward(prev, null))} label="跳过加牌，继续攀登" />
              </div>
            </div>
          ) : null}

          {/* 营地 */}
          {state.phase === 'camp' ? (
            <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ fontSize: 14 }}>第 {state.floor} 层营地 · 二选一</strong>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Button
                  variant="primary"
                  onClick={() => setState((prev) => campRestOrUpgrade(prev, { type: 'rest' }))}
                 label={`休整回复 30% 生命（+${Math.round(state.maxHp * 0.3)}）`} />
              </div>
              <div style={{ fontSize: 12, color: theme.text.secondary }}>或点击以下未升级卡牌进行锻造强化：</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {state.deck
                  .filter((c) => !c.upgraded)
                  .map((inst) => (
                    <button
                      key={inst.uid}
                      type="button"
                      onClick={() => setState((prev) => campRestOrUpgrade(prev, { type: 'upgrade', cardUid: inst.uid }))}
                      style={{
                        fontSize: 12,
                        padding: '5px 8px',
                        borderRadius: 6,
                        cursor: 'pointer',
                        border: `1px solid ${theme.border.default}`,
                        background: dark ? '#263040' : '#ffffff',
                        color: theme.text.primary,
                      }}
                    >
                      升级【{SPIRE_CARDS[inst.defId].name}】
                    </button>
                  ))}
              </div>
            </div>
          ) : null}

          {/* 商店 */}
          {state.phase === 'shop' ? (
            <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <strong style={{ fontSize: 14 }}>行商驿站 · 当前金币 {state.gold}</strong>
                <Button variant="primary" onClick={() => setState((prev) => leaveSpireShop(prev))} label={`离开商店，前往第 ${state.floor + 1} 层`} />
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {state.shopOffers.map((offer, idx) => {
                  const def = SPIRE_CARDS[offer.defId];
                  const affordable = !offer.sold && state.gold >= offer.price;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={!affordable}
                      onClick={() => setState((prev) => shopBuyCard(prev, idx))}
                      style={{
                        ...panelStyle,
                        width: 150,
                        textAlign: 'left',
                        opacity: affordable ? 1 : 0.45,
                        cursor: affordable ? 'pointer' : 'not-allowed',
                        color: theme.text.primary,
                      }}
                    >
                      <div style={{ fontSize: 11, color: theme.text.accent }}>
                        {offer.sold ? '已售罄' : `${offer.price} 金币 · ${def.cost}费`}
                      </div>
                      <strong style={{ fontSize: 13 }}>{def.name}</strong>
                      <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 4 }}>{def.desc}</div>
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: 12, color: theme.text.secondary, marginTop: 4 }}>
                删牌服务（40 金币，限 1 次{state.shopRemoveUsed ? ' · 已使用' : ''}）：
              </div>
              {!state.shopRemoveUsed && state.gold >= 40 ? (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {state.deck.map((inst) => (
                    <button
                      key={inst.uid}
                      type="button"
                      onClick={() => setState((prev) => shopRemoveCard(prev, inst.uid))}
                      style={{
                        fontSize: 11,
                        padding: '4px 8px',
                        borderRadius: 6,
                        cursor: 'pointer',
                        border: `1px solid ${theme.border.default}`,
                        background: 'transparent',
                        color: theme.text.primary,
                      }}
                    >
                      删除 {resolveSpireCard(inst).name}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 胜负终局 */}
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
                {state.phase === 'victory' ? '恭喜登顶十层高塔！' : `止步第 ${state.floor} 层，换套思路再攀一次。`}
              </strong>
              <Button variant="primary" onClick={() => restart(state.classId)} label="重新攀登" />
            </div>
          ) : null}

          {/* 日志 */}
          <div style={{ ...panelStyle, maxHeight: 120, overflowY: 'auto' }}>
            {state.log.slice(0, 8).map((line, i) => (
              <div key={i} style={{ fontSize: 12, color: i === 0 ? theme.text.primary : theme.text.secondary }}>
                {line}
              </div>
            ))}
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
