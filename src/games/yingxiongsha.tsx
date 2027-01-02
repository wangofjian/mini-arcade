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
  YXS_CARD_META,
  YXS_EQUIP_SLOTS,
  YXS_EQUIP_SLOT_LABEL,
  YXS_ERA_LABEL,
  YXS_HEROES,
  YXS_ROLE_LABEL,
  canPlayYxsCard,
  canYxsUseAsSlash,
  createYxsMatch,
  discardYxsCard,
  endYxsPlayPhase,
  hasAnyYxsFieldCard,
  isYxsRed,
  loadYxsState,
  playYxsCard,
  resolveYxsCardPick,
  resolveYxsWuguPick,
  respondYxsPrompt,
  saveYxsState,
  stepAiYxsTurn,
  useYxsActiveSkill,
  yxsAttackRange,
  yxsCardLabel,
  yxsHandLimit,
  yxsMaxSlashes,
  yxsRankText,
  yxsSeatDistance,
  yxsSuitText,
  type YxsCard,
  type YxsCardZonePick,
  type YxsEquipSlot,
  type YxsPlayer,
  type YxsEra,
  type YxsMode,
  type YxsState,
} from '../rules/yingxiongsha';

const ERA_COLOR: Record<YxsEra, string> = {
  qinhan: '#b45309',
  tangsong: '#2563eb',
  heroine: '#db2777',
  chivalry: '#059669',
};

type YxsRoleGuess = 'loyalist' | 'rebel' | 'renegade';
const YXS_GUESS_ORDER: (YxsRoleGuess | undefined)[] = [undefined, 'loyalist', 'rebel', 'renegade'];
const YXS_GUESS_META: Record<YxsRoleGuess, { label: string; color: string; bg: string }> = {
  loyalist: { label: '疑·忠臣', color: '#2563eb', bg: 'rgba(37, 99, 235, 0.12)' },
  rebel: { label: '疑·反贼', color: '#dc2626', bg: 'rgba(220, 38, 38, 0.12)' },
  renegade: { label: '疑·内奸', color: '#9333ea', bg: 'rgba(147, 51, 234, 0.12)' },
};

const YXS_CATEGORY_LABEL: Record<string, string> = { basic: '基本牌', trick: '锦囊牌', delay: '延时锦囊', equip: '装备牌' };
const YXS_SLOT_ICON: Record<YxsEquipSlot, string> = { weapon: '⚔', armor: '🛡', atkHorse: '🐎', defHorse: '🐎' };

type YxsNameMode = 'general' | 'english';
const YXS_NAME_MODE_KEY = 'yingxiongsha-name-mode';

function loadYxsNameMode(): YxsNameMode {
  try {
    if (typeof localStorage === 'undefined') return 'general';
    return localStorage.getItem(YXS_NAME_MODE_KEY) === 'english' ? 'english' : 'general';
  } catch {
    return 'general';
  }
}

/** 按称呼模式格式化一段战报/提示文案（不改动存档里的原文）。 */
function formatYxsNames(text: string | null | undefined, players: YxsPlayer[], mode: YxsNameMode): string {
  if (!text) return '';
  let out = text;
  for (const p of players) {
    if (p.isHuman || !p.name || p.name === p.hero.name) continue;
    const n = p.name;
    const g = p.hero.name;
    if (mode === 'general') {
      out = out.split(`${n}（${g}`).join(g);
      out = out.split(`${n}·${g}`).join(g);
      out = out.split(`${n}(${g}`).join(g);
      out = out.split(n).join(g);
    } else {
      // 先把已带武将名的写法统一成「英文名(武将名)」，再用占位符保护，避免重复追加
      const tag = `${n}(${g})`;
      const ph = `\u0000${p.id}\u0000`;
      out = out.split(`${n}（${g}）`).join(ph);
      out = out.split(`${n}(${g})`).join(ph);
      out = out.split(`${n}·${g}`).join(ph);
      out = out.split(n).join(ph);
      out = out.split(ph).join(tag);
    }
  }
  return out;
}

function YxsZonePickPanel({
  target,
  equipOnly,
  cardBg,
  onPick,
}: {
  target: YxsPlayer;
  equipOnly?: boolean;
  cardBg: string;
  onPick: (pick: YxsCardZonePick) => void;
}) {
  const theme = useGrokTheme();
  const baseBtn: CSSProperties = {
    minWidth: 64,
    minHeight: 58,
    padding: '6px 8px',
    borderRadius: 8,
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    fontSize: 12,
    fontWeight: 600,
  };
  const zoneTitle: CSSProperties = { fontSize: 12, fontWeight: 700, color: theme.text.secondary, marginBottom: 4 };
  const row: CSSProperties = { display: 'flex', gap: 6, flexWrap: 'wrap' };
  const equips = YXS_EQUIP_SLOTS.filter((slot) => target.equip[slot]);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {!equipOnly ? (
        <div>
          <div style={zoneTitle}>手牌区（背面暗牌，共 {target.hand.length} 张）</div>
          <div style={row}>
            {target.hand.length === 0 ? <span style={{ fontSize: 12, color: theme.text.tertiary }}>无手牌</span> : null}
            {target.hand.map((_, i) => (
              <button
                key={`hand-${i}`}
                type="button"
                aria-label={`选择第 ${i + 1} 张手牌（背面）`}
                onClick={() => onPick({ zone: 'hand', index: i })}
                style={{
                  ...baseBtn,
                  border: '1px solid #c7a15a',
                  background: 'repeating-linear-gradient(45deg, #7c2d12 0 6px, #9a3412 6px 12px)',
                  color: '#fde68a',
                }}
              >
                <span style={{ fontSize: 20, lineHeight: 1 }}>🂠</span>
                <span>手牌 {i + 1}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div>
        <div style={zoneTitle}>装备区（明牌）</div>
        <div style={row}>
          {equips.length === 0 ? <span style={{ fontSize: 12, color: theme.text.tertiary }}>无装备</span> : null}
          {equips.map((slot) => {
            const c = target.equip[slot]!;
            return (
              <button
                key={slot}
                type="button"
                onClick={() => onPick({ zone: 'equip', slot })}
                style={{ ...baseBtn, border: `1px solid ${theme.text.warning}`, background: cardBg, color: isYxsRed(c.suit) ? '#dc2626' : theme.text.primary }}
              >
                <span>{YXS_SLOT_ICON[slot]} {yxsSuitText(c.suit)}{yxsRankText(c.rank)}</span>
                <span>{YXS_CARD_META[c.kind].name}</span>
                <span style={{ fontSize: 10, color: theme.text.tertiary }}>{YXS_EQUIP_SLOT_LABEL[slot]}</span>
              </button>
            );
          })}
        </div>
      </div>
      {!equipOnly ? (
        <div>
          <div style={zoneTitle}>判定区（明牌）</div>
          <div style={row}>
            {target.judges.length === 0 ? <span style={{ fontSize: 12, color: theme.text.tertiary }}>无判定牌</span> : null}
            {target.judges.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => onPick({ zone: 'judge', cardId: j.id })}
                style={{ ...baseBtn, border: `1px solid ${theme.text.warning}`, background: cardBg, color: isYxsRed(j.suit) ? '#dc2626' : theme.text.primary }}
              >
                <span>{j.kind === 'thunder' ? '⚡' : '⛓'} {yxsSuitText(j.suit)}{yxsRankText(j.rank)}</span>
                <span>{YXS_CARD_META[j.kind].name}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default function YingxiongshaGame() {
  const theme = useGrokTheme();
  const [state, setState] = useState<YxsState>(() => loadYxsState() ?? createYxsMatch('team3v3', 'yingzheng'));
  const [nameMode, setNameMode] = useState<YxsNameMode>(() => loadYxsNameMode());
  useEffect(() => {
    try {
      localStorage.setItem(YXS_NAME_MODE_KEY, nameMode);
    } catch {
      // ignore
    }
  }, [nameMode]);
  const fmt = (text: string | null | undefined) => formatYxsNames(text, state.players, nameMode);
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [skillMode, setSkillMode] = useState<'none' | 'liubang' | 'hanxin' | 'wuzetian' | 'bianque'>('none');
  const [showHeroes, setShowHeroes] = useState(false);
  const [roleMarks, setRoleMarks] = useState<Record<number, YxsRoleGuess>>({});

  const cycleRoleMark = (playerId: number) => {
    setRoleMarks((prev) => {
      const cur = prev[playerId];
      const next = YXS_GUESS_ORDER[(YXS_GUESS_ORDER.indexOf(cur) + 1) % YXS_GUESS_ORDER.length];
      const copy = { ...prev };
      if (next) copy[playerId] = next;
      else delete copy[playerId];
      return copy;
    });
  };

  useEffect(() => {
    saveYxsState(state);
  }, [state]);

  useEffect(() => {
    if (state.phase !== 'play') return;
    const cur = state.players[state.turn];
    if (!cur || cur.isHuman) return;
    const timer = window.setTimeout(() => {
      setState((prev) => stepAiYxsTurn(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const isMyPlay = state.phase === 'play' && state.turn === 0 && human.alive;
  const isMyDiscard = state.phase === 'discard' && state.turn === 0;
  const selectedCard: YxsCard | null = human.hand.find((c) => c.id === selectedCardId) ?? null;

  const needsTarget = (card: YxsCard | null): boolean => {
    if (!card) return false;
    if (card.kind === 'slash' || card.kind === 'fudi' || card.kind === 'tannang' || card.kind === 'duel' || card.kind === 'prison') {
      return true;
    }
    if (card.kind === 'dodge' && human.hero.id === 'huamulan') return true;
    return false;
  };

  const startNew = (mode: YxsMode, heroId?: string) => {
    setSelectedCardId(null);
    setSkillMode('none');
    setShowHeroes(false);
    setRoleMarks({});
    setState(createYxsMatch(mode, heroId ?? human.hero.id));
  };

  const onCardClick = (card: YxsCard) => {
    if (isMyDiscard) {
      setState((prev) => discardYxsCard(prev, card.id));
      return;
    }
    if (!isMyPlay) return;

    if (skillMode === 'liubang') {
      setState((prev) => useYxsActiveSkill(prev, 0, { cardId: card.id }));
      setSkillMode('none');
      return;
    }
    if (skillMode === 'hanxin') {
      if (!isYxsRed(card.suit)) setSelectedCardId(card.id);
      return;
    }
    if (skillMode === 'wuzetian') {
      setSelectedCardId(card.id);
      return;
    }
    if (skillMode === 'bianque') {
      if (isYxsRed(card.suit) && human.hp < human.maxHp) {
        setState((prev) => useYxsActiveSkill(prev, 0, { cardId: card.id, targetId: 0 }));
        setSkillMode('none');
      }
      return;
    }

    if (!needsTarget(card)) {
      if (canPlayYxsCard(state, 0, card)) {
        setState((prev) => playYxsCard(prev, 0, card.id));
        setSelectedCardId(null);
      }
      return;
    }
    setSelectedCardId((cur) => (cur === card.id ? null : card.id));
  };

  const onTargetClick = (targetId: number) => {
    if (!isMyPlay) return;
    if (skillMode === 'hanxin' && selectedCard && !isYxsRed(selectedCard.suit)) {
      setState((prev) => useYxsActiveSkill(prev, 0, { cardId: selectedCard.id, targetId }));
      setSkillMode('none');
      setSelectedCardId(null);
      return;
    }
    if (skillMode === 'wuzetian') {
      setState((prev) => useYxsActiveSkill(prev, 0, { cardId: selectedCard?.id, targetId }));
      setSkillMode('none');
      setSelectedCardId(null);
      return;
    }
    if (skillMode === 'bianque') {
      const red = human.hand.find((c) => isYxsRed(c.suit));
      if (red) {
        setState((prev) => useYxsActiveSkill(prev, 0, { cardId: red.id, targetId }));
        setSkillMode('none');
      }
      return;
    }
    if (selectedCard && canPlayYxsCard(state, 0, selectedCard, targetId)) {
      setState((prev) => playYxsCard(prev, 0, selectedCard.id, targetId));
      setSelectedCardId(null);
    }
  };

  const dark = theme.kind === 'dark';
  const boardBg = dark ? '#161722' : '#f3f0ea';
  const cardBg = dark ? '#1f2233' : '#fffdf9';
  const panelStyle: CSSProperties = {
    background: dark ? '#1f2330' : '#fffdf9',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 10,
    boxSizing: 'border-box',
  };

  const pending = state.pending;
  const hasNullify = human.hand.some((c) => c.kind === 'nullify');
  const hasDodge = human.hand.some((c) => c.kind === 'dodge');
  const hasSlash = human.hand.some((c) => canYxsUseAsSlash(human, c));

  return (
    <Page
      title="英雄杀"
      width="wide"
      lang="zh-Hans"
      summary="跨朝代 12 位历代名将 · 3v3 阵营对抗与 5 人身份局 · 画地为牢/天雷判定区与虎符/龙鳞刀/玉如意。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。支持 3v3 阵营对抗与五人身份局，12 位跨朝代名将与花色判定区（画地为牢/天雷/玉如意）。对局进度保存在本机。
          </Text>
        }
        hudStats={
          <span>
            {state.mode === 'team3v3' ? '3v3 阵营战' : '五人身份局'} · 第 {state.round} 轮 · 体力 {human.hp}/{human.maxHp} · 牌堆 {state.deck.length}
          </span>
        }
        hudActions={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Button variant="quiet" onClick={() => startNew('team3v3')} label="3v3" />
            <Button variant="quiet" onClick={() => startNew('five')} label="五人局" />
          </div>
        }
      >
        <div
          style={{
            background: boardBg,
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
          {/* 模式与选将栏 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: ERA_COLOR[human.hero.era],
                    color: '#fff',
                  }}
                >
                  {YXS_ERA_LABEL[human.hero.era]}
                </span>
                <strong style={{ fontSize: 14 }}>
                  {human.hero.name} · {human.hero.skillName}
                </strong>
                <span style={{ fontSize: 12, color: theme.text.secondary }}>
                  （{YXS_ROLE_LABEL[human.role]}）
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Button
                  variant={state.mode === 'team3v3' ? 'primary' : 'quiet'}
                  onClick={() => startNew('team3v3')}
                  label="3v3 阵营战"
                />
                <Button
                  variant={state.mode === 'five' ? 'primary' : 'quiet'}
                  onClick={() => startNew('five')}
                  label="五人身份局"
                />
                <Button
                  variant="quiet"
                  onClick={() => setShowHeroes((v) => !v)}
                  label={showHeroes ? '收起选将' : '换英雄重开 (12)'}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11.5, flexWrap: 'wrap' }}>
              <span style={{ color: theme.text.secondary, fontWeight: 600 }}>称呼：</span>
              {([['general', '仅武将名'], ['english', '英文名']] as Array<[YxsNameMode, string]>).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setNameMode(m)}
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: 'pointer',
                    border: `1px solid ${nameMode === m ? theme.text.warning : theme.border.default}`,
                    background: nameMode === m ? theme.text.warning : 'transparent',
                    color: nameMode === m ? '#fff' : theme.text.primary,
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {showHeroes ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 6 }}>
                {YXS_HEROES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => startNew(state.mode, h.id)}
                    style={{
                      textAlign: 'left',
                      fontSize: 12,
                      padding: '6px 8px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      border: `1px solid ${human.hero.id === h.id ? theme.fill.accent : theme.border.default}`,
                      background: human.hero.id === h.id ? theme.fill.accentSubtle : 'transparent',
                      color: theme.text.primary,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span
                        style={{
                          fontSize: 10,
                          padding: '0 4px',
                          borderRadius: 3,
                          background: ERA_COLOR[h.era],
                          color: '#fff',
                        }}
                      >
                        {YXS_ERA_LABEL[h.era]}
                      </span>
                      <strong>{h.name}</strong>
                      <span style={{ fontSize: 11, color: theme.text.tertiary }}>{h.maxHp}血</span>
                    </div>
                    <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 2 }}>{h.skillName}</div>
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {/* 胜负横幅 */}
          {state.phase === 'over' ? (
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
              <strong>{fmt(state.winnerText)}</strong>
              <Button variant="primary" onClick={() => startNew(state.mode)} label="再来一局" />
            </div>
          ) : null}

          {/* 最新判定结果播报 */}
          {state.lastJudge ? (
            <div
              style={{
                ...panelStyle,
                padding: '7px 10px',
                borderColor: state.lastJudge.success ? theme.text.warning : theme.border.default,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 6,
                fontSize: 12,
              }}
            >
              <span>
                <strong>【{state.lastJudge.reason}】</strong>
                {fmt(state.lastJudge.playerName)}：{fmt(state.lastJudge.detail)}
              </span>
              <span
                style={{
                  fontWeight: 700,
                  color: isYxsRed(state.lastJudge.card.suit) ? '#dc2626' : theme.text.primary,
                }}
              >
                {yxsCardLabel(state.lastJudge.card)}
              </span>
            </div>
          ) : null}

          {/* 响应弹窗区 */}
          {state.phase === 'respond' && pending ? (
            <div
              style={{
                ...panelStyle,
                borderColor: theme.text.warning,
                background: theme.fill.warningSubtle,
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {pending.type === 'pickTargetCard' ? (() => {
                const target = state.players[pending.targetId];
                const titles: Record<string, string> = {
                  fudi: '【釜底抽薪】请亲手点选要弃置',
                  tannang: '【探囊取物】请亲手点选要顺走',
                  sanbanfu: '【三板斧】请亲手点选要弃置',
                  dragonBlade: '【龙鳞刀】请亲手点选要斩落',
                };
                return (
                  <>
                    <div style={{ fontSize: 13 }}>
                      <strong>{titles[pending.action]}</strong>{' '}
                      <strong>{fmt(`${target.name}（${target.hero.name}）`)}</strong> 的哪{pending.action === 'dragonBlade' ? '一件装备' : '张牌'}
                      {pending.action === 'dragonBlade' ? '' : '（手牌为背面，点第几张即选第几张）'}：
                    </div>
                    <YxsZonePickPanel
                      target={target}
                      equipOnly={pending.action === 'dragonBlade'}
                      cardBg={cardBg}
                      onPick={(pick) => setState((prev) => resolveYxsCardPick(prev, pick))}
                    />
                  </>
                );
              })() : null}

              {pending.type === 'wugu' ? (
                <>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    五谷丰登 · 请从明牌中挑选 1 张
                    <span style={{ fontSize: 12, fontWeight: 400, color: theme.text.secondary }}>
                      （{fmt(state.players[pending.sourceId].name)} 打出，剩余 {pending.pool.length} 张）
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {pending.pool.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setState((prev) => resolveYxsWuguPick(prev, c.id))}
                        style={{
                          minWidth: 72,
                          minHeight: 70,
                          padding: '6px 8px',
                          borderRadius: 8,
                          cursor: 'pointer',
                          border: `2px solid ${theme.text.warning}`,
                          background: cardBg,
                          color: isYxsRed(c.suit) ? '#dc2626' : theme.text.primary,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 2,
                          fontWeight: 700,
                        }}
                      >
                        <span style={{ fontSize: 15 }}>{yxsSuitText(c.suit)}{yxsRankText(c.rank)}</span>
                        <span style={{ fontSize: 13 }}>{YXS_CARD_META[c.kind].name}</span>
                        <span style={{ fontSize: 10, color: theme.text.tertiary, fontWeight: 400 }}>{YXS_CATEGORY_LABEL[YXS_CARD_META[c.kind].category]}</span>
                      </button>
                    ))}
                  </div>
                  {pending.remainingOrder.length > 0 ? (
                    <div style={{ fontSize: 11, color: theme.text.secondary }}>
                      你选完后，{pending.remainingOrder.map((id) => fmt(state.players[id].name)).join('、')} 将依次挑选。
                    </div>
                  ) : null}
                </>
              ) : null}

              {pending.type === 'sanbanfu' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>【三板斧】</strong>你的【杀】命中 {fmt(state.players[pending.targetId].name)}，请选择效果：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'extraDmg'))} label="本次伤害 +1" />
                    {hasAnyYxsFieldCard(state.players[pending.targetId]) ? (
                      <Button variant="quiet" onClick={() => setState((p) => respondYxsPrompt(p, 'dropCard'))} label="弃目标 1 张牌" />
                    ) : null}
                  </div>
                </div>
              ) : null}

              {pending.type === 'dodge' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{fmt(state.players[pending.sourceId].name)}</strong> 对你打出【杀】（伤害 {pending.damage}，需出 {pending.needed - pending.dodgedSoFar} 张【闪】）
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {!pending.ignoreArmor && human.equip.armor?.kind === 'jadeRuyi' && !pending.usedJadeRuyi ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'jadeRuyi'))} label="玉如意判定" />
                    ) : null}
                    {hasDodge ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'play'))} label="打出【闪】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondYxsPrompt(p, 'skip'))} label="硬吃伤害" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'aoeSlash' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{fmt(state.players[pending.sourceId].name)}</strong> 发动【烽火狼烟】，请打出【杀】抵挡：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {hasSlash ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'play'))} label="打出【杀】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondYxsPrompt(p, 'skip'))} label="承受 1 伤" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'aoeDodge' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{fmt(state.players[pending.sourceId].name)}</strong> 发动【万箭齐发】，请打出【闪】抵挡：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {human.equip.armor?.kind === 'jadeRuyi' && !pending.usedJadeRuyi ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'jadeRuyi'))} label="玉如意判定" />
                    ) : null}
                    {hasDodge ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'play'))} label="打出【闪】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondYxsPrompt(p, 'skip'))} label="承受 1 伤" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'duel' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>【决斗】</strong>轮到你打出【杀】，否则受 1 点伤害：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify && pending.responderId === pending.targetId ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {hasSlash ? (
                      <Button variant="primary" onClick={() => setState((p) => respondYxsPrompt(p, 'play'))} label="打出【杀】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondYxsPrompt(p, 'skip'))} label="认输受 1 伤" />
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 其他角色区 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            {state.players.slice(1).map((p) => {
              const dist = yxsSeatDistance(state, 0, p.id, human.hero.id === 'jingke');
              const isCur = state.turn === p.id && state.phase !== 'over';
              const selectable =
                isMyPlay &&
                p.alive &&
                ((selectedCard && skillMode === 'none' && canPlayYxsCard(state, 0, selectedCard, p.id)) ||
                  (skillMode === 'hanxin' && selectedCard !== null && !isYxsRed(selectedCard.suit) && hasAnyYxsFieldCard(p)) ||
                  (skillMode === 'wuzetian' && p.hand.length > 0) ||
                  (skillMode === 'bianque' && p.hp < p.maxHp));

              const equips = [
                p.equip.weapon ? YXS_CARD_META[p.equip.weapon.kind].name : null,
                p.equip.armor ? YXS_CARD_META[p.equip.armor.kind].name : null,
                p.equip.atkHorse ? '奔雷驹(-1)' : null,
                p.equip.defHorse ? '照夜白(+1)' : null,
              ].filter(Boolean);

              const teamBadgeBg =
                p.team === 'red' ? '#dc2626' : p.team === 'blue' ? '#2563eb' : p.roleRevealed ? theme.fill.accentSubtle : theme.fill.secondary;
              const teamBadgeColor = p.team ? '#fff' : theme.text.primary;

              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onTargetClick(p.id)}
                  disabled={!selectable}
                  style={{
                    ...panelStyle,
                    textAlign: 'left',
                    opacity: p.alive ? 1 : 0.45,
                    cursor: selectable ? 'pointer' : 'default',
                    borderColor: selectable ? '#dc2626' : isCur ? theme.fill.accent : theme.border.default,
                    boxShadow: selectable ? '0 0 0 2px rgba(220, 38, 38, 0.25)' : 'none',
                    color: theme.text.primary,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          padding: '0 4px',
                          borderRadius: 3,
                          background: ERA_COLOR[p.hero.era],
                          color: '#fff',
                        }}
                      >
                        {YXS_ERA_LABEL[p.hero.era]}
                      </span>
                      <strong style={{ fontSize: 13 }}>{nameMode === 'english' && !p.isHuman ? `${p.hero.name} · ${p.name}` : p.hero.name}</strong>
                    </div>
                    {!p.roleRevealed && state.mode === 'five' ? (
                      (() => {
                        const guess = roleMarks[p.id];
                        const meta = guess ? YXS_GUESS_META[guess] : null;
                        return (
                          <button
                            type="button"
                            title="点击标记猜测身份（忠臣/反贼/内奸）"
                            onClick={(e) => {
                              e.stopPropagation();
                              cycleRoleMark(p.id);
                            }}
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: '1px 6px',
                              borderRadius: 99,
                              background: meta ? meta.bg : 'transparent',
                              color: meta ? meta.color : theme.text.secondary,
                              border: `1px dashed ${meta ? meta.color : theme.border.default}`,
                              cursor: 'pointer',
                              lineHeight: 1.4,
                            }}
                          >
                            {meta ? meta.label : '暗置 · 标记'}
                          </button>
                        );
                      })()
                    ) : (
                      <span
                        style={{
                          fontSize: 10,
                          padding: '1px 6px',
                          borderRadius: 99,
                          background: teamBadgeBg,
                          color: teamBadgeColor,
                        }}
                      >
                        {YXS_ROLE_LABEL[p.role]}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 12, color: theme.text.secondary }}>
                    {p.hero.skillName} · 距 {dist}
                  </div>
                  <div style={{ fontSize: 12 }}>
                    <span style={{ color: '#dc2626' }}>{'♥'.repeat(Math.max(0, p.hp))}</span>
                    <span style={{ color: theme.text.tertiary }}>{'♡'.repeat(Math.max(0, p.maxHp - Math.max(0, p.hp)))}</span>
                    {' · '}手牌 {p.hand.length}
                  </div>
                  <div style={{ fontSize: 11, color: theme.text.tertiary }}>
                    装备：{equips.length > 0 ? equips.join(' / ') : '无'}
                  </div>
                  {p.judges.length > 0 ? (
                    <div style={{ fontSize: 11, color: theme.text.warning, fontWeight: 600 }}>
                      判定区：{p.judges.map((j) => YXS_CARD_META[j.kind].name).join('、')}
                    </div>
                  ) : null}
                  {selectable ? (
                    <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 700 }}>▶ 点击选为目标</div>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* 己方状态与手牌区 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ fontSize: 13 }}>
                <strong>你</strong>（{human.hero.name} · {YXS_ROLE_LABEL[human.role]}） ·{' '}
                <span style={{ color: '#dc2626' }}>{'♥'.repeat(Math.max(0, human.hp))}</span>
                <span style={{ color: theme.text.tertiary }}>{'♡'.repeat(Math.max(0, human.maxHp - Math.max(0, human.hp)))}</span>
                {' · '}攻距 {yxsAttackRange(human)} · 杀 {human.slashesUsed}/{yxsMaxSlashes(human) > 10 ? '∞' : yxsMaxSlashes(human)}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {isMyPlay && !human.skillUsed && human.hero.id === 'liubang' && human.hand.length > 0 ? (
                  <Button
                    variant={skillMode === 'liubang' ? 'primary' : 'quiet'}
                    onClick={() => setSkillMode((m) => (m === 'liubang' ? 'none' : 'liubang'))}
                    label={skillMode === 'liubang' ? '点 1 张手牌弃置摸 2' : '发动【驭人】'}
                  />
                ) : null}
                {isMyPlay && !human.skillUsed && human.hero.id === 'hanxin' && human.hand.some((c) => !isYxsRed(c.suit)) ? (
                  <Button
                    variant={skillMode === 'hanxin' ? 'primary' : 'quiet'}
                    onClick={() => {
                      setSkillMode((m) => (m === 'hanxin' ? 'none' : 'hanxin'));
                      setSelectedCardId(null);
                    }}
                    label={skillMode === 'hanxin' ? '选黑牌再点目标' : '发动【兵仙】'}
                  />
                ) : null}
                {isMyPlay && !human.skillUsed && human.hero.id === 'wuzetian' ? (
                  <Button
                    variant={skillMode === 'wuzetian' ? 'primary' : 'quiet'}
                    onClick={() => setSkillMode((m) => (m === 'wuzetian' ? 'none' : 'wuzetian'))}
                    label={skillMode === 'wuzetian' ? '可选己牌再点目标换牌' : '发动【迁都】'}
                  />
                ) : null}
                {isMyPlay && !human.skillUsed && human.hero.id === 'bianque' && human.hand.some((c) => isYxsRed(c.suit)) ? (
                  <Button
                    variant={skillMode === 'bianque' ? 'primary' : 'quiet'}
                    onClick={() => setSkillMode((m) => (m === 'bianque' ? 'none' : 'bianque'))}
                    label={skillMode === 'bianque' ? '点红牌自救或点受伤队友' : '发动【回春】'}
                  />
                ) : null}
                {isMyPlay ? (
                  <Button
                    variant="primary"
                    onClick={() => {
                      setSelectedCardId(null);
                      setSkillMode('none');
                      setState((p) => endYxsPlayPhase(p));
                    }}
                    label="结束出牌"
                  />
                ) : null}
              </div>
            </div>

            <div style={{ fontSize: 12, color: theme.text.secondary }}>
              技能【{human.hero.skillName}】：{human.hero.skillDesc}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11, color: theme.text.tertiary }}>
              <span>
                装备：
                {[
                  human.equip.weapon ? YXS_CARD_META[human.equip.weapon.kind].name : null,
                  human.equip.armor ? YXS_CARD_META[human.equip.armor.kind].name : null,
                  human.equip.atkHorse ? '奔雷驹(-1)' : null,
                  human.equip.defHorse ? '照夜白(+1)' : null,
                ]
                  .filter(Boolean)
                  .join(' / ') || '无'}
              </span>
              {human.judges.length > 0 ? (
                <span style={{ color: theme.text.warning, fontWeight: 600 }}>
                  判定区：{human.judges.map((j) => YXS_CARD_META[j.kind].name).join('、')}
                </span>
              ) : null}
            </div>

            <div style={{ fontSize: 12, color: isMyDiscard ? '#dc2626' : theme.text.secondary }}>
              {isMyDiscard
                ? `弃牌阶段：手牌上限 ${yxsHandLimit(human)}，请点击弃置 ${human.hand.length - yxsHandLimit(human)} 张手牌。`
                : isMyPlay
                  ? selectedCard
                    ? `已选中【${YXS_CARD_META[selectedCard.kind].name}】，请点击上方高亮角色作为目标。`
                    : '你的出牌阶段：点击手牌直接打出或先选牌再点目标。'
                  : state.phase === 'over'
                    ? '对局已结束。'
                    : state.phase === 'respond'
                      ? '请先完成上方响应操作。'
                      : `等待 ${fmt(state.players[state.turn]?.name)} 行动…`}
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {human.hand.map((card) => {
                const meta = YXS_CARD_META[card.kind];
                const red = isYxsRed(card.suit);
                const playable = isMyDiscard || skillMode !== 'none' || (isMyPlay && canPlayYxsCard(state, 0, card));
                const isSelected = selectedCardId === card.id;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onCardClick(card)}
                    disabled={!playable}
                    title={meta.desc}
                    style={{
                      minWidth: 74,
                      maxWidth: 102,
                      padding: '6px 7px',
                      borderRadius: 8,
                      cursor: playable ? 'pointer' : 'not-allowed',
                      opacity: playable ? 1 : 0.45,
                      background: isSelected ? theme.fill.accentSubtle : cardBg,
                      border: `1.5px solid ${isSelected ? theme.fill.accent : theme.border.default}`,
                      color: theme.text.primary,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      gap: 2,
                      transform: isSelected ? 'translateY(-3px)' : 'none',
                      transition: 'transform 120ms ease',
                    }}
                  >
                    <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span style={{ fontWeight: 700, color: red ? '#dc2626' : theme.text.primary }}>
                        {yxsSuitText(card.suit)}
                        {yxsRankText(card.rank)}
                      </span>
                      <span style={{ fontSize: 10, color: theme.text.tertiary }}>
                        {meta.category === 'basic'
                          ? '基本'
                          : meta.category === 'trick'
                            ? '锦囊'
                            : meta.category === 'delay'
                              ? '延时'
                              : '装备'}
                      </span>
                    </div>
                    <strong style={{ fontSize: 13 }}>{meta.name}</strong>
                  </button>
                );
              })}
              {human.hand.length === 0 ? <span style={{ fontSize: 12, color: theme.text.secondary }}>当前无手牌</span> : null}
            </div>
          </div>

          {/* 战报区 */}
          <div style={{ ...panelStyle, maxHeight: 150, overflowY: 'auto' }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>战报记录</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12, color: theme.text.secondary }}>
              {state.log.slice(0, 14).map((line, i) => (
                <div key={i}>{fmt(line)}</div>
              ))}
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
