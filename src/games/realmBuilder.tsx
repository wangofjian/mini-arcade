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
  RB_CARDS,
  RB_SUPPLY_ORDER,
  buyRbCard,
  countEmptyPiles,
  countPlayerVp,
  createRbMatch,
  endRbTurn,
  loadRbState,
  playAllTreasures,
  playRbCard,
  resolveChapelTrash,
  resolveWorkshopGain,
  runAiRbTurn,
  saveRbState,
  type RbState,
} from '../rules/realmBuilder';

export default function RealmBuilder() {
  const theme = useGrokTheme();
  const [state, setState] = useState<RbState>(() => loadRbState() ?? createRbMatch());

  useEffect(() => {
    saveRbState(state);
  }, [state]);

  useEffect(() => {
    if (state.phase !== 'play' || state.turn !== 1) return;
    const timer = window.setTimeout(() => {
      setState((prev) => runAiRbTurn(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [state]);

  const human = state.players[0];
  const ai = state.players[1];
  const isMyTurn = state.phase === 'play' && state.turn === 0;
  const myVp = countPlayerVp(human);
  const aiVp = countPlayerVp(ai);

  const dark = theme.kind === 'dark';
  const panelStyle: CSSProperties = {
    background: dark ? '#1d2430' : '#fffdf8',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 10,
    boxSizing: 'border-box',
  };

  return (
    <Page
      title="皇舆争霸"
      width="wide"
      lang="zh-Hans"
      summary="原创公共市场牌库构筑（你 vs 电脑）：初始 7 铜币 + 3 庄园，从公共供应区购买财宝、8 种行动牌与王冠分数牌，算循环竞速抢分。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。每回合 1 行动 1 购买，先打行动牌连招，再一键打财宝购买供应区卡牌；王冠卖空或任意 3 堆卖空即结束比总分。进度保存在本机。
          </Text>
        }
        hudStats={
          <span>
            第 {state.round} 轮 · 你 {myVp}分 vs 电脑 {aiVp}分 · 王冠余 {state.supply.crown}
          </span>
        }
        hudActions={
          <Button variant="quiet" onClick={() => setState(createRbMatch())} label="重开" />
        }
      >
        <div
          style={{
            background: dark ? '#131821' : '#f2efe8',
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
          {/* 终局提示 */}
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
              <strong>
                终局！你 {myVp} 分 vs 电脑 {aiVp} 分 ——{' '}
                {state.winner === 0 ? '你赢得领地竞速！' : state.winner === 1 ? '电脑险胜，再来一局！' : '双方平局！'}
              </strong>
              <Button variant="primary" onClick={() => setState(createRbMatch())} label="再来一局" />
            </div>
          ) : null}

          {/* 状态总览 */}
          <div style={{ ...panelStyle, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, fontSize: 12 }}>
            <span>
              <strong>你 {myVp} 分</strong>（抽牌 {human.drawPile.length} · 弃牌 {human.discardPile.length}）
            </span>
            <span>
              <strong>电脑 {aiVp} 分</strong> · 已空堆 {countEmptyPiles(state.supply)}/3 · 王冠余 {state.supply.crown}
            </span>
          </div>

          {/* 特殊动作提示：作坊 / 礼拜堂 */}
          {state.pending?.type === 'workshop' ? (
            <div style={{ ...panelStyle, borderColor: theme.text.warning, background: theme.fill.warningSubtle, fontSize: 12 }}>
              <strong>【作坊】</strong>请点击下方供应区任意 1 张费用 ≤ 4 且有库存的牌免费获得。
            </div>
          ) : null}
          {state.pending?.type === 'chapel' ? (
            <div
              style={{
                ...panelStyle,
                borderColor: theme.text.warning,
                background: theme.fill.warningSubtle,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 6,
                fontSize: 12,
              }}
            >
              <strong>【礼拜堂】点击手牌永久删除（还可删 {state.pending.left} 张）</strong>
              <Button variant="quiet" onClick={() => setState((prev) => resolveChapelTrash(prev, null))} label="完成删牌" />
            </div>
          ) : null}

          {/* 公共供应区 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <strong style={{ fontSize: 13 }}>公共供应区（点击购买）</strong>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))', gap: 6 }}>
              {RB_SUPPLY_ORDER.map((id) => {
                const def = RB_CARDS[id];
                const left = state.supply[id] ?? 0;
                const workshopPick = state.pending?.type === 'workshop' && def.cost <= 4 && left > 0;
                const canBuy =
                  isMyTurn &&
                  !state.pending &&
                  state.buys > 0 &&
                  state.coins >= def.cost &&
                  left > 0;
                const clickable = workshopPick || canBuy;
                const kindColor =
                  def.kind === 'treasure'
                    ? '#c28a1d'
                    : def.kind === 'victory'
                      ? '#2f855a'
                      : theme.text.accent;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!clickable}
                    onClick={() =>
                      setState((prev) =>
                        workshopPick ? resolveWorkshopGain(prev, id) : buyRbCard(prev, id),
                      )
                    }
                    style={{
                      padding: 6,
                      borderRadius: 8,
                      border: `1.5px solid ${clickable ? kindColor : theme.border.subtle}`,
                      background: dark ? '#252e3d' : '#ffffff',
                      color: theme.text.primary,
                      opacity: left === 0 ? 0.35 : clickable ? 1 : 0.65,
                      cursor: clickable ? 'pointer' : 'not-allowed',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 2,
                      boxSizing: 'border-box',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span style={{ color: kindColor, fontWeight: 700 }}>{def.cost} 币</span>
                      <span style={{ color: theme.text.tertiary }}>余 {left}</span>
                    </div>
                    <strong style={{ fontSize: 12 }}>{def.name}</strong>
                    <span style={{ fontSize: 10, color: theme.text.secondary, lineHeight: 1.2 }}>{def.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 本回合资源与手牌 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>
                行动 {state.actions} · 购买 {state.buys} · 金币 {state.coins}
              </strong>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <Button
                  variant="quiet"
                  disabled={!isMyTurn || Boolean(state.pending) || !human.hand.some((id) => RB_CARDS[id].kind === 'treasure')}
                  onClick={() => setState((prev) => playAllTreasures(prev))}
                 label="打出全部财宝" />
                <Button
                  variant="primary"
                  disabled={!isMyTurn}
                  onClick={() => setState((prev) => endRbTurn(prev))}
                 label={isMyTurn ? '结束回合' : '电脑行动中...'} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {human.hand.map((id, idx) => {
                const def = RB_CARDS[id];
                const chapelMode = state.pending?.type === 'chapel';
                const playable =
                  chapelMode ||
                  (isMyTurn &&
                    !state.pending &&
                    (def.kind === 'treasure' || (def.kind === 'action' && state.actions > 0)));
                return (
                  <button
                    key={id + idx}
                    type="button"
                    disabled={!playable}
                    onClick={() =>
                      setState((prev) =>
                        chapelMode ? resolveChapelTrash(prev, idx) : playRbCard(prev, idx),
                      )
                    }
                    style={{
                      width: 96,
                      minHeight: 74,
                      padding: 6,
                      borderRadius: 8,
                      border: `1.5px solid ${chapelMode ? theme.text.danger : playable ? theme.fill.accent : theme.border.subtle}`,
                      background: dark ? '#263040' : '#ffffff',
                      color: theme.text.primary,
                      opacity: playable ? 1 : 0.5,
                      cursor: playable ? 'pointer' : 'not-allowed',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      boxSizing: 'border-box',
                    }}
                  >
                    <strong style={{ fontSize: 12 }}>{def.name}</strong>
                    <span style={{ fontSize: 10, color: theme.text.secondary, lineHeight: 1.2 }}>{def.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ ...panelStyle, maxHeight: 100, overflowY: 'auto' }}>
            {state.log.slice(0, 6).map((line, i) => (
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
