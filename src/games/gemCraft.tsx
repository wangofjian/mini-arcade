import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  GC_GEMS,
  GC_GEM_INFO,
  GC_MAX_RESERVED,
  GC_MAX_TOKENS,
  GC_TOKENS,
  GEM_CRAFT_SAVE_KEY,
  aiStepGemCraft,
  buyCard,
  canAffordCard,
  canReserveCard,
  canTakeThreeDifferent,
  canTakeTwoSame,
  createGemCraft,
  discardToken,
  getGemCraftHint,
  reserveCard,
  takeThreeDifferent,
  takeTwoSame,
  totalTokens,
  validateGemCraftSave,
  type GcCard,
  type GcGem,
  type GcMode,
  type GcState,
  type GcTier,
} from '../rules/gemCraft';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';

type SelectedCard =
  | { from: 'market'; tier: GcTier; card: GcCard }
  | { from: 'reserved'; card: GcCard };

export default function GemCraft() {
  const [restored] = useState<GcState | null>(() => readMatchSave(GEM_CRAFT_SAVE_KEY, validateGemCraftSave));
  const [s, setS] = useState<GcState>(() => restored ?? createGemCraft('ai', 3, (Date.now() % 100000) + 19));
  const [pickedGems, setPickedGems] = useState<GcGem[]>([]);
  const [selectedCard, setSelectedCard] = useState<SelectedCard | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [showRestored, setShowRestored] = useState<boolean>(restored !== null);

  useEffect(() => {
    writeMatchSave(GEM_CRAFT_SAVE_KEY, s);
  }, [s]);

  useEffect(() => {
    if (s.winner !== null) return;
    const p = s.players[s.turn];
    if (!p?.ai) return;
    const t = window.setTimeout(() => setS((prev) => aiStepGemCraft(prev)), 480);
    return () => window.clearTimeout(t);
  }, [s]);

  const restart = (mode: GcMode = s.mode, count: number = s.players.length) => {
    setPickedGems([]);
    setSelectedCard(null);
    setHint(null);
    setShowRestored(false);
    setS(createGemCraft(mode, count, (Date.now() % 1000000) + 23));
  };

  const me = s.players[s.turn];
  const isHumanTurn = s.winner === null && !me.ai;
  const availColorCount = GC_GEMS.filter((g) => s.bank[g] > 0).length;
  const needDiffCount = Math.min(3, availColorCount);

  const onTapBankGem = (gem: GcGem) => {
    if (!isHumanTurn || s.phase !== 'action' || s.bank[gem] <= 0) return;
    setSelectedCard(null);
    setHint(null);
    setPickedGems((prev) => {
      if (prev.length === 1 && prev[0] === gem && canTakeTwoSame(s, gem)) return [gem, gem];
      if (prev.length === 2 && prev[0] === gem && prev[1] === gem) return [];
      if (prev.length === 2 && prev[0] === prev[1]) return [gem];
      if (prev.includes(gem)) return prev.filter((g) => g !== gem);
      if (prev.length < needDiffCount) return [...prev, gem];
      return prev;
    });
  };

  const isTwoSameReady = pickedGems.length === 2 && pickedGems[0] === pickedGems[1] && canTakeTwoSame(s, pickedGems[0]);
  const isThreeDiffReady =
    pickedGems.length === needDiffCount &&
    new Set(pickedGems).size === pickedGems.length &&
    canTakeThreeDifferent(s, pickedGems);

  const confirmTakeGems = () => {
    if (isTwoSameReady) {
      setS((prev) => takeTwoSame(prev, pickedGems[0]));
      setPickedGems([]);
      setHint(null);
    } else if (isThreeDiffReady) {
      setS((prev) => takeThreeDifferent(prev, pickedGems));
      setPickedGems([]);
      setHint(null);
    }
  };

  const controls = (
    <>
      <Select
        label="模式"
        value={s.mode}
        onChange={(v: string) => restart(v as GcMode, s.players.length)}
        options={[
          { value: 'ai', label: '人对电脑' },
          { value: 'pass', label: '同机轮流' },
        ]}
      />
      <Select
        label="人数"
        value={String(s.players.length)}
        onChange={(v: string) => restart(s.mode, Number(v))}
        options={[2, 3, 4].map((n) => ({ value: String(n), label: `${n} 人` }))}
      />
      <Button label="提示" onClick={() => setHint(getGemCraftHint(s))} />
      <Button label="新局" onClick={() => restart()} />
    </>
  );

  return (
    <Page
      title="宝石工坊"
      width="wide"
      lang="zh-Hans"
      summary="收集五色宝石筹码，购置三阶发展卡攒永久减免、迎贵族来访，率先达 15 分获胜。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        enterLabel="全屏游玩"
        intro={<Text>支持 2–4 人人机或同机轮流。自动保存至本机浏览器，刷新可续玩。</Text>}
        pageActions={controls}
        hudActions={controls}
        hudStats={
          <span>
            第 {s.round} 轮 · {s.winner !== null ? '已结束' : `轮到 ${me.name}`}{s.finalRound && s.winner === null ? '（终局轮）' : ''}
          </span>
        }
      >
        <div style={{ maxWidth: 460, width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 4px' }}>
          {showRestored ? (
            <div style={{ fontSize: 12, color: '#2563eb', marginBottom: 6 }}>
              已从本机恢复上次对局进度。
            </div>
          ) : null}

          {s.winner !== null ? (
            <div style={{ padding: 10, borderRadius: 10, background: '#f0fdf4', border: '1px solid #86efac', marginBottom: 10 }}>
              <strong style={{ color: '#15803d', fontSize: 15 }}>🏆 {s.winReason}</strong>
              <div style={{ marginTop: 8 }}>
                <Button label="再来一局" onClick={() => restart()} />
              </div>
            </div>
          ) : null}

          {/* 筹码库 */}
          <div style={{ padding: 8, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12, marginBottom: 6 }}>
              <strong>宝石库（点 3 异色，或双击 ≥4 的同色拿 2 枚）</strong>
              <span style={{ color: '#64748b' }}>金×{s.bank.gold}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: 6 }}>
              {GC_GEMS.map((g) => {
                const info = GC_GEM_INFO[g];
                const selCount = pickedGems.filter((x) => x === g).length;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onTapBankGem(g)}
                    disabled={!isHumanTurn || s.phase !== 'action' || s.bank[g] <= 0}
                    style={{
                      padding: '8px 4px',
                      borderRadius: 8,
                      border: selCount > 0 ? `2px solid ${info.color}` : '1px solid #cbd5e1',
                      background: selCount > 0 ? info.bg : '#ffffff',
                      color: info.text,
                      fontWeight: 700,
                      fontSize: 13,
                      cursor: isHumanTurn && s.phase === 'action' && s.bank[g] > 0 ? 'pointer' : 'default',
                      opacity: s.bank[g] <= 0 ? 0.45 : 1,
                    }}
                  >
                    <div>{info.short}</div>
                    <div style={{ fontSize: 11, fontWeight: 500 }}>
                      余 {s.bank[g]}{selCount > 0 ? ` (+${selCount})` : ''}
                    </div>
                  </button>
                );
              })}
            </div>
            {pickedGems.length > 0 && isHumanTurn && s.phase === 'action' ? (
              <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <Button
                  label={
                    isTwoSameReady
                      ? `拿取 2 枚${GC_GEM_INFO[pickedGems[0]].short}`
                      : isThreeDiffReady
                        ? `拿取 ${pickedGems.map((g) => GC_GEM_INFO[g].short).join('+')}`
                        : `已选 ${pickedGems.length}/${needDiffCount} 色`
                  }
                  onClick={confirmTakeGems}
                  disabled={!isTwoSameReady && !isThreeDiffReady}
                />
                <Button label="清空所选" onClick={() => setPickedGems([])} />
              </div>
            ) : null}
          </div>

          {/* 弃回超限筹码提示 */}
          {isHumanTurn && s.phase === 'discard' ? (
            <div style={{ marginTop: 8, padding: 10, borderRadius: 10, background: '#fff7ed', border: '1px solid #fb923c' }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#9a3412', marginBottom: 6 }}>
                {me.name} 持有 {totalTokens(me.tokens)} 枚筹码（上限 {GC_MAX_TOKENS}），请点击弃回：
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {GC_TOKENS.filter((t) => me.tokens[t] > 0).map((t) => (
                  <Button
                    key={t}
                    label={`弃 1 ${GC_GEM_INFO[t].short}（剩${me.tokens[t]}）`}
                    onClick={() => setS((prev) => discardToken(prev, t))}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {/* 贵族行 */}
          <div style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: '#475569' }}>贵族(+3分):</span>
            {s.nobles.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '3px 7px',
                  borderRadius: 6,
                  background: '#fefce8',
                  border: '1px solid #eab308',
                  fontSize: 11,
                  color: '#713f12',
                }}
              >
                {n.name}（
                {GC_GEMS.filter((g) => n.req[g] > 0)
                  .map((g) => `${n.req[g]}${GC_GEM_INFO[g].short}`)
                  .join(' ')}
                ）
              </div>
            ))}
          </div>

          {/* 选中卡牌操作栏 */}
          {selectedCard && isHumanTurn && s.phase === 'action' ? (
            <div style={{ marginTop: 8, padding: 9, borderRadius: 10, background: '#eff6ff', border: '1px solid #60a5fa' }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#1e3a8a', marginBottom: 6 }}>
                已选：{selectedCard.card.tier}阶{GC_GEM_INFO[selectedCard.card.bonus].name}卡
                {selectedCard.card.points > 0 ? `（+${selectedCard.card.points}分）` : '（0分）'}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <Button
                  label={canAffordCard(me, selectedCard.card) ? '购买此卡' : '筹码不足'}
                  disabled={!canAffordCard(me, selectedCard.card)}
                  onClick={() => {
                    if (selectedCard.from === 'market') {
                      setS((prev) => buyCard(prev, { from: 'market', tier: selectedCard.tier, cardId: selectedCard.card.id }));
                    } else {
                      setS((prev) => buyCard(prev, { from: 'reserved', cardId: selectedCard.card.id }));
                    }
                    setSelectedCard(null);
                    setHint(null);
                  }}
                />
                {selectedCard.from === 'market' ? (
                  <Button
                    label={
                      canReserveCard(s, selectedCard.tier, selectedCard.card.id)
                        ? `保留${s.bank.gold > 0 ? '（+1金）' : ''}`
                        : `保留已满(${GC_MAX_RESERVED})`
                    }
                    disabled={!canReserveCard(s, selectedCard.tier, selectedCard.card.id)}
                    onClick={() => {
                      setS((prev) => reserveCard(prev, selectedCard.tier, selectedCard.card.id));
                      setSelectedCard(null);
                      setHint(null);
                    }}
                  />
                ) : null}
                <Button label="取消" onClick={() => setSelectedCard(null)} />
              </div>
            </div>
          ) : null}

          {hint ? (
            <div style={{ marginTop: 8, padding: '6px 8px', borderRadius: 6, background: '#fefce8', border: '1px solid #fde047', fontSize: 12, color: '#713f12' }}>
              💡 提示：{hint}
            </div>
          ) : null}

          {!isHumanTurn && s.winner === null ? (
            <div style={{ marginTop: 8, fontSize: 13, color: '#475569' }}>⏳ {me.name} 正在思考行动…</div>
          ) : null}

          {/* 三阶发展卡区 */}
          {([3, 2, 1] as GcTier[]).map((tier) => (
            <div key={tier} style={{ marginTop: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginBottom: 4 }}>
                {tier} 阶工坊卡（牌库余 {s.decks[tier].length}）
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 5 }}>
                {s.market[tier].map((card) => {
                  const info = GC_GEM_INFO[card.bonus];
                  const affordable = isHumanTurn && s.phase === 'action' && canAffordCard(me, card);
                  const isSel = selectedCard?.from === 'market' && selectedCard.card.id === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        if (!isHumanTurn || s.phase !== 'action') return;
                        setPickedGems([]);
                        setSelectedCard({ from: 'market', tier, card });
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '6px 5px',
                        borderRadius: 8,
                        border: isSel ? '2px solid #2563eb' : affordable ? '2px solid #16a34a' : '1px solid #cbd5e1',
                        background: '#ffffff',
                        cursor: isHumanTurn && s.phase === 'action' ? 'pointer' : 'default',
                        minHeight: 74,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 800, fontSize: 14, color: '#0f172a' }}>
                          {card.points > 0 ? card.points : '·'}
                        </span>
                        <span
                          style={{
                            padding: '1px 5px',
                            borderRadius: 4,
                            background: info.bg,
                            color: info.text,
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        >
                          {info.short}
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 4 }}>
                        {GC_GEMS.filter((g) => card.cost[g] > 0).map((g) => (
                          <span
                            key={g}
                            style={{
                              fontSize: 10,
                              padding: '1px 3px',
                              borderRadius: 4,
                              background: GC_GEM_INFO[g].bg,
                              color: GC_GEM_INFO[g].text,
                              fontWeight: 700,
                            }}
                          >
                            {GC_GEM_INFO[g].short}{card.cost[g]}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* 当前玩家保留卡 */}
          {me.reserved.length > 0 ? (
            <div style={{ marginTop: 10, padding: 8, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>{me.name} 的保留卡（点击购买）</div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {me.reserved.map((card) => {
                  const affordable = isHumanTurn && s.phase === 'action' && canAffordCard(me, card);
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => isHumanTurn && s.phase === 'action' && setSelectedCard({ from: 'reserved', card })}
                      style={{
                        padding: '5px 8px',
                        borderRadius: 7,
                        border: affordable ? '2px solid #16a34a' : '1px solid #cbd5e1',
                        background: '#ffffff',
                        fontSize: 11,
                        cursor: isHumanTurn ? 'pointer' : 'default',
                      }}
                    >
                      {card.tier}阶{GC_GEM_INFO[card.bonus].short}({card.points}分)：
                      {GC_GEMS.filter((g) => card.cost[g] > 0)
                        .map((g) => `${GC_GEM_INFO[g].short}${card.cost[g]}`)
                        .join(' ')}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* 玩家面板 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
            {s.players.map((pl) => {
              const active = s.turn === pl.id && s.winner === null;
              return (
                <div
                  key={pl.id}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 8,
                    border: active ? '2px solid #2563eb' : '1px solid #e2e8f0',
                    background: '#ffffff',
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                    <span>{pl.name} {active ? '◀' : ''}</span>
                    <span>⭐ {pl.points} 分 · 卡 {pl.boughtCount} · 留 {pl.reserved.length}</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4, fontSize: 11 }}>
                    {GC_GEMS.map((g) => (
                      <span
                        key={g}
                        style={{
                          padding: '1px 5px',
                          borderRadius: 4,
                          background: GC_GEM_INFO[g].bg,
                          color: GC_GEM_INFO[g].text,
                        }}
                      >
                        {GC_GEM_INFO[g].short}: 筹{pl.tokens[g]}/减{pl.bonuses[g]}
                      </span>
                    ))}
                    <span style={{ padding: '1px 5px', borderRadius: 4, background: GC_GEM_INFO.gold.bg, color: GC_GEM_INFO.gold.text }}>
                      金:{pl.tokens.gold}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 10, padding: 8, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12, color: '#334155' }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>动态记录</div>
            {s.log.slice(-4).reverse().map((line, idx) => (
              <div key={idx} style={{ lineHeight: 1.45 }}>• {line}</div>
            ))}
          </div>

          <details style={{ marginTop: 10, fontSize: 12, color: '#475569' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>规则说明</summary>
            <div style={{ marginTop: 6, lineHeight: 1.6 }}>
              1. 每回合 4 选 1：拿 3 枚不同色筹码；拿 2 枚同色筹码（需该色库存 ≥4）；购买桌面或保留的发展卡；保留 1 张桌面卡（上限 3 张，库里有金则附赠 1 枚黄金）。<br />
              2. 筹码上限 10 枚，超限时需弃回至 10 枚。黄金可抵任意颜色。<br />
              3. 已购发展卡提供永久同色减免；达到贵族所需永久减免数时，回合末自动迎 1 位贵族（+3 分）。<br />
              4. 任意玩家达到 15 分触发终局轮，本轮全员打完后分高者胜（同分卡少者胜）。
            </div>
          </details>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
