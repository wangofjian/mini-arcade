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
  GD_CARD_META,
  GD_GENERALS,
  GD_ROLE_LABEL,
  attackRange,
  canPlayCard,
  createGdMatch,
  discardGdCard,
  endGdPlayPhase,
  handLimit,
  isRedSuit,
  loadGdState,
  maxSlashesPerTurn,
  playGdCard,
  respondGdPrompt,
  saveGdState,
  seatDistance,
  stepAiGdTurn,
  suitText,
  useGeneralSkill,
  type GdCard,
  type GdMode,
  type GdState,
} from '../rules/generalDuel';

export default function GeneralDuel() {
  const theme = useGrokTheme();
  const [state, setState] = useState<GdState>(() => loadGdState() ?? createGdMatch('five', 'luyuan'));
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [skillTargetMode, setSkillTargetMode] = useState(false);

  useEffect(() => {
    saveGdState(state);
  }, [state]);

  useEffect(() => {
    if (state.phase !== 'play') return;
    const cur = state.players[state.turn];
    if (!cur || cur.isHuman) return;
    const timer = window.setTimeout(() => {
      setState((prev) => stepAiGdTurn(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const isMyPlay = state.phase === 'play' && state.turn === 0 && human.alive;
  const isMyDiscard = state.phase === 'discard' && state.turn === 0;
  const isMyRespond = state.phase === 'respond' && state.pending?.targetId === 0;

  const selectedCard: GdCard | null =
    human.hand.find((c) => c.id === selectedCardId) ?? null;

  const needsTarget = (card: GdCard | null): boolean =>
    Boolean(
      card &&
        (card.kind === 'slash' ||
          card.kind === 'dismantle' ||
          card.kind === 'snatch' ||
          card.kind === 'duel'),
    );

  const startNew = (mode: GdMode, generalId?: string) => {
    setSelectedCardId(null);
    setSkillTargetMode(false);
    setState(createGdMatch(mode, generalId ?? human.general.id));
  };

  const onCardClick = (card: GdCard) => {
    if (isMyDiscard) {
      setState((prev) => discardGdCard(prev, card.id));
      return;
    }
    if (!isMyPlay) return;
    if (skillTargetMode && human.general.id === 'suheng') {
      if (isRedSuit(card.suit)) {
        setState((prev) => useGeneralSkill(prev, 0, card.id));
        setSkillTargetMode(false);
      }
      return;
    }
    if (!needsTarget(card)) {
      if (canPlayCard(state, 0, card)) {
        setState((prev) => playGdCard(prev, 0, card.id));
        setSelectedCardId(null);
      }
      return;
    }
    setSelectedCardId((cur) => (cur === card.id ? null : card.id));
    setSkillTargetMode(false);
  };

  const onTargetClick = (targetId: number) => {
    if (!isMyPlay) return;
    if (skillTargetMode && human.general.id === 'hanlue') {
      setState((prev) => useGeneralSkill(prev, 0, targetId));
      setSkillTargetMode(false);
      return;
    }
    if (selectedCard && canPlayCard(state, 0, selectedCard, targetId)) {
      setState((prev) => playGdCard(prev, 0, selectedCard.id, targetId));
      setSelectedCardId(null);
    }
  };

  const dark = theme.kind === 'dark';
  const boardBg = dark ? '#161b22' : '#f4efe6';
  const panelStyle: CSSProperties = {
    background: dark ? '#1f2630' : '#fffdf9',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 10,
    boxSizing: 'border-box',
  };

  const canUseActiveSkill =
    isMyPlay &&
    !human.skillUsedThisTurn &&
    ((human.general.id === 'suheng' && human.hand.some((c) => isRedSuit(c.suit))) ||
      (human.general.id === 'hanlue' &&
        state.players.some(
          (p) => p.alive && p.id !== 0 && seatDistance(state, 0, p.id) <= 1 && p.hand.length > 0,
        )));

  return (
    <Page
      title="名将演武"
      width="wide"
      lang="zh-Hans"
      summary="原创古风身份武将卡牌对战，支持五人身份局（主公/忠臣/反贼/内奸）与 1v1 演武，含武将技能、锦囊、装备与距离判定。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。支持 5 人身份局与 1v1 演武：出牌阶段点击手牌即可使用，需要目标的【斩】【拆械】【顺牵】【决斗】先选牌再点目标角色。进度保存在本机。
          </Text>
        }
        hudStats={
          <span>
            {state.mode === 'five' ? '五人身份局' : '1v1 演武'} · 第 {state.round} 轮 · 体力 {human.hp}/{human.maxHp} · 牌堆 {state.deck.length}
          </span>
        }
        hudActions={
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Button variant="quiet" onClick={() => startNew('five')} label="五人局" />
            <Button variant="quiet" onClick={() => startNew('duel')} label="1v1" />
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
          {/* 模式与选将条 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>切换模式 / 选将重开</strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Button
                  variant={state.mode === 'five' ? 'primary' : 'quiet'}
                  onClick={() => startNew('five')}
                 label="五人身份局" />
                <Button
                  variant={state.mode === 'duel' ? 'primary' : 'quiet'}
                  onClick={() => startNew('duel')}
                 label="1v1 演武" />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {GD_GENERALS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => startNew(state.mode, g.id)}
                  style={{
                    fontSize: 12,
                    padding: '4px 8px',
                    borderRadius: 6,
                    cursor: 'pointer',
                    border: `1px solid ${human.general.id === g.id ? theme.fill.accent : theme.border.default}`,
                    background: human.general.id === g.id ? theme.fill.accentSubtle : 'transparent',
                    color: theme.text.primary,
                  }}
                >
                  {g.name}·{g.skillName}
                </button>
              ))}
            </div>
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
              <strong>{state.winnerText}</strong>
              <Button variant="primary" onClick={() => startNew(state.mode)} label="再来一局" />
            </div>
          ) : null}

          {/* 响应弹窗：被斩时选择是否出闪 */}
          {isMyRespond ? (
            <div
              style={{
                ...panelStyle,
                borderColor: theme.text.warning,
                background: theme.fill.warningSubtle,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <span style={{ fontSize: 13 }}>
                <strong>{state.players[state.pending!.sourceId].name}</strong> 对你打出【斩】（伤害 {state.pending!.damage}），是否打出【闪】？
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="primary" onClick={() => setState((prev) => respondGdPrompt(prev, true))} label="打出【闪】" />
                <Button variant="quiet" onClick={() => setState((prev) => respondGdPrompt(prev, false))} label="硬吃伤害" />
              </div>
            </div>
          ) : null}

          {/* 敌方/其他角色区 */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: 8,
            }}
          >
            {state.players.slice(1).map((p) => {
              const dist = seatDistance(state, 0, p.id);
              const isCur = state.turn === p.id && state.phase !== 'over';
              const selectable =
                isMyPlay &&
                p.alive &&
                ((selectedCard && canPlayCard(state, 0, selectedCard, p.id)) ||
                  (skillTargetMode && human.general.id === 'hanlue' && dist <= 1 && p.hand.length > 0));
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
                    borderColor: selectable
                      ? theme.text.danger
                      : isCur
                        ? theme.fill.accent
                        : theme.border.default,
                    boxShadow: selectable ? '0 0 0 2px rgba(217, 72, 72, 0.25)' : 'none',
                    color: theme.text.primary,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                    <strong style={{ fontSize: 13 }}>{p.name}</strong>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '1px 6px',
                        borderRadius: 99,
                        background: p.roleRevealed ? theme.fill.accentSubtle : theme.fill.secondary,
                        color: theme.text.primary,
                      }}
                    >
                      {p.roleRevealed ? GD_ROLE_LABEL[p.role] : '暗置身份'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: theme.text.secondary }}>
                    {p.general.name}（{p.general.skillName}）· 距 {dist}
                  </div>
                  <div style={{ fontSize: 12 }}>
                    血量：{'♥'.repeat(Math.max(0, p.hp))}{'♡'.repeat(Math.max(0, p.maxHp - Math.max(0, p.hp)))} · 手牌 {p.hand.length}
                  </div>
                  <div style={{ fontSize: 11, color: theme.text.tertiary }}>
                    装备：
                    {[
                      p.equip.weapon ? '长枪' : null,
                      p.equip.horse ? '良驹' : null,
                      p.equip.armor ? '轻甲' : null,
                    ]
                      .filter(Boolean)
                      .join(' / ') || '无'}
                  </div>
                  {selectable ? (
                    <span style={{ fontSize: 11, color: theme.text.danger, fontWeight: 600 }}>
                      点击指定为目标
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* 玩家状态与操作栏 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div>
                <strong style={{ fontSize: 14 }}>
                  你 · {human.general.name}（{GD_ROLE_LABEL[human.role]}）
                </strong>
                <div style={{ fontSize: 12, color: theme.text.secondary }}>
                  【{human.general.skillName}】{human.general.skillDesc}
                </div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                {'♥'.repeat(Math.max(0, human.hp))}{'♡'.repeat(Math.max(0, human.maxHp - Math.max(0, human.hp)))} · 射程 {attackRange(human)} · 斩 {human.slashesUsed}/{maxSlashesPerTurn(human)}
              </div>
            </div>

            <div style={{ fontSize: 12, color: theme.text.secondary }}>
              已装备：
              {[
                human.equip.weapon ? '长枪(距+2)' : null,
                human.equip.horse ? '良驹(距-1)' : null,
                human.equip.armor ? '轻甲(防黑斩)' : null,
              ]
                .filter(Boolean)
                .join(' · ') || '暂无装备'}
              {' · '}手牌上限 {handLimit(human)}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {canUseActiveSkill ? (
                <Button
                  variant={skillTargetMode ? 'primary' : 'quiet'}
                  onClick={() => {
                    setSelectedCardId(null);
                    setSkillTargetMode((v) => !v);
                  }}
                 label={`发动【${human.general.skillName}】`} />
              ) : null}
              {isMyPlay ? (
                <Button
                  variant="primary"
                  onClick={() => {
                    setSelectedCardId(null);
                    setSkillTargetMode(false);
                    setState((prev) => endGdPlayPhase(prev));
                  }}
                 label="结束出牌" />
              ) : null}
              {isMyDiscard ? (
                <span style={{ fontSize: 12, color: theme.text.warning, fontWeight: 600 }}>
                  手牌超上限（当前 {human.hand.length}/{handLimit(human)}），请点击手牌弃置。
                </span>
              ) : null}
              {skillTargetMode ? (
                <span style={{ fontSize: 12, color: theme.text.accent }}>
                  {human.general.id === 'suheng' ? '请点击手牌中 1 张红牌发动妙手。' : '请点击距离 1 内有手牌的角色发动巧夺。'}
                </span>
              ) : null}
              {selectedCard ? (
                <span style={{ fontSize: 12, color: theme.text.accent }}>
                  已选【{GD_CARD_META[selectedCard.kind].name}】，请点击上方高亮目标。
                </span>
              ) : null}
            </div>

            {/* 手牌区 */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {human.hand.map((card) => {
                const meta = GD_CARD_META[card.kind];
                const red = isRedSuit(card.suit);
                const selected = selectedCardId === card.id;
                const playableDirect = !needsTarget(card) && canPlayCard(state, 0, card);
                const playableTarget =
                  needsTarget(card) &&
                  state.players.some((p) => p.id !== 0 && canPlayCard(state, 0, card, p.id));
                const usable =
                  isMyDiscard ||
                  (skillTargetMode && human.general.id === 'suheng' && red) ||
                  (isMyPlay && (playableDirect || playableTarget));

                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onCardClick(card)}
                    disabled={!usable}
                    title={meta.desc}
                    style={{
                      width: 82,
                      minHeight: 92,
                      padding: 6,
                      borderRadius: 8,
                      border: `1.5px solid ${selected ? theme.fill.accent : usable ? theme.border.default : theme.border.subtle}`,
                      background: selected
                        ? theme.fill.accentSubtle
                        : dark
                          ? '#27313d'
                          : '#ffffff',
                      color: theme.text.primary,
                      opacity: usable ? 1 : 0.5,
                      cursor: usable ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      boxSizing: 'border-box',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span style={{ color: red ? '#d94848' : theme.text.primary, fontWeight: 700 }}>
                        {suitText(card.suit)}{card.rank}
                      </span>
                      <span style={{ color: theme.text.tertiary }}>{meta.short}</span>
                    </div>
                    <strong style={{ fontSize: 14, textAlign: 'center' }}>{meta.name}</strong>
                    <span style={{ fontSize: 10, color: theme.text.secondary, lineHeight: 1.2 }}>
                      {meta.desc.slice(0, 14)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 战报 */}
          <div style={{ ...panelStyle, maxHeight: 140, overflowY: 'auto' }}>
            <strong style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>演武战报</strong>
            {state.log.slice(0, 10).map((line, i) => (
              <div key={i} style={{ fontSize: 12, color: i === 0 ? theme.text.primary : theme.text.secondary, lineHeight: 1.45 }}>
                {line}
              </div>
            ))}
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
