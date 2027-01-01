import { Page, Text, Button, useEffect, useRef, useState, useGrokTheme, type CSSProperties } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  EUROPEAN_WHEEL_ORDER,
  ROULETTE_CHIPS,
  ROULETTE_START_CHIPS,
  ROULETTE_STORAGE_KEY,
  pocketColor,
  settleRouletteBets,
  spinRouletteNumber,
  type RouletteBet,
  type RouletteBetKind,
  type RouletteSettleResult,
} from '../rules/roulette';

interface SavedRoulette {
  chips: number;
  history: number[];
}

function loadRoulette(): SavedRoulette {
  try {
    const raw = localStorage.getItem(ROULETTE_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p?.chips === 'number' && Number.isFinite(p.chips)) {
        const hist = Array.isArray(p.history) ? p.history.filter((n: unknown) => typeof n === 'number' && n >= 0 && n <= 36).slice(0, 20) : [];
        return { chips: Math.max(0, p.chips), history: hist };
      }
    }
  } catch {
    // fallback
  }
  return { chips: ROULETTE_START_CHIPS, history: [] };
}

function colorHex(num: number): string {
  const c = pocketColor(num);
  return c === 'green' ? '#1b8a4b' : c === 'red' ? '#c62828' : '#1b222a';
}

function WheelSvg({ wheelDeg, ballDeg, winning }: { wheelDeg: number; ballDeg: number; winning: number | null }) {
  const cx = 130;
  const cy = 130;
  const rOuter = 118;
  const rInner = 74;
  const n = EUROPEAN_WHEEL_ORDER.length;
  const step = (Math.PI * 2) / n;

  const ballRad = ((ballDeg - 90) * Math.PI) / 180;
  const bx = cx + Math.cos(ballRad) * 95;
  const by = cy + Math.sin(ballRad) * 95;

  return (
    <svg viewBox="0 0 260 260" style={{ width: 'min(240px, 72vw)', height: 'auto', display: 'block', margin: '0 auto' }} role="img" aria-label="欧式单零轮盘">
      <circle cx={cx} cy={cy} r={126} fill="#3d2718" stroke="#c89d54" strokeWidth="4" />
      <g style={{ transform: `rotate(${wheelDeg}deg)`, transformOrigin: `${cx}px ${cy}px`, transition: 'transform 1.8s cubic-bezier(0.15, 0.85, 0.25, 1)' }}>
        {EUROPEAN_WHEEL_ORDER.map((num, idx) => {
          const a0 = idx * step - Math.PI / 2 - step / 2;
          const a1 = a0 + step;
          const x1 = cx + rOuter * Math.cos(a0);
          const y1 = cy + rOuter * Math.sin(a0);
          const x2 = cx + rOuter * Math.cos(a1);
          const y2 = cy + rOuter * Math.sin(a1);
          const x3 = cx + rInner * Math.cos(a1);
          const y3 = cy + rInner * Math.sin(a1);
          const x4 = cx + rInner * Math.cos(a0);
          const y4 = cy + rInner * Math.sin(a0);
          const mid = (a0 + a1) / 2;
          const tx = cx + 106 * Math.cos(mid);
          const ty = cy + 106 * Math.sin(mid);
          const isWin = winning === num;
          return (
            <g key={num}>
              <path
                d={`M ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 0 0 ${x4} ${y4} Z`}
                fill={colorHex(num)}
                stroke={isWin ? '#ffd54f' : '#d6b26e'}
                strokeWidth={isWin ? 2.4 : 0.8}
              />
              <text
                x={tx}
                y={ty}
                fill="#ffffff"
                fontSize="8.2"
                fontWeight="700"
                textAnchor="middle"
                dominantBaseline="central"
                transform={`rotate(${(mid * 180) / Math.PI + 90} ${tx} ${ty})`}
              >
                {num}
              </text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={rInner} fill="#251910" stroke="#c89d54" strokeWidth="2.5" />
        <circle cx={cx} cy={cy} r={24} fill="#c89d54" />
        <circle cx={cx} cy={cy} r={10} fill="#5c3d1e" />
      </g>
      {/* 滚珠 */}
      <circle
        cx={bx}
        cy={by}
        r={5.5}
        fill="#f7f9fb"
        stroke="#455a64"
        strokeWidth="1"
        style={{ transition: 'cx 1.8s cubic-bezier(0.15, 0.85, 0.25, 1), cy 1.8s cubic-bezier(0.15, 0.85, 0.25, 1)' }}
      />
      {/* 顶部指针 */}
      <polygon points="130,3 124,14 136,14" fill="#ffd54f" />
    </svg>
  );
}

export default function Roulette() {
  const theme = useGrokTheme();
  const [saved, setSaved] = useState<SavedRoulette>(() => loadRoulette());
  const [chip, setChip] = useState(25);
  const [bets, setBets] = useState<RouletteBet[]>([]);
  const [lastBets, setLastBets] = useState<RouletteBet[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [wheelDeg, setWheelDeg] = useState(0);
  const [ballDeg, setBallDeg] = useState(0);
  const [lastResult, setLastResult] = useState<RouletteSettleResult | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(ROULETTE_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
  }, [saved]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const totalStaked = bets.reduce((s, b) => s + b.amount, 0);
  const available = saved.chips - totalStaked;

  const addBet = (key: string, kind: RouletteBetKind, label: string, number?: number) => {
    if (spinning || available < chip) return;
    setBets((prev) => {
      const idx = prev.findIndex((b) => b.key === key);
      if (idx >= 0) {
        const next = prev.slice();
        next[idx] = { ...next[idx], amount: next[idx].amount + chip };
        return next;
      }
      return [...prev, { key, kind, number, label, amount: chip }];
    });
  };

  const amountFor = (key: string) => bets.find((b) => b.key === key)?.amount ?? 0;

  const clearBets = () => {
    if (spinning) return;
    setBets([]);
  };

  const repeatBets = () => {
    if (spinning || lastBets.length === 0) return;
    const needed = lastBets.reduce((s, b) => s + b.amount, 0);
    if (saved.chips >= needed) {
      setBets(lastBets.map((b) => ({ ...b })));
    }
  };

  const spin = () => {
    if (spinning || bets.length === 0) return;
    const result = spinRouletteNumber();
    const pocketIdx = EUROPEAN_WHEEL_ORDER.indexOf(result);
    const pocketAngle = (pocketIdx / EUROPEAN_WHEEL_ORDER.length) * 360;
    const nextWheel = wheelDeg + 720 + (360 - ((wheelDeg + pocketAngle) % 360));
    const nextBall = ballDeg - 1080;

    setSpinning(true);
    setLastBets(bets.map((b) => ({ ...b })));
    setWheelDeg(nextWheel);
    setBallDeg(nextBall);

    const snapshotBets = bets.slice();
    timerRef.current = window.setTimeout(() => {
      const settle = settleRouletteBets(snapshotBets, result);
      setLastResult(settle);
      setSaved((prev) => ({
        chips: Math.max(0, prev.chips + settle.netProfit),
        history: [result, ...prev.history].slice(0, 18),
      }));
      setBets([]);
      setSpinning(false);
    }, 1850);
  };

  const refill = () => {
    if (spinning) return;
    setBets([]);
    setSaved((prev) => ({ ...prev, chips: ROULETTE_START_CHIPS }));
  };

  const feltBg = theme.kind === 'dark' ? '#103224' : '#144b35';
  const box: CSSProperties = {
    background: 'rgba(0,0,0,0.22)',
    border: '1px solid rgba(255,255,255,0.16)',
    borderRadius: 10,
    padding: 10,
  };

  const betBtn = (key: string, kind: RouletteBetKind, label: string, bg?: string, num?: number) => {
    const amt = amountFor(key);
    const isWin = lastResult?.winningKeys.includes(key);
    return (
      <button
        key={key}
        type="button"
        disabled={spinning}
        onClick={() => addBet(key, kind, label, num)}
        style={{
          position: 'relative',
          padding: '6px 4px',
          minHeight: 34,
          borderRadius: 6,
          border: isWin ? '2px solid #ffd54f' : '1px solid rgba(255,255,255,0.28)',
          background: bg ?? 'rgba(255,255,255,0.1)',
          color: '#ffffff',
          fontWeight: 700,
          fontSize: 12,
          cursor: spinning ? 'default' : 'pointer',
          boxSizing: 'border-box',
        }}
      >
        {label}
        {amt > 0 ? (
          <span
            style={{
              position: 'absolute',
              top: -6,
              right: -4,
              background: '#ffd54f',
              color: '#181818',
              borderRadius: 999,
              fontSize: 10,
              padding: '0 5px',
              lineHeight: '15px',
              fontWeight: 800,
            }}
          >
            {amt}
          </span>
        ) : null}
      </button>
    );
  };

  return (
    <Page
      title="欧式轮盘"
      width="wide"
      lang="zh-Hans"
      summary="标准欧式单零 37 格轮盘，支持单号、红黑、单双、大小、三打与三列多注同时押注。纯虚拟筹码，仅供娱乐。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。纯虚拟筹码仅供单机娱乐；单号赔 1:35，打/列赔 1:2，红黑/单双/大小赔 1:1，开出 0 时仅押中 0 的注单获胜。
          </Text>
        }
        hudStats={<span>筹码 {saved.chips} · 已押 {totalStaked}</span>}
        hudActions={
          <>
            <Button label={spinning ? '开奖中…' : '开始旋转'} variant="primary" disabled={spinning || bets.length === 0} onClick={spin} />
            <Button label="免费补满" disabled={spinning} onClick={refill} />
          </>
        }
      >
        <div
          style={{
            width: 'min(100%, 760px)',
            margin: '0 auto',
            padding: 12,
            boxSizing: 'border-box',
            background: feltBg,
            color: '#f2f7f4',
            borderRadius: 14,
            border: `1px solid ${theme.border.default}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: 13 }}>
            <span>可用筹码：<strong style={{ color: '#ffd54f' }}>{available}</strong>（总 {saved.chips}）</span>
            <span>本局已押：{totalStaked}</span>
            {lastResult ? (
              <span style={{ color: lastResult.netProfit >= 0 ? '#a5d6a7' : '#ef9a9a', fontWeight: 700 }}>
                上局开出 {lastResult.result} · {lastResult.netProfit >= 0 ? `+${lastResult.netProfit}` : lastResult.netProfit}
              </span>
            ) : null}
          </div>

          <WheelSvg wheelDeg={wheelDeg} ballDeg={ballDeg} winning={spinning ? null : (lastResult?.result ?? null)} />

          {/* 近期开奖历史 */}
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center', fontSize: 12 }}>
            <span style={{ opacity: 0.85 }}>近期：</span>
            {saved.history.length === 0 ? (
              <span style={{ opacity: 0.65 }}>暂无记录</span>
            ) : (
              saved.history.slice(0, 14).map((num, idx) => (
                <span
                  key={idx}
                  style={{
                    minWidth: 24,
                    height: 22,
                    borderRadius: 5,
                    background: colorHex(num),
                    border: idx === 0 ? '1.5px solid #ffd54f' : '1px solid rgba(255,255,255,0.25)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 700,
                    fontSize: 11,
                  }}
                >
                  {num}
                </span>
              ))
            )}
          </div>

          {/* 筹码面额与操作 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 12 }}>筹码：</span>
              {ROULETTE_CHIPS.map((c) => (
                <Button key={c} label={String(c)} variant={chip === c ? 'primary' : 'quiet'} onClick={() => setChip(c)} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button label={spinning ? '转动中…' : '旋转开奖'} variant="primary" disabled={spinning || bets.length === 0} onClick={spin} />
              <Button label="重复上局" disabled={spinning || lastBets.length === 0} onClick={repeatBets} />
              <Button label="清空下注" disabled={spinning || bets.length === 0} onClick={clearBets} />
              {saved.chips < 5 ? <Button label="免费补满" onClick={refill} /> : null}
            </div>
          </div>

          {/* 外围区下注 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
              {betBtn('dozen1', 'dozen1', '第一打 1-12 (1:2)')}
              {betBtn('dozen2', 'dozen2', '第二打 13-24 (1:2)')}
              {betBtn('dozen3', 'dozen3', '第三打 25-36 (1:2)')}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
              {betBtn('low', 'low', '1-18 (1:1)')}
              {betBtn('red', 'red', '红 (1:1)', '#b71c1c')}
              {betBtn('black', 'black', '黑 (1:1)', '#1f262e')}
              {betBtn('even', 'even', '双 (1:1)')}
              {betBtn('odd', 'odd', '单 (1:1)')}
              {betBtn('high', 'high', '19-36 (1:1)')}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6 }}>
              {betBtn('col1', 'col1', '第一列 1/4..34 (1:2)')}
              {betBtn('col2', 'col2', '第二列 2/5..35 (1:2)')}
              {betBtn('col3', 'col3', '第三列 3/6..36 (1:2)')}
            </div>
          </div>

          {/* 单号 0-36 下注格 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, opacity: 0.88 }}>单号下注（赔率 1:35，点击叠加筹码）</div>
            <div>{betBtn('straight:0', 'straight', '0 (绿)', '#1b8a4b', 0)}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 5 }}>
              {Array.from({ length: 36 }, (_, i) => i + 1).map((n) =>
                betBtn(`straight:${n}`, 'straight', String(n), colorHex(n), n),
              )}
            </div>
          </div>

          <div style={{ fontSize: 11, color: '#b7d6c6', textAlign: 'center' }}>
            纯虚拟筹码仅供单机娱乐，不涉及真钱交易；进度自动保存于本机 localStorage（{ROULETTE_STORAGE_KEY}）。
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
