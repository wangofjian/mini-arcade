import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  HEX_SETTLERS_SAVE_KEY,
  HS_COSTS,
  HS_LONGEST_ROAD_MIN,
  HS_RESOURCES,
  HS_RES_INFO,
  HS_TARGET_VP,
  HS_TOPOLOGY,
  aiStepHexSettlers,
  bankTrade,
  buildRoad,
  buildSettlement,
  computeLongestRoadForPlayer,
  createHexSettlers,
  endHexTurn,
  getHexSettlersHint,
  hasResources,
  legalBuildRoads,
  legalBuildSettlements,
  legalSetupRoads,
  legalSetupSettlements,
  legalUpgradeCities,
  moveRobber,
  placeSetupRoad,
  placeSetupSettlement,
  playerVP,
  rollHexDice,
  upgradeCity,
  validateHexSettlersSave,
  buyDevCard,
  playDevCard,
  proposeHexTrade,
  resolveHexTrade,
  bankTradeRate,
  type HsMode,
  type HsResource,
  type HsState,
} from '../rules/hexSettlers';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';

type BuildTool = 'none' | 'road' | 'settlement' | 'city';

export default function HexSettlers() {
  const [restored] = useState<HsState | null>(() => readMatchSave(HEX_SETTLERS_SAVE_KEY, validateHexSettlersSave));
  const [s, setS] = useState<HsState>(() => restored ?? createHexSettlers('ai', 3, (Date.now() % 100000) + 31));
  const [tool, setTool] = useState<BuildTool>('none');
  const [tradeGive, setTradeGive] = useState<HsResource>('wood');
  const [tradeGet, setTradeGet] = useState<HsResource>('ore');
  const [hint, setHint] = useState<string | null>(null);
  const [showRestored, setShowRestored] = useState<boolean>(restored !== null);

  useEffect(() => {
    writeMatchSave(HEX_SETTLERS_SAVE_KEY, s);
  }, [s]);

  useEffect(() => {
    if (s.winner !== null) return;
    const p = s.players[s.turn];
    if (!p?.ai) return;
    const t = window.setTimeout(() => setS((prev) => aiStepHexSettlers(prev)), 420);
    return () => window.clearTimeout(t);
  }, [s]);

  const restart = (mode: HsMode = s.mode, count: number = s.players.length) => {
    setTool('none');
    setHint(null);
    setShowRestored(false);
    setS(createHexSettlers(mode, count, (Date.now() % 1000000) + 41));
  };

  const me = s.players[s.turn];
  const isHumanTurn = s.winner === null && !me.ai;

  const activeVertices = new Set<number>(
    !isHumanTurn
      ? []
      : s.phase === 'setup_settlement'
        ? legalSetupSettlements(s)
        : s.phase === 'action' && tool === 'settlement' && hasResources(me.resources, HS_COSTS.settlement)
          ? legalBuildSettlements(s, me.id)
          : s.phase === 'action' && tool === 'city' && hasResources(me.resources, HS_COSTS.city)
            ? legalUpgradeCities(s, me.id)
            : [],
  );

  const activeEdges = new Set<number>(
    !isHumanTurn
      ? []
      : s.phase === 'setup_road'
        ? legalSetupRoads(s)
        : s.phase === 'action' && tool === 'road' && hasResources(me.resources, HS_COSTS.road)
          ? legalBuildRoads(s, me.id)
          : [],
  );

  const canRobberTap = isHumanTurn && s.phase === 'robber';

  const onVertexClick = (vid: number) => {
    if (!activeVertices.has(vid)) return;
    setHint(null);
    if (s.phase === 'setup_settlement') {
      setS((prev) => placeSetupSettlement(prev, vid));
    } else if (s.phase === 'action' && tool === 'settlement') {
      setS((prev) => buildSettlement(prev, vid));
      setTool('none');
    } else if (s.phase === 'action' && tool === 'city') {
      setS((prev) => upgradeCity(prev, vid));
      setTool('none');
    }
  };

  const onEdgeClick = (eid: number) => {
    if (!activeEdges.has(eid)) return;
    setHint(null);
    if (s.phase === 'setup_road') {
      setS((prev) => placeSetupRoad(prev, eid));
    } else if (s.phase === 'action' && tool === 'road') {
      setS((prev) => buildRoad(prev, eid));
      setTool('none');
    }
  };

  const onHexClick = (hid: number) => {
    if (!canRobberTap || hid === s.robberHex) return;
    setHint(null);
    setS((prev) => moveRobber(prev, hid));
  };

  const controls = (
    <>
      <Select
        label="模式"
        value={s.mode}
        onChange={(v: string) => restart(v as HsMode, s.players.length)}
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
      <Button label="提示" onClick={() => setHint(getHexSettlersHint(s))} />
      <Button label="新局" onClick={() => restart()} />
    </>
  );

  const canBuildRoad = hasResources(me.resources, HS_COSTS.road) && legalBuildRoads(s, me.id).length > 0;
  const canBuildSettle = hasResources(me.resources, HS_COSTS.settlement) && legalBuildSettlements(s, me.id).length > 0;
  const canUpgradeCity = hasResources(me.resources, HS_COSTS.city) && legalUpgradeCities(s, me.id).length > 0;
  const canTrade = me.resources[tradeGive] >= 4 && tradeGive !== tradeGet;

  return (
    <Page
      title="六角拓荒"
      width="wide"
      lang="zh-Hans"
      summary="7 块六角岛屿资源拓荒：掷双骰产资源、修路建村升城、争最长道路，率先达 8 分获胜。"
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
            第 {s.round} 轮 · {s.winner !== null ? '已结束' : `轮到 ${me.name}`}
            {s.lastDice ? ` · 骰点 ${s.lastDice[0]}+${s.lastDice[1]}=${s.lastDice[0] + s.lastDice[1]}` : ''}
          </span>
        }
      >
        <div style={{ maxWidth: 460, width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 4px' }}>
          {showRestored ? (
            <div style={{ fontSize: 12, color: '#2563eb', marginBottom: 6 }}>
              已从本机恢复上次对局进度。
            </div>
          ) : null}

          {/* 六角岛屿 SVG */}
          <svg
            viewBox="0 0 360 340"
            style={{ width: '100%', height: 'auto', display: 'block', background: '#dbeafe', borderRadius: 12, border: '1px solid #93c5fd' }}
            aria-label="六角拓荒岛屿棋盘"
          >
            {/* 7 块六角地形 */}
            {s.hexes.map((hex) => {
              const info = HS_RES_INFO[hex.terrain];
              const pts = hex.points.map(([x, y]) => `${x},${y}`).join(' ');
              const hasRobber = s.robberHex === hex.id;
              const isRobberTarget = canRobberTap && !hasRobber;
              return (
                <g
                  key={hex.id}
                  onClick={() => onHexClick(hex.id)}
                  style={{ cursor: isRobberTarget ? 'pointer' : 'default' }}
                >
                  <polygon
                    points={pts}
                    fill={info.fill}
                    stroke={isRobberTarget ? '#facc15' : info.stroke}
                    strokeWidth={isRobberTarget ? 3 : 2}
                  />
                  <text x={hex.cx} y={hex.cy - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">
                    {info.name}
                  </text>
                  {hex.number !== null ? (
                    <g>
                      <circle cx={hex.cx} cy={hex.cy + 10} r={13} fill="#fefce8" stroke="#78350f" strokeWidth={1.2} />
                      <text
                        x={hex.cx}
                        y={hex.cy + 15}
                        textAnchor="middle"
                        fontSize="13"
                        fontWeight="800"
                        fill={hex.number === 6 || hex.number === 8 ? '#dc2626' : '#1e293b'}
                      >
                        {hex.number}
                      </text>
                    </g>
                  ) : null}
                  {hasRobber ? (
                    <g>
                      <circle cx={hex.cx + 22} cy={hex.cy + 10} r={9} fill="#1e293b" stroke="#f8fafc" strokeWidth={1.5} />
                      <text x={hex.cx + 22} y={hex.cy + 13.5} textAnchor="middle" fontSize="10" fill="#fde047" fontWeight="700">盗</text>
                    </g>
                  ) : null}
                </g>
              );
            })}

            {/* 30 条边（道路与可点热区） */}
            {HS_TOPOLOGY.edges.map((e) => {
              const v1 = HS_TOPOLOGY.vertices[e.v1];
              const v2 = HS_TOPOLOGY.vertices[e.v2];
              const owner = s.roads[e.id];
              const selectable = activeEdges.has(e.id);
              return (
                <g key={e.id} onClick={() => onEdgeClick(e.id)} style={{ cursor: selectable ? 'pointer' : 'default' }}>
                  {owner !== undefined ? (
                    <line
                      x1={v1.x}
                      y1={v1.y}
                      x2={v2.x}
                      y2={v2.y}
                      stroke={s.players[owner].color}
                      strokeWidth={6}
                      strokeLinecap="round"
                    />
                  ) : selectable ? (
                    <line
                      x1={v1.x}
                      y1={v1.y}
                      x2={v2.x}
                      y2={v2.y}
                      stroke="#facc15"
                      strokeWidth={6}
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                    />
                  ) : null}
                  {selectable ? (
                    <line x1={v1.x} y1={v1.y} x2={v2.x} y2={v2.y} stroke="transparent" strokeWidth={16} />
                  ) : null}
                </g>
              );
            })}

            {/* 24 个顶点（村落/城镇与可点热区） */}
            {HS_TOPOLOGY.vertices.map((v) => {
              const b = s.buildings[v.id];
              const selectable = activeVertices.has(v.id);
              return (
                <g key={v.id} onClick={() => onVertexClick(v.id)} style={{ cursor: selectable ? 'pointer' : 'default' }}>
                  {b ? (
                    b.level === 2 ? (
                      <g>
                        <rect
                          x={v.x - 10}
                          y={v.y - 10}
                          width={20}
                          height={20}
                          rx={4}
                          fill={s.players[b.owner].color}
                          stroke={selectable ? '#facc15' : '#ffffff'}
                          strokeWidth={2.2}
                        />
                        <text x={v.x} y={v.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill="#ffffff">城</text>
                      </g>
                    ) : (
                      <g>
                        <circle
                          cx={v.x}
                          cy={v.y}
                          r={9}
                          fill={s.players[b.owner].color}
                          stroke={selectable ? '#facc15' : '#ffffff'}
                          strokeWidth={2.2}
                        />
                        <text x={v.x} y={v.y + 3.5} textAnchor="middle" fontSize="10" fontWeight="800" fill="#ffffff">村</text>
                      </g>
                    )
                  ) : selectable ? (
                    <circle cx={v.x} cy={v.y} r={8.5} fill="#fef08a" stroke="#ca8a04" strokeWidth={2} />
                  ) : null}
                  {selectable ? <circle cx={v.x} cy={v.y} r={15} fill="transparent" /> : null}
                </g>
              );
            })}
          </svg>

          {/* 操作区 */}
          <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
            {s.winner !== null ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ color: '#15803d', fontSize: 15 }}>🏆 {s.winReason}</strong>
                <Button label="再来一局" onClick={() => restart()} />
              </div>
            ) : !isHumanTurn ? (
              <div style={{ fontSize: 13, color: '#475569' }}>⏳ {me.name} 正在思考行动…</div>
            ) : s.phase === 'setup_settlement' ? (
              <div style={{ fontSize: 13, fontWeight: 600, color: '#1e3a8a' }}>
                开局阶段：请 {me.name} 点击棋盘上亮起的黄色顶点，放置免费村落。
              </div>
            ) : s.phase === 'setup_road' ? (
              <div style={{ fontSize: 13, fontWeight: 600, color: '#1e3a8a' }}>
                开局阶段：请 {me.name} 点击刚建村落旁的黄色虚线边，修建免费道路。
              </div>
            ) : s.phase === 'roll' ? (
              <Button label={`🎲 ${me.name} 掷双骰产资源`} onClick={() => { setHint(null); setS((prev) => rollHexDice(prev)); }} />
            ) : s.phase === 'robber' ? (
              <div style={{ fontSize: 13, fontWeight: 600, color: '#9a3412' }}>
                掷出 7 点！请 {me.name} 点击任意其他六角地块移动强盗（自动顺走相邻对手 1 张资源）。
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  <Button
                    label={tool === 'road' ? '取消建路' : '建路（木+砖）'}
                    disabled={!canBuildRoad && tool !== 'road'}
                    onClick={() => setTool((t) => (t === 'road' ? 'none' : 'road'))}
                  />
                  <Button
                    label={tool === 'settlement' ? '取消建村' : '建村（木砖羊麦）'}
                    disabled={!canBuildSettle && tool !== 'settlement'}
                    onClick={() => setTool((t) => (t === 'settlement' ? 'none' : 'settlement'))}
                  />
                  <Button
                    label={tool === 'city' ? '取消升城' : '升城（2麦3矿）'}
                    disabled={!canUpgradeCity && tool !== 'city'}
                    onClick={() => setTool((t) => (t === 'city' ? 'none' : 'city'))}
                  />
                  <Button label="购买发展卡" onClick={() => setS((prev) => buyDevCard(prev))} />
                  <Button label="打出骑士" onClick={() => setS((prev) => playDevCard(prev, 'knight'))} />
                  <Button label="打出丰收年" onClick={() => setS((prev) => playDevCard(prev, 'plenty'))} />
                  <Button label="向下家交易1木换1麦" onClick={() => setS((prev) => proposeHexTrade(prev, (prev.turn + 1) % prev.players.length, { wood: 1 }, { wheat: 1 }))} />
                  <Button
                    label="结束回合"
                    onClick={() => {
                      setTool('none');
                      setHint(null);
                      setS((prev) => endHexTurn(prev));
                    }}
                  />
                </div>
                {tool !== 'none' ? (
                  <div style={{ fontSize: 12, color: '#2563eb', fontWeight: 600 }}>
                    {tool === 'road' ? '请点击棋盘上亮起的黄色虚线边建路。' : tool === 'settlement' ? '请点击棋盘上亮起的黄色顶点建村。' : '请点击自己亮起金边的村落升级为城镇。'}
                  </div>
                ) : null}
                {/* 银行 4:1 兑换 */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', paddingTop: 6, borderTop: '1px dashed #cbd5e1', fontSize: 12 }}>
                  <span>银行兑换（含港口）：</span>
                  <Select
                    label="付出4份"
                    value={tradeGive}
                    onChange={(v: string) => setTradeGive(v as HsResource)}
                    options={HS_RESOURCES.map((r) => ({ value: r, label: `${HS_RES_INFO[r].short}(${me.resources[r]})` }))}
                  />
                  <Select
                    label="换取1份"
                    value={tradeGet}
                    onChange={(v: string) => setTradeGet(v as HsResource)}
                    options={HS_RESOURCES.map((r) => ({ value: r, label: HS_RES_INFO[r].short }))}
                  />
                  <Button
                    label="兑换"
                    disabled={!canTrade}
                    onClick={() => {
                      setHint(null);
                      setS((prev) => bankTrade(prev, tradeGive, tradeGet));
                    }}
                  />
                </div>
              </div>
            )}

            {hint ? (
              <div style={{ marginTop: 8, padding: '6px 8px', borderRadius: 6, background: '#fefce8', border: '1px solid #fde047', fontSize: 12, color: '#713f12' }}>
                💡 提示：{hint}
              </div>
            ) : null}
          </div>

          {/* 玩家资源与胜利分 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
            {s.players.map((pl) => {
              const active = s.turn === pl.id && s.winner === null;
              const vp = playerVP(s, pl.id);
              const roadLen = computeLongestRoadForPlayer(s, pl.id);
              const hasLongest = s.longestRoadHolder === pl.id;
              return (
                <div
                  key={pl.id}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 8,
                    border: active ? `2px solid ${pl.color}` : '1px solid #e2e8f0',
                    background: '#ffffff',
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontWeight: 700 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ width: 10, height: 10, borderRadius: '50%', background: pl.color, display: 'inline-block' }} />
                      {pl.name} {active ? '◀' : ''}
                    </span>
                    <span>
                      ⭐ {vp}/{HS_TARGET_VP} 分 · 最长路 {roadLen}{hasLongest ? ' 🏅' : ''}
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 4, fontSize: 11 }}>
                    {HS_RESOURCES.map((r) => (
                      <span
                        key={r}
                        style={{
                          padding: '1px 5px',
                          borderRadius: 4,
                          background: HS_RES_INFO[r].badge,
                          color: '#1e293b',
                        }}
                      >
                        {HS_RES_INFO[r].short}:{pl.resources[r]}
                      </span>
                    ))}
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
              1. 7 块六角岛屿（24 顶点、30 条边），开局蛇形每人免费放 2 村落 + 2 道路，第 2 座村落发相邻初始资源。<br />
              2. 回合先掷双骰：点数匹配且未被强盗占领的地块为相邻村落产 1 份、城镇产 2 份资源；掷出 7 点时手牌超过 7 张的玩家自动弃半，并移动强盗顺走相邻对手 1 张资源。<br />
              3. 建造费用：道路（1木+1砖）、村落（1木+1砖+1羊+1麦，需连自己道路且与已有建筑间隔一格）、城镇（2麦+3矿，升级己方村落）；支持银行 4:1 任意兑换。<br />
              4. 计分：村落 1 分、城镇 2 分、连续道路 ≥{HS_LONGEST_ROAD_MIN} 条夺得「最长道路」额外 +2 分；率先达到 {HS_TARGET_VP} 分即胜。
            </div>
          </details>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
