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
  MC_CARDS,
  MC_DECK_META,
  attackWithMinion,
  createMcMatch,
  endMcTurn,
  loadMcState,
  playMcCard,
  saveMcState,
  stepAiMcTurn,
  type McDeckId,
  type McState,
} from '../rules/manaClash';

export default function ManaClash() {
  const theme = useGrokTheme();
  const [state, setState] = useState<McState>(() => loadMcState() ?? createMcMatch('aggro'));
  const [selectedAttackerUid, setSelectedAttackerUid] = useState<number | null>(null);
  const [pendingSpellUid, setPendingSpellUid] = useState<number | null>(null);

  useEffect(() => {
    saveMcState(state);
  }, [state]);

  useEffect(() => {
    if (state.phase !== 'play' || state.turn !== 1) return;
    const timer = window.setTimeout(() => {
      setState((prev) => stepAiMcTurn(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const ai = state.players[1];
  const isMyTurn = state.phase === 'play' && state.turn === 0;
  const aiHasTaunt = ai.board.some((m) => m.taunt);

  const pendingSpellDef = pendingSpellUid
    ? MC_CARDS[human.hand.find((c) => c.uid === pendingSpellUid)?.defId ?? '']
    : null;

  const startDeck = (deckId: McDeckId) => {
    setSelectedAttackerUid(null);
    setPendingSpellUid(null);
    setState(createMcMatch(deckId));
  };

  const onHandCardClick = (uid: number, defId: string) => {
    if (!isMyTurn) return;
    const def = MC_CARDS[defId];
    if (!def || def.cost > human.mana) return;
    setSelectedAttackerUid(null);

    if (
      def.type === 'spell' &&
      (def.spellEffect === 'dmg3_any' ||
        def.spellEffect === 'dmg5_enemy' ||
        def.spellEffect === 'buff_ally_2_2')
    ) {
      setPendingSpellUid((cur) => (cur === uid ? null : uid));
      return;
    }
    setPendingSpellUid(null);
    setState((prev) => playMcCard(prev, 0, uid));
  };

  const onEnemyHeroClick = () => {
    if (!isMyTurn) return;
    if (pendingSpellUid && pendingSpellDef && (pendingSpellDef.spellEffect === 'dmg3_any' || pendingSpellDef.spellEffect === 'dmg5_enemy')) {
      setState((prev) => playMcCard(prev, 0, pendingSpellUid, { type: 'hero' }));
      setPendingSpellUid(null);
      return;
    }
    if (selectedAttackerUid && !aiHasTaunt) {
      setState((prev) => attackWithMinion(prev, 0, selectedAttackerUid, { type: 'hero' }));
      setSelectedAttackerUid(null);
    }
  };

  const onEnemyMinionClick = (uid: number, isTaunt: boolean) => {
    if (!isMyTurn) return;
    if (pendingSpellUid && pendingSpellDef && (pendingSpellDef.spellEffect === 'dmg3_any' || pendingSpellDef.spellEffect === 'dmg5_enemy')) {
      setState((prev) => playMcCard(prev, 0, pendingSpellUid, { type: 'enemy_minion', uid }));
      setPendingSpellUid(null);
      return;
    }
    if (selectedAttackerUid && (!aiHasTaunt || isTaunt)) {
      setState((prev) => attackWithMinion(prev, 0, selectedAttackerUid, { type: 'enemy_minion', uid }));
      setSelectedAttackerUid(null);
    }
  };

  const onAllyMinionClick = (uid: number, canAttack: boolean) => {
    if (!isMyTurn) return;
    if (pendingSpellUid && pendingSpellDef?.spellEffect === 'buff_ally_2_2') {
      setState((prev) => playMcCard(prev, 0, pendingSpellUid, { type: 'ally_minion', uid }));
      setPendingSpellUid(null);
      return;
    }
    if (canAttack) {
      setPendingSpellUid(null);
      setSelectedAttackerUid((cur) => (cur === uid ? null : uid));
    }
  };

  const dark = theme.kind === 'dark';
  const panelStyle: CSSProperties = {
    background: dark ? '#1d2431' : '#fffdf9',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 10,
    boxSizing: 'border-box',
  };

  return (
    <Page
      title="炉石传说"
      width="wide"
      lang="zh-Hans"
      summary="1v1 原创随从与法术对战：三套流派预组，每回合涨法力，支持嘲讽、冲锋、圣盾、战吼与亡语机制。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。双方 25 血，每回合涨 1 颗法力水晶（上限 10）。点击己方绿框随从后再点敌方随从或敌方英雄攻击；有【嘲讽】时必须先击破嘲讽。进度保存在本机。
          </Text>
        }
        hudStats={
          <span>
            第 {state.round} 回合 · 我方 {human.hp}血 / {human.mana}费 · 敌方 {ai.hp}血
          </span>
        }
        hudActions={
          <Button variant="quiet" onClick={() => startDeck(human.deckId)} label="重开" />
        }
      >
        <div
          style={{
            background: dark ? '#121821' : '#eceff4',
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
          {/* 流派选择 */}
          <div style={{ ...panelStyle, display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <strong style={{ fontSize: 12 }}>切换预组：</strong>
            {(['aggro', 'arcane', 'guardian'] as McDeckId[]).map((id) => (
              <Button
                key={id}
                variant={human.deckId === id ? 'primary' : 'quiet'}
                onClick={() => startDeck(id)}
               label={MC_DECK_META[id].name} />
            ))}
          </div>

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
              <strong>{state.winner === 0 ? '对决胜利！你击破了敌方英雄！' : '惜败，换套节奏或流派再来！'}</strong>
              <Button variant="primary" onClick={() => startDeck(human.deckId)} label="再来一局" />
            </div>
          ) : null}

          {/* 敌方英雄与战场 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div>
                <strong style={{ fontSize: 14 }}>{ai.name}</strong>
                <span style={{ fontSize: 12, color: theme.text.secondary, marginLeft: 8 }}>
                  血量 {ai.hp}/{ai.maxHp} · 法力 {ai.mana}/{ai.maxMana} · 手牌 {ai.hand.length}
                </span>
              </div>
              <Button
                variant={
                  (selectedAttackerUid && !aiHasTaunt) ||
                  (pendingSpellDef && (pendingSpellDef.spellEffect === 'dmg3_any' || pendingSpellDef.spellEffect === 'dmg5_enemy'))
                    ? 'primary'
                    : 'quiet'
                }
                disabled={
                  !isMyTurn ||
                  !(
                    (selectedAttackerUid && !aiHasTaunt) ||
                    (pendingSpellDef && (pendingSpellDef.spellEffect === 'dmg3_any' || pendingSpellDef.spellEffect === 'dmg5_enemy'))
                  )
                }
                onClick={onEnemyHeroClick}
               label="直击敌方英雄" />
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 74 }}>
              {ai.board.length === 0 ? (
                <span style={{ fontSize: 12, color: theme.text.tertiary }}>敌方战场暂无随从</span>
              ) : (
                ai.board.map((m) => {
                  const canHit =
                    (selectedAttackerUid !== null && (!aiHasTaunt || m.taunt)) ||
                    Boolean(pendingSpellDef && (pendingSpellDef.spellEffect === 'dmg3_any' || pendingSpellDef.spellEffect === 'dmg5_enemy'));
                  return (
                    <button
                      key={m.uid}
                      type="button"
                      disabled={!canHit}
                      onClick={() => onEnemyMinionClick(m.uid, m.taunt)}
                      style={{
                        width: 102,
                        padding: 6,
                        borderRadius: 8,
                        border: `2px solid ${canHit ? theme.text.danger : m.taunt ? theme.text.warning : theme.border.default}`,
                        background: dark ? '#2a2433' : '#fff5f5',
                        color: theme.text.primary,
                        cursor: canHit ? 'pointer' : 'default',
                        textAlign: 'left',
                        boxSizing: 'border-box',
                      }}
                    >
                      <strong style={{ fontSize: 12, display: 'block' }}>{m.name}</strong>
                      <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>
                        攻 {m.atk} / 血 {m.hp}
                      </div>
                      <div style={{ fontSize: 10, color: theme.text.secondary }}>
                        {[m.taunt ? '嘲讽' : null, m.shield ? '圣盾' : null, m.deathrattle ? '亡语' : null]
                          .filter(Boolean)
                          .join('·') || '随从'}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* 我方战场 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>
                我方战场（{human.board.length}/5） · 血量 {human.hp}/{human.maxHp} · 法力 {human.mana}/{human.maxMana}
              </strong>
              <Button
                variant="primary"
                disabled={!isMyTurn}
                onClick={() => {
                  setSelectedAttackerUid(null);
                  setPendingSpellUid(null);
                  setState((prev) => endMcTurn(prev));
                }}
               label={isMyTurn ? '结束回合' : '电脑思考中...'} />
            </div>

            {selectedAttackerUid ? (
              <div style={{ fontSize: 12, color: theme.text.accent }}>
                已选定攻击随从，请点击敌方随从{aiHasTaunt ? '（须优先攻击嘲讽）' : '或「直击敌方英雄」'}。
              </div>
            ) : null}
            {pendingSpellDef ? (
              <div style={{ fontSize: 12, color: theme.text.accent }}>
                正在施放【{pendingSpellDef.name}】：请点击目标
                {pendingSpellDef.spellEffect === 'buff_ally_2_2' ? '（一名己方随从）' : '（敌方随从或敌方英雄）'}。
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', minHeight: 74 }}>
              {human.board.length === 0 ? (
                <span style={{ fontSize: 12, color: theme.text.tertiary }}>点击下方手牌召唤随从上场</span>
              ) : (
                human.board.map((m) => {
                  const sel = selectedAttackerUid === m.uid;
                  const buffTarget = pendingSpellDef?.spellEffect === 'buff_ally_2_2';
                  const active = isMyTurn && (m.canAttack || buffTarget);
                  return (
                    <button
                      key={m.uid}
                      type="button"
                      disabled={!active}
                      onClick={() => onAllyMinionClick(m.uid, m.canAttack)}
                      style={{
                        width: 102,
                        padding: 6,
                        borderRadius: 8,
                        border: `2px solid ${sel ? theme.fill.accent : active ? theme.text.success : theme.border.default}`,
                        background: sel ? theme.fill.accentSubtle : dark ? '#22312a' : '#f3fbf6',
                        color: theme.text.primary,
                        cursor: active ? 'pointer' : 'default',
                        textAlign: 'left',
                        boxSizing: 'border-box',
                      }}
                    >
                      <strong style={{ fontSize: 12, display: 'block' }}>{m.name}</strong>
                      <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>
                        攻 {m.atk} / 血 {m.hp}
                      </div>
                      <div style={{ fontSize: 10, color: theme.text.secondary }}>
                        {[m.canAttack ? '可攻击' : '休整', m.taunt ? '嘲讽' : null, m.shield ? '圣盾' : null]
                          .filter(Boolean)
                          .join('·')}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* 我方手牌 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <strong style={{ fontSize: 12 }}>我方手牌（牌库余 {human.deck.length}）</strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {human.hand.map((inst) => {
                const def = MC_CARDS[inst.defId];
                const canPlay =
                  isMyTurn &&
                  def.cost <= human.mana &&
                  (def.type === 'spell'
                    ? def.spellEffect !== 'buff_ally_2_2' || human.board.length > 0
                    : human.board.length < 5);
                const sel = pendingSpellUid === inst.uid;
                return (
                  <button
                    key={inst.uid}
                    type="button"
                    disabled={!canPlay}
                    onClick={() => onHandCardClick(inst.uid, inst.defId)}
                    style={{
                      width: 108,
                      minHeight: 96,
                      padding: 6,
                      borderRadius: 8,
                      border: `1.5px solid ${sel ? theme.fill.accent : canPlay ? theme.border.default : theme.border.subtle}`,
                      background: sel ? theme.fill.accentSubtle : dark ? '#263040' : '#ffffff',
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
                      <span style={{ fontWeight: 700, color: theme.text.accent }}>{def.cost} 费</span>
                      <span>{def.type === 'minion' ? `${def.atk}/${def.hp}` : '法术'}</span>
                    </div>
                    <strong style={{ fontSize: 12 }}>{def.name}</strong>
                    <span style={{ fontSize: 10, color: theme.text.secondary, lineHeight: 1.25 }}>{def.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 战报 */}
          <div style={{ ...panelStyle, maxHeight: 110, overflowY: 'auto' }}>
            {state.log.slice(0, 7).map((line, i) => (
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
