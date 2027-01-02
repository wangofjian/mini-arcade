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
  LF_CARDS,
  canPlaceInLane,
  computeLanePower,
  createLfMatch,
  endLfTurn,
  loadLfState,
  playLfCard,
  saveLfState,
  type LfState,
} from '../rules/laneFront';

export default function LaneFront() {
  const theme = useGrokTheme();
  const [state, setState] = useState<LfState>(() => loadLfState() ?? createLfMatch());
  const [selectedUid, setSelectedUid] = useState<number | null>(null);

  useEffect(() => {
    saveLfState(state);
  }, [state]);

  const restart = () => {
    setSelectedUid(null);
    setState(createLfMatch());
  };

  const selectedHand = state.playerHand.find((c) => c.uid === selectedUid) ?? null;
  const selectedDef = selectedHand ? LF_CARDS[selectedHand.defId] : null;

  const onLaneClick = (laneIdx: number) => {
    if (!selectedHand || !selectedDef || state.phase !== 'play') return;
    if (selectedDef.cost > state.energy || !canPlaceInLane(state, laneIdx, 'player')) return;
    setState((prev) => playLfCard(prev, selectedHand.uid, laneIdx));
    setSelectedUid(null);
  };

  const dark = theme.kind === 'dark';
  const panelStyle: CSSProperties = {
    background: dark ? '#1d2531' : '#fffdf9',
    border: `1px solid ${theme.border.default}`,
    borderRadius: 10,
    padding: 8,
    boxSizing: 'border-box',
  };

  return (
    <Page
      title="漫威终极逆转"
      width="wide"
      lang="zh-Hans"
      summary="六回合三条战线战力博弈：前 3 回合依次揭示地形规则，12 张原创策略卡含揭示与持续光环，赢下至少两条战线取胜。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。共 6 回合，能量随回合从 1 涨到 6；先点击手牌，再点击三条战线之一部署（每线最多 4 张）。6 回合后占领至少两条战线即胜，平线比总战力。进度保存在本机。
          </Text>
        }
        hudStats={
          <span>
            第 {state.turn}/{state.maxTurns} 回合 · 能量 {state.energy}/{state.maxEnergy}
          </span>
        }
        hudActions={
          <Button variant="quiet" onClick={restart} label="新开一局" />
        }
      >
        <div
          style={{
            background: dark ? '#121821' : '#edf1f6',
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
          {/* 终局横幅 */}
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
                {state.winner === 'player'
                  ? '三线博弈获胜！'
                  : state.winner === 'ai'
                    ? '对手占领更多战线，再战一局！'
                    : '双方战平！'}
              </strong>
              <Button variant="primary" onClick={restart} label="再来一局" />
            </div>
          ) : null}

          {/* 三条战线 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
            {state.lanes.map((lane) => {
              const pPow = computeLanePower(state, lane.index, 'player');
              const aPow = computeLanePower(state, lane.index, 'ai');
              const canDrop =
                state.phase === 'play' &&
                Boolean(selectedDef && selectedDef.cost <= state.energy && canPlaceInLane(state, lane.index, 'player'));
              return (
                <div
                  key={lane.index}
                  style={{
                    ...panelStyle,
                    borderColor: canDrop ? theme.fill.accent : theme.border.default,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    minWidth: 0,
                  }}
                >
                  {/* 敌方战力与卡牌 */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: theme.text.secondary }}>敌方</span>
                    <strong style={{ color: aPow > pPow ? theme.text.danger : theme.text.primary }}>{aPow}</strong>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minHeight: 54 }}>
                    {lane.aiCards.map((c) => (
                      <div
                        key={c.uid}
                        style={{
                          fontSize: 10,
                          padding: '2px 4px',
                          borderRadius: 4,
                          background: dark ? '#34262b' : '#fdecec',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.name} ({c.basePower + c.bonusPower})
                      </div>
                    ))}
                  </div>

                  {/* 地形区 */}
                  <div
                    style={{
                      padding: 6,
                      borderRadius: 6,
                      background: lane.revealed ? theme.fill.accentSubtle : theme.fill.secondary,
                      textAlign: 'center',
                    }}
                  >
                    <strong style={{ fontSize: 11, display: 'block' }}>
                      {lane.revealed ? lane.terrain.name : `第 ${lane.index + 1} 回合揭示`}
                    </strong>
                    <span style={{ fontSize: 10, color: theme.text.secondary, lineHeight: 1.2, display: 'block', marginTop: 2 }}>
                      {lane.revealed ? lane.terrain.desc : '未知地形'}
                    </span>
                  </div>

                  {/* 我方卡牌与战力 */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, minHeight: 54 }}>
                    {lane.playerCards.map((c) => (
                      <div
                        key={c.uid}
                        style={{
                          fontSize: 10,
                          padding: '2px 4px',
                          borderRadius: 4,
                          background: dark ? '#20332b' : '#e8f7ef',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {c.name} ({c.basePower + c.bonusPower})
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                    <span style={{ color: theme.text.secondary }}>我方 ({lane.playerCards.length}/4)</span>
                    <strong style={{ color: pPow > aPow ? theme.text.success : theme.text.primary }}>{pPow}</strong>
                  </div>

                  <Button
                    variant={canDrop ? 'primary' : 'quiet'}
                    disabled={!canDrop}
                    onClick={() => onLaneClick(lane.index)}
                   label={`${canDrop ? '部署到此' : `战线 ${lane.index + 1}`}`} />
                </div>
              );
            })}
          </div>

          {/* 手牌与结束回合 */}
          <div style={{ ...panelStyle, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 13 }}>
                第 {state.turn}/{state.maxTurns} 回合 · 能量 {state.energy}/{state.maxEnergy}
              </strong>
              <Button
                variant="primary"
                disabled={state.phase !== 'play'}
                onClick={() => {
                  setSelectedUid(null);
                  setState((prev) => endLfTurn(prev));
                }}
               label={state.turn >= state.maxTurns ? '结算终局' : '结束回合'} />
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {state.playerHand.map((inst) => {
                const def = LF_CARDS[inst.defId];
                const affordable = state.phase === 'play' && def.cost <= state.energy;
                const sel = selectedUid === inst.uid;
                return (
                  <button
                    key={inst.uid}
                    type="button"
                    disabled={!affordable}
                    onClick={() => setSelectedUid((cur) => (cur === inst.uid ? null : inst.uid))}
                    style={{
                      width: 108,
                      minHeight: 92,
                      padding: 6,
                      borderRadius: 8,
                      border: `1.5px solid ${sel ? theme.fill.accent : affordable ? theme.border.default : theme.border.subtle}`,
                      background: sel ? theme.fill.accentSubtle : dark ? '#263040' : '#ffffff',
                      color: theme.text.primary,
                      opacity: affordable ? 1 : 0.45,
                      cursor: affordable ? 'pointer' : 'not-allowed',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      textAlign: 'left',
                      boxSizing: 'border-box',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                      <span style={{ color: theme.text.accent, fontWeight: 700 }}>{def.cost} 费</span>
                      <span style={{ fontWeight: 700 }}>战力 {def.power}</span>
                    </div>
                    <strong style={{ fontSize: 12 }}>{def.name}</strong>
                    <span style={{ fontSize: 10, color: theme.text.secondary, lineHeight: 1.25 }}>{def.desc}</span>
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
