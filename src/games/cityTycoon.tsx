import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  CITY_TYCOON_SAVE_KEY,
  CT_DEFAULT_TARGET,
  CT_GROUP_COLOR,
  CT_JAIL_BAIL,
  CT_START_SALARY,
  CT_TILES,
  aiStepCityTycoon,
  createCityTycoon,
  getCityTycoonHint,
  playerNetWorth,
  bidAuction,
  mortgageProperty,
  proposeTrade,
  resolveDecision,
  resolveJailChoice,
  resolveTrade,
  rollAndMove,
  unmortgageProperty,
  validateCityTycoonSave,
  type CtMode,
  type CtState,
} from '../rules/cityTycoon';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';

/** 20 格在 6×6 环形棋盘上的 (col, row) 坐标（顺时针，0 在左上角）。 */
const RING_POS: readonly [number, number][] = [
  [0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0],
  [5, 1], [5, 2], [5, 3], [5, 4],
  [5, 5], [4, 5], [3, 5], [2, 5], [1, 5], [0, 5],
  [0, 4], [0, 3], [0, 2], [0, 1],
];

const CELL = 58;
const PAD = 6;
const BOARD_SIZE = PAD * 2 + CELL * 6; // 360

export default function CityTycoon() {
  const [restored] = useState<CtState | null>(() => readMatchSave(CITY_TYCOON_SAVE_KEY, validateCityTycoonSave));
  const [s, setS] = useState<CtState>(() => restored ?? createCityTycoon('ai', 3, CT_DEFAULT_TARGET, (Date.now() % 100000) + 7));
  const [hint, setHint] = useState<string | null>(null);
  const [showRestored, setShowRestored] = useState<boolean>(restored !== null);

  useEffect(() => {
    writeMatchSave(CITY_TYCOON_SAVE_KEY, s);
  }, [s]);

  useEffect(() => {
    if (s.winner !== null) return;
    const p = s.players[s.turn];
    if (!p?.ai) return;
    const delay = s.phase === 'roll' ? 480 : 420;
    const t = window.setTimeout(() => setS((prev) => aiStepCityTycoon(prev)), delay);
    return () => window.clearTimeout(t);
  }, [s]);

  const restart = (mode: CtMode = s.mode, count: number = s.players.length, target: number = s.targetWealth) => {
    setHint(null);
    setShowRestored(false);
    setS(createCityTycoon(mode, count, target, (Date.now() % 1000000) + 13));
  };

  const me = s.players[s.turn];
  const isHumanTurn = s.winner === null && !me.ai;
  const pendingTile = s.pending ? CT_TILES[s.pending.tileIndex] : null;

  const controls = (
    <>
      <Select
        label="模式"
        value={s.mode}
        onChange={(v: string) => restart(v as CtMode, s.players.length, s.targetWealth)}
        options={[
          { value: 'ai', label: '人对电脑' },
          { value: 'pass', label: '同机轮流' },
        ]}
      />
      <Select
        label="人数"
        value={String(s.players.length)}
        onChange={(v: string) => restart(s.mode, Number(v), s.targetWealth)}
        options={[2, 3, 4].map((n) => ({ value: String(n), label: `${n} 人` }))}
      />
      <Select
        label="赛制"
        value={String(s.targetWealth)}
        onChange={(v: string) => restart(s.mode, s.players.length, Number(v))}
        options={[
          { value: '2400', label: '短局 ¥2400' },
          { value: '3500', label: '标准 ¥3500' },
          { value: '0', label: '纯淘汰制' },
        ]}
      />
      <Button label="提示" onClick={() => setHint(getCityTycoonHint(s))} />
      <Button label="新局" onClick={() => restart()} />
    </>
  );

  return (
    <Page
      title="环城地产"
      width="wide"
      lang="zh-Hans"
      summary="20 格环形地产策略：掷双骰购地加盖、收租避险，资产达标或对手破产获胜。"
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
          </span>
        }
      >
        <div style={{ maxWidth: 460, width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '0 4px' }}>
          {showRestored ? (
            <div style={{ fontSize: 12, color: '#2563eb', marginBottom: 6 }}>
              已从本机恢复上次对局进度。
            </div>
          ) : null}

          {/* 20 格 SVG 环形棋盘 */}
          <svg
            viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
            style={{ width: '100%', height: 'auto', display: 'block', background: '#f8fafc', borderRadius: 10, border: '1px solid #cbd5e1' }}
            aria-label="环城地产棋盘"
          >
            {/* 中央信息面板 */}
            <rect x={PAD + CELL + 4} y={PAD + CELL + 4} width={CELL * 4 - 8} height={CELL * 4 - 8} rx={10} fill="#ffffff" stroke="#e2e8f0" />
            <text x={BOARD_SIZE / 2} y={108} textAnchor="middle" fontSize="14" fontWeight="700" fill="#0f172a">
              环城地产
            </text>
            <text x={BOARD_SIZE / 2} y={132} textAnchor="middle" fontSize="12" fill="#475569">
              {s.winner !== null ? s.winReason.slice(0, 18) : `第 ${s.round} 轮 · ${me.name} 行动`}
            </text>
            {s.lastDice ? (
              <g>
                <rect x={136} y={146} width={36} height={36} rx={7} fill="#eff6ff" stroke="#3b82f6" strokeWidth={1.5} />
                <text x={154} y={170} textAnchor="middle" fontSize="18" fontWeight="700" fill="#1d4ed8">{s.lastDice[0]}</text>
                <rect x={188} y={146} width={36} height={36} rx={7} fill="#eff6ff" stroke="#3b82f6" strokeWidth={1.5} />
                <text x={206} y={170} textAnchor="middle" fontSize="18" fontWeight="700" fill="#1d4ed8">{s.lastDice[1]}</text>
              </g>
            ) : (
              <text x={BOARD_SIZE / 2} y={168} textAnchor="middle" fontSize="12" fill="#64748b">
                点击下方按钮掷双骰
              </text>
            )}
            <text x={BOARD_SIZE / 2} y={208} textAnchor="middle" fontSize="11" fill="#334155">
              {(s.log[s.log.length - 1] ?? '').slice(0, 20)}
            </text>
            <text x={BOARD_SIZE / 2} y={224} textAnchor="middle" fontSize="11" fill="#64748b">
              {(s.log[s.log.length - 1] ?? '').slice(20, 40)}
            </text>
            <text x={BOARD_SIZE / 2} y={258} textAnchor="middle" fontSize="10" fill="#94a3b8">
              起点领薪 ¥{CT_START_SALARY} · 目标 {s.targetWealth > 0 ? `¥${s.targetWealth}` : '淘汰制'}
            </text>

            {/* 20 个棋盘格 */}
            {CT_TILES.map((tile) => {
              const [col, row] = RING_POS[tile.index];
              const x = PAD + col * CELL;
              const y = PAD + row * CELL;
              const prop = s.properties[tile.index];
              const owner = prop && prop.owner !== null ? s.players[prop.owner] : null;
              const isCurrentTile = me.pos === tile.index && !me.bankrupt;
              const groupColor = tile.group ? CT_GROUP_COLOR[tile.group] : tile.kind === 'start' ? '#16a34a' : tile.kind === 'jail' ? '#ea580c' : tile.kind === 'tax' ? '#dc2626' : '#64748b';
              const tokensHere = s.players.filter((pl) => !pl.bankrupt && pl.pos === tile.index);

              return (
                <g key={tile.index}>
                  <rect
                    x={x + 1}
                    y={y + 1}
                    width={CELL - 2}
                    height={CELL - 2}
                    rx={5}
                    fill={owner ? `${owner.color}18` : '#ffffff'}
                    stroke={isCurrentTile ? '#2563eb' : owner ? owner.color : '#cbd5e1'}
                    strokeWidth={isCurrentTile ? 2.2 : 1}
                  />
                  {/* 顶部色带 */}
                  <rect x={x + 2} y={y + 2} width={CELL - 4} height={9} rx={3} fill={groupColor} />
                  {/* 建筑星标 */}
                  {prop && prop.houses > 0 ? (
                    <text x={x + CELL - 5} y={y + 9.5} textAnchor="end" fontSize="8" fill="#fef08a" fontWeight="700">
                      {'★'.repeat(prop.houses)}
                    </text>
                  ) : null}
                  {/* 地名 */}
                  <text x={x + CELL / 2} y={y + 25} textAnchor="middle" fontSize="10" fontWeight="600" fill="#0f172a">
                    {tile.name.slice(0, 4)}
                  </text>
                  {/* 价格 / 税额 / 说明 */}
                  <text x={x + CELL / 2} y={y + 38} textAnchor="middle" fontSize="9" fill="#475569">
                    {tile.price ? `¥${tile.price}` : tile.tax ? `-¥${tile.tax}` : tile.kind === 'start' ? `+¥${CT_START_SALARY}` : tile.kind === 'jail' ? '停1轮' : '事件'}
                  </text>
                  {/* 棋子标记 */}
                  {tokensHere.map((pl, idx) => {
                    const ox = x + 13 + (idx % 2) * 16;
                    const oy = y + 48 - Math.floor(idx / 2) * 10;
                    return (
                      <g key={pl.id}>
                        <circle cx={ox} cy={oy} r={6} fill={pl.color} stroke="#ffffff" strokeWidth={1.2} />
                        <text x={ox} y={oy + 3} textAnchor="middle" fontSize="8" fill="#ffffff" fontWeight="700">
                          {pl.id + 1}
                        </text>
                      </g>
                    );
                  })}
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
            ) : s.phase === 'roll' ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <Button label={`🎲 ${me.name} 掷双骰`} onClick={() => { setHint(null); setS((prev) => rollAndMove(prev)); }} />
              </div>
            ) : s.phase === 'jail' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13 }}>{me.name} 正在禁足亭，请选择：</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {me.cash >= CT_JAIL_BAIL ? (
                    <Button label={`交 ¥${CT_JAIL_BAIL} 保释并掷骰`} onClick={() => { setHint(null); setS((prev) => resolveJailChoice(prev, true)); }} />
                  ) : null}
                  <Button label="休息一轮脱困" onClick={() => { setHint(null); setS((prev) => resolveJailChoice(prev, false)); }} />
                </div>
              </div>
            ) : s.phase === 'auction' && s.auction ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13 }}>
                  拍卖「{CT_TILES[s.auction.tileIndex].name}」· 当前最高 ¥{s.auction.highest}
                  {s.auction.highestBidder != null ? '（' + s.players[s.auction.highestBidder].name + '）' : ''}
                  · 轮到 {s.players[s.auction.turn].name}
                </div>
                {!s.players[s.auction.turn].ai ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <Button label={'出价 ¥' + (s.auction.highest + 20)} onClick={() => setS((prev) => bidAuction(prev, prev.auction!.highest + 20))} />
                    <Button label="弃拍" onClick={() => setS((prev) => bidAuction(prev, 0))} />
                  </div>
                ) : <div style={{ fontSize: 12 }}>等待电脑出价…</div>}
              </div>
            ) : s.phase === 'trade' && s.trade ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13 }}>
                  {s.players[s.trade.from].name} 向 {s.players[s.trade.to].name} 提出：支付 ¥{s.trade.cash}，出让 {s.trade.giveTiles.length} 处，索取 {s.trade.wantTiles.length} 处
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <Button label="同意交易" onClick={() => setS((prev) => resolveTrade(prev, true))} />
                  <Button label="拒绝" onClick={() => setS((prev) => resolveTrade(prev, false))} />
                </div>
              </div>
            ) : s.phase === 'decide' && s.pending && pendingTile ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 13 }}>
                  {s.pending.type === 'buy'
                    ? `空地「${pendingTile.name}」售价 ¥${s.pending.price}，是否购买？（当前现金 ¥${me.cash}）`
                    : `己方「${pendingTile.name}」可花费 ¥${s.pending.cost} 加盖至 ${(s.properties[pendingTile.index]?.houses ?? 0) + 1} 级建筑，是否加盖？`}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <Button
                    label={s.pending.type === 'buy' ? `买下（¥${s.pending.price}）` : `加盖（¥${s.pending.cost}）`}
                    onClick={() => { setHint(null); setS((prev) => resolveDecision(prev, true)); }}
                  />
                  <Button label="放弃" onClick={() => { setHint(null); setS((prev) => resolveDecision(prev, false)); }} />
                </div>
              </div>
            ) : null}

            {hint ? (
              <div style={{ marginTop: 8, padding: '6px 8px', borderRadius: 6, background: '#fefce8', border: '1px solid #fde047', fontSize: 12, color: '#713f12' }}>
                💡 提示：{hint}
              </div>
            ) : null}
            {s.phase === 'roll' && !me.ai ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                {Object.entries(s.properties)
                  .filter(([, prop]) => prop.owner === me.id && (prop.houses ?? 0) === 0)
                  .slice(0, 5)
                  .map(([idx, prop]) => (
                    <Button
                      key={'mg' + idx}
                      label={(prop.mortgaged ? '赎回 ' : '抵押 ') + CT_TILES[Number(idx)].name}
                      onClick={() =>
                        setS((prev) =>
                          prop.mortgaged
                            ? unmortgageProperty(prev, Number(idx))
                            : mortgageProperty(prev, Number(idx)),
                        )
                      }
                    />
                  ))}
                {s.mode === 'pass' ? (
                  <Button
                    label="向下家提出¥50交易"
                    onClick={() =>
                      setS((prev) =>
                        proposeTrade(prev, {
                          from: prev.turn,
                          to: (prev.turn + 1) % prev.players.length,
                          cash: 50,
                          giveTiles: [],
                          wantTiles: [],
                        }),
                      )
                    }
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          {/* 玩家资产栏 */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, marginTop: 10 }}>
            {s.players.map((pl) => {
              const ownedCount = Object.values(s.properties).filter((pr) => pr.owner === pl.id).length;
              const nw = playerNetWorth(s, pl.id);
              const active = s.turn === pl.id && s.winner === null;
              return (
                <div
                  key={pl.id}
                  style={{
                    padding: '8px 9px',
                    borderRadius: 8,
                    border: active ? `2px solid ${pl.color}` : '1px solid #e2e8f0',
                    background: pl.bankrupt ? '#f1f5f9' : '#ffffff',
                    opacity: pl.bankrupt ? 0.55 : 1,
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: pl.color, display: 'inline-block' }} />
                    <span>{pl.name}</span>
                    {pl.bankrupt ? <span style={{ color: '#dc2626' }}>（破产）</span> : null}
                    {pl.jailTurns > 0 ? <span style={{ color: '#ea580c' }}>（禁足）</span> : null}
                  </div>
                  <div style={{ marginTop: 3, color: '#334155' }}>
                    现金 ¥{pl.cash} · 总资产 ¥{nw}
                  </div>
                  <div style={{ color: '#64748b', fontSize: 11 }}>
                    地产 {ownedCount} 处 · 位于「{CT_TILES[pl.pos].name}」
                  </div>
                </div>
              );
            })}
          </div>

          {/* 最近日志 */}
          <div style={{ marginTop: 10, padding: 8, borderRadius: 8, background: '#f8fafc', border: '1px solid #e2e8f0', fontSize: 12, color: '#334155' }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>动态记录</div>
            {s.log.slice(-4).reverse().map((line, idx) => (
              <div key={idx} style={{ lineHeight: 1.45 }}>• {line}</div>
            ))}
          </div>

          <details style={{ marginTop: 10, fontSize: 12, color: '#475569' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>规则说明</summary>
            <div style={{ marginTop: 6, lineHeight: 1.6 }}>
              1. 20 格环形地图，经过或停在起点领薪 ¥{CT_START_SALARY}。<br />
              2. 踩到空地可买下；踩到己方地产可直接加盖建筑（最高 3 级，集齐同色组额外享 +25% 租金加成）。<br />
              3. 枢纽站按持有数量收租（1站 ¥35 / 2站 ¥80）；供水公司按本次骰点 × 10 收租。<br />
              4. 落入禁足亭停 1 轮，也可交 ¥{CT_JAIL_BAIL} 保释提前掷骰。<br />
              5. 现金不足支付租金或税费时，系统自动半价变卖建筑与地产抵债，仍不足则破产淘汰。
            </div>
          </details>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
