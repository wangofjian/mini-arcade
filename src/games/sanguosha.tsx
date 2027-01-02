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
  SGS_CARD_META,
  SGS_FACTION_LABEL,
  SGS_GENERALS,
  SGS_ROLE_LABEL,
  attackRange,
  canPlaySgsCard,
  canUseAsDodge,
  canUseAsSlash,
  cardLabel,
  createSgsMatch,
  discardSgsCard,
  endSgsPlayPhase,
  handLimit,
  hasAnyCardOnField,
  isRedSuit,
  loadSgsState,
  maxSlashesPerTurn,
  playSgsCard,
  rankText,
  resolveGuanxing,
  respondSgsPrompt,
  saveSgsState,
  seatDistance,
  stepAiSgsTurn,
  suitText,
  useSgsActiveSkill,
  type SgsCard,
  type SgsFaction,
  type SgsMode,
  type SgsState,
} from '../rules/sanguosha';

const FACTION_COLOR: Record<SgsFaction, string> = {
  wei: '#3b82f6',
  shu: '#ef4444',
  wu: '#10b981',
  qun: '#a855f7',
};

export default function SanguoshaGame() {
  const theme = useGrokTheme();
  const [state, setState] = useState<SgsState>(() => loadSgsState() ?? createSgsMatch('five', 'caocao'));
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [skillMode, setSkillMode] = useState<'none' | 'huatuo' | 'liubeiGive' | 'sunquan'>('none');
  const [zhihengIds, setZhihengIds] = useState<number[]>([]);
  const [gxTopIds, setGxTopIds] = useState<number[]>([]);
  const [showGenerals, setShowGenerals] = useState(false);

  useEffect(() => {
    saveSgsState(state);
  }, [state]);

  useEffect(() => {
    if (state.pending?.type === 'guanxing') {
      setGxTopIds(state.pending.cards.map((c) => c.id));
    }
  }, [state.pending]);

  useEffect(() => {
    if (state.phase !== 'play') return;
    const cur = state.players[state.turn];
    if (!cur || cur.isHuman) return;
    const timer = window.setTimeout(() => {
      setState((prev) => stepAiSgsTurn(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const isMyPlay = state.phase === 'play' && state.turn === 0 && human.alive;
  const isMyDiscard = state.phase === 'discard' && state.turn === 0;
  const selectedCard: SgsCard | null = human.hand.find((c) => c.id === selectedCardId) ?? null;

  const needsTarget = (card: SgsCard | null): boolean => {
    if (!card) return false;
    if (card.kind === 'slash' || card.kind === 'dismantle' || card.kind === 'snatch' || card.kind === 'duel' || card.kind === 'indulgence') {
      return true;
    }
    if (card.kind === 'dodge' && (human.general.id === 'zhaoyun' || (human.general.id === 'guanyu' && isRedSuit(card.suit)))) {
      return true;
    }
    return false;
  };

  const startNew = (mode: SgsMode, generalId?: string) => {
    setSelectedCardId(null);
    setSkillMode('none');
    setZhihengIds([]);
    setShowGenerals(false);
    setState(createSgsMatch(mode, generalId ?? human.general.id));
  };

  const onCardClick = (card: SgsCard) => {
    if (isMyDiscard) {
      setState((prev) => discardSgsCard(prev, card.id));
      return;
    }
    if (!isMyPlay) return;

    if (skillMode === 'sunquan') {
      setZhihengIds((prev) => (prev.includes(card.id) ? prev.filter((id) => id !== card.id) : [...prev, card.id]));
      return;
    }
    if (skillMode === 'huatuo') {
      if (isRedSuit(card.suit) && human.hp < human.maxHp) {
        setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: [card.id], targetId: 0 }));
        setSkillMode('none');
      }
      return;
    }
    if (skillMode === 'liubeiGive') {
      setSelectedCardId(card.id);
      return;
    }

    if (!needsTarget(card)) {
      if (canPlaySgsCard(state, 0, card)) {
        setState((prev) => playSgsCard(prev, 0, card.id));
        setSelectedCardId(null);
      }
      return;
    }
    setSelectedCardId((cur) => (cur === card.id ? null : card.id));
  };

  const onTargetClick = (targetId: number) => {
    if (!isMyPlay) return;
    if (skillMode === 'liubeiGive' && selectedCard) {
      setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: [selectedCard.id], targetId }));
      setSkillMode('none');
      setSelectedCardId(null);
      return;
    }
    if (skillMode === 'huatuo') {
      const red = human.hand.find((c) => isRedSuit(c.suit));
      if (red) {
        setState((prev) => useSgsActiveSkill(prev, 0, { cardIds: [red.id], targetId }));
        setSkillMode('none');
      }
      return;
    }
    if (selectedCard && canPlaySgsCard(state, 0, selectedCard, targetId)) {
      setState((prev) => playSgsCard(prev, 0, selectedCard.id, targetId));
      setSelectedCardId(null);
    }
  };

  const dark = theme.kind === 'dark';
  const boardBg = dark ? '#141923' : '#f4efe6';
  const cardBg = dark ? '#1d2433' : '#fffdf8';
  const panelStyle: CSSProperties = {
    background: dark ? '#1f2630' : '#fffdf9',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 10,
    boxSizing: 'border-box',
  };

  const pending = state.pending;
  const hasNullify = human.hand.some((c) => c.kind === 'nullify');
  const hasDodge = human.hand.some((c) => canUseAsDodge(human, c));
  const hasSlash = human.hand.some((c) => canUseAsSlash(human, c));

  return (
    <Page
      title="三国杀"
      width="wide"
      lang="zh-Hans"
      summary="魏蜀吴群 12 位名将 · 花色判定区（乐不思蜀/闪电/八卦阵）· 经典锦囊装备 · 5 人身份局与 1v1 单挑。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。支持五人身份局与 1v1 单挑，12 位魏蜀吴群名将与花色判定区（乐不思蜀/闪电/八卦阵）。对局进度保存在本机。
          </Text>
        }
        hudStats={
          <span>
            {state.mode === 'five' ? '五人身份局' : '1v1 单挑'} · 第 {state.round} 轮 · 体力 {human.hp}/{human.maxHp} · 牌堆 {state.deck.length}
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
                    background: FACTION_COLOR[human.general.faction],
                    color: '#fff',
                  }}
                >
                  {SGS_FACTION_LABEL[human.general.faction]}
                </span>
                <strong style={{ fontSize: 14 }}>
                  {human.general.name} · {human.general.skillName}
                </strong>
                <span style={{ fontSize: 12, color: theme.text.secondary }}>
                  （{SGS_ROLE_LABEL[human.role]}）
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Button
                  variant={state.mode === 'five' ? 'primary' : 'quiet'}
                  onClick={() => startNew('five')}
                  label="五人身份局"
                />
                <Button
                  variant={state.mode === 'duel' ? 'primary' : 'quiet'}
                  onClick={() => startNew('duel')}
                  label="1v1 单挑"
                />
                <Button
                  variant="quiet"
                  onClick={() => setShowGenerals((v) => !v)}
                  label={showGenerals ? '收起选将' : '换将重开 (12)'}
                />
              </div>
            </div>
            {showGenerals ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 6 }}>
                {SGS_GENERALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => startNew(state.mode, g.id)}
                    style={{
                      textAlign: 'left',
                      fontSize: 12,
                      padding: '6px 8px',
                      borderRadius: 8,
                      cursor: 'pointer',
                      border: `1px solid ${human.general.id === g.id ? theme.fill.accent : theme.border.default}`,
                      background: human.general.id === g.id ? theme.fill.accentSubtle : 'transparent',
                      color: theme.text.primary,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span
                        style={{
                          fontSize: 10,
                          padding: '0 4px',
                          borderRadius: 3,
                          background: FACTION_COLOR[g.faction],
                          color: '#fff',
                        }}
                      >
                        {SGS_FACTION_LABEL[g.faction]}
                      </span>
                      <strong>{g.name}</strong>
                      <span style={{ fontSize: 11, color: theme.text.tertiary }}>{g.maxHp}血</span>
                    </div>
                    <div style={{ fontSize: 11, color: theme.text.secondary, marginTop: 2 }}>{g.skillName}</div>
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
              <strong>{state.winnerText}</strong>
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
                {state.lastJudge.playerName}：{state.lastJudge.detail}
              </span>
              <span
                style={{
                  fontWeight: 700,
                  color: isRedSuit(state.lastJudge.card.suit) ? '#dc2626' : theme.text.primary,
                }}
              >
                {cardLabel(state.lastJudge.card)}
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
              {pending.type === 'guanxing' ? (
                <>
                  <div style={{ fontSize: 13 }}>
                    <strong>【观星】</strong>点击卡牌切换「留牌堆顶 / 置牌堆底」，然后确认：
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {pending.cards.map((c) => {
                      const onTop = gxTopIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            setGxTopIds((prev) => (prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]))
                          }
                          style={{
                            padding: '6px 10px',
                            borderRadius: 8,
                            cursor: 'pointer',
                            border: `1px solid ${onTop ? theme.fill.accent : theme.border.default}`,
                            background: cardBg,
                            color: isRedSuit(c.suit) ? '#dc2626' : theme.text.primary,
                            fontSize: 12,
                          }}
                        >
                          {cardLabel(c)} · {onTop ? '留顶' : '置底'}
                        </button>
                      );
                    })}
                    <Button
                      variant="primary"
                      onClick={() => setState((prev) => resolveGuanxing(prev, gxTopIds))}
                      label="确认观星"
                    />
                  </div>
                </>
              ) : null}

              {pending.type === 'dodge' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{state.players[pending.sourceId].name}</strong> 对你打出【杀】（需出 {pending.needed - pending.dodgedSoFar} 张【闪】）
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {human.equip.armor?.kind === 'eightDiagram' && !pending.usedEightDiagram ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'eightDiagram'))} label="八卦阵判定" />
                    ) : null}
                    {hasDodge ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【闪】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="硬吃伤害" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'bladeChase' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>【青龙偃月刀】</strong>你的【杀】被 {state.players[pending.targetId].name} 闪避，是否再追出一张【杀】？
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="追杀" />
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="放弃" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'aoeSlash' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{state.players[pending.sourceId].name}</strong> 发动【南蛮入侵】，请打出【杀】抵挡：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {hasSlash ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【杀】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="承受 1 伤" />
                  </div>
                </div>
              ) : null}

              {pending.type === 'aoeDodge' ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <span style={{ fontSize: 13 }}>
                    <strong>{state.players[pending.sourceId].name}</strong> 发动【万箭齐发】，请打出【闪】抵挡：
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {hasNullify ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {human.equip.armor?.kind === 'eightDiagram' && !pending.usedEightDiagram ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'eightDiagram'))} label="八卦阵判定" />
                    ) : null}
                    {hasDodge ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【闪】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="承受 1 伤" />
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
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'nullify'))} label="无懈可击" />
                    ) : null}
                    {hasSlash ? (
                      <Button variant="primary" onClick={() => setState((p) => respondSgsPrompt(p, 'play'))} label="打出【杀】" />
                    ) : null}
                    <Button variant="quiet" onClick={() => setState((p) => respondSgsPrompt(p, 'skip'))} label="认输受 1 伤" />
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {/* 其他角色座位区 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
            {state.players.slice(1).map((p) => {
              const dist = seatDistance(state, 0, p.id);
              const isCur = state.turn === p.id && state.phase !== 'over';
              const selectable =
                isMyPlay &&
                p.alive &&
                ((selectedCard && canPlaySgsCard(state, 0, selectedCard, p.id)) ||
                  (skillMode === 'liubeiGive' && selectedCard !== null) ||
                  (skillMode === 'huatuo' && p.hp < p.maxHp));

              const equips = [
                p.equip.weapon ? SGS_CARD_META[p.equip.weapon.kind].name : null,
                p.equip.armor ? SGS_CARD_META[p.equip.armor.kind].name : null,
                p.equip.atkHorse ? '赤兔(-1)' : null,
                p.equip.defHorse ? '的卢(+1)' : null,
              ].filter(Boolean);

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
                          background: FACTION_COLOR[p.general.faction],
                          color: '#fff',
                        }}
                      >
                        {SGS_FACTION_LABEL[p.general.faction]}
                      </span>
                      <strong style={{ fontSize: 13 }}>{p.name}</strong>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        padding: '1px 6px',
                        borderRadius: 99,
                        background: p.roleRevealed ? theme.fill.accentSubtle : theme.fill.secondary,
                      }}
                    >
                      {p.roleRevealed ? SGS_ROLE_LABEL[p.role] : '暗置'}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: theme.text.secondary }}>
                    {p.general.name}（{p.general.skillName}）· 距 {dist}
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
                      判定区：{p.judges.map((j) => SGS_CARD_META[j.kind].name).join('、')}
                    </div>
                  ) : null}
                  {selectable ? (
                    <div style={{ fontSize: 11, color: '#dc2626', fontWeight: 700 }}>
                      ▶ 点击选为目标{hasAnyCardOnField(p) ? '' : '（无牌）'}
                    </div>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* 己方状态与手牌区 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div style={{ fontSize: 13 }}>
                <strong>你</strong>（{human.general.name} · {SGS_ROLE_LABEL[human.role]}） ·{' '}
                <span style={{ color: '#dc2626' }}>{'♥'.repeat(Math.max(0, human.hp))}</span>
                <span style={{ color: theme.text.tertiary }}>{'♡'.repeat(Math.max(0, human.maxHp - Math.max(0, human.hp)))}</span>
                {' · '}攻距 {attackRange(human)} · 杀 {human.slashesUsed}/{maxSlashesPerTurn(human) > 10 ? '∞' : maxSlashesPerTurn(human)}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {isMyPlay && !human.skillUsed && human.general.id === 'sunquan' ? (
                  skillMode === 'sunquan' ? (
                    <>
                      <Button
                        variant="primary"
                        onClick={() => {
                          setState((p) => useSgsActiveSkill(p, 0, { cardIds: zhihengIds.length > 0 ? zhihengIds : undefined }));
                          setSkillMode('none');
                          setZhihengIds([]);
                        }}
                        label={`确认制衡(${zhihengIds.length || '全'})`}
                      />
                      <Button variant="quiet" onClick={() => { setSkillMode('none'); setZhihengIds([]); }} label="取消" />
                    </>
                  ) : (
                    <Button variant="quiet" onClick={() => setSkillMode('sunquan')} label="发动【制衡】" />
                  )
                ) : null}

                {isMyPlay && !human.skillUsed && human.general.id === 'huatuo' && human.hand.some((c) => isRedSuit(c.suit)) ? (
                  <Button
                    variant={skillMode === 'huatuo' ? 'primary' : 'quiet'}
                    onClick={() => setSkillMode((m) => (m === 'huatuo' ? 'none' : 'huatuo'))}
                    label={skillMode === 'huatuo' ? '点红牌自救或点受伤队友' : '发动【青囊】'}
                  />
                ) : null}

                {isMyPlay && !human.skillUsed && human.general.id === 'liubei' ? (
                  <>
                    {human.hp < human.maxHp && human.hand.length >= 2 ? (
                      <Button variant="quiet" onClick={() => setState((p) => useSgsActiveSkill(p, 0))} label="【仁德】弃2回1" />
                    ) : null}
                    {human.hand.length >= 1 ? (
                      <Button
                        variant={skillMode === 'liubeiGive' ? 'primary' : 'quiet'}
                        onClick={() => setSkillMode((m) => (m === 'liubeiGive' ? 'none' : 'liubeiGive'))}
                        label={skillMode === 'liubeiGive' ? '选牌再点友方' : '【仁德】分牌'}
                      />
                    ) : null}
                  </>
                ) : null}

                {isMyPlay ? (
                  <Button
                    variant="primary"
                    onClick={() => {
                      setSelectedCardId(null);
                      setSkillMode('none');
                      setState((p) => endSgsPlayPhase(p));
                    }}
                    label="结束出牌"
                  />
                ) : null}
              </div>
            </div>

            <div style={{ fontSize: 12, color: theme.text.secondary }}>
              技能【{human.general.skillName}】：{human.general.skillDesc}
            </div>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 11, color: theme.text.tertiary }}>
              <span>
                装备：
                {[
                  human.equip.weapon ? SGS_CARD_META[human.equip.weapon.kind].name : null,
                  human.equip.armor ? SGS_CARD_META[human.equip.armor.kind].name : null,
                  human.equip.atkHorse ? '赤兔(-1)' : null,
                  human.equip.defHorse ? '的卢(+1)' : null,
                ]
                  .filter(Boolean)
                  .join(' / ') || '无'}
              </span>
              {human.judges.length > 0 ? (
                <span style={{ color: theme.text.warning, fontWeight: 600 }}>
                  判定区：{human.judges.map((j) => SGS_CARD_META[j.kind].name).join('、')}
                </span>
              ) : null}
            </div>

            {/* 行动提示 */}
            <div style={{ fontSize: 12, color: isMyDiscard ? '#dc2626' : theme.text.secondary }}>
              {isMyDiscard
                ? `弃牌阶段：手牌上限 ${handLimit(human)}，请点击弃置 ${human.hand.length - handLimit(human)} 张手牌。`
                : isMyPlay
                  ? selectedCard
                    ? `已选中【${SGS_CARD_META[selectedCard.kind].name}】，请点击上方高亮角色作为目标。`
                    : '你的出牌阶段：点击手牌直接打出或先选牌再点目标。'
                  : state.phase === 'over'
                    ? '对局已结束。'
                    : state.phase === 'respond'
                      ? '请先完成上方响应操作。'
                      : `等待 ${state.players[state.turn]?.name ?? ''} 行动…`}
            </div>

            {/* 手牌列表 */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {human.hand.map((card) => {
                const meta = SGS_CARD_META[card.kind];
                const red = isRedSuit(card.suit);
                const playable = isMyDiscard || skillMode === 'sunquan' || (isMyPlay && canPlaySgsCard(state, 0, card));
                const isSelected = selectedCardId === card.id || zhihengIds.includes(card.id);
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => onCardClick(card)}
                    disabled={!playable && skillMode === 'none'}
                    title={meta.desc}
                    style={{
                      minWidth: 74,
                      maxWidth: 102,
                      padding: '6px 7px',
                      borderRadius: 8,
                      cursor: playable || skillMode !== 'none' ? 'pointer' : 'not-allowed',
                      opacity: playable || skillMode !== 'none' ? 1 : 0.45,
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
                        {suitText(card.suit)}
                        {rankText(card.rank)}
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
              {human.hand.length === 0 ? (
                <span style={{ fontSize: 12, color: theme.text.secondary }}>当前无手牌{human.general.id === 'zhugeliang' ? '（空城生效中！）' : ''}</span>
              ) : null}
            </div>
          </div>

          {/* 战报区 */}
          <div style={{ ...panelStyle, maxHeight: 150, overflowY: 'auto' }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>战报记录</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 12, color: theme.text.secondary }}>
              {state.log.slice(0, 14).map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
