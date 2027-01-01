import { Page, Text, Button, useEffect, useRef, useState, useGrokTheme, type CSSProperties } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  SICBO_CHIPS,
  SICBO_START_CHIPS,
  SICBO_STORAGE_KEY,
  TOTAL_PAYOUTS,
  isTriple,
  rollThreeDice,
  settleSicBo,
  type SicBoBet,
  type SicBoBetKind,
  type SicBoSettleResult,
} from '../rules/sicBo';

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[26, 26], [50, 50], [74, 74]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function DieSvg({ value, shaking }: { value: number; shaking: boolean }) {
  return (
    <div
      style={{
        width: 58,
        height: 58,
        borderRadius: 12,
        background: '#fffdf8',
        border: '2px solid #d0d7de',
        boxShadow: '0 4px 10px rgba(0,0,0,0.35)',
        transform: shaking ? 'rotate(12deg) scale(1.06)' : 'none',
        transition: 'transform 120ms ease',
      }}
    >
      <svg viewBox="0 0 100 100" width="100%" height="100%" aria-label={`骰子 ${value} 点`}>
        {(PIPS[value] ?? []).map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={value === 1 ? 13 : 9.5} fill={value === 1 || value === 4 ? '#c62828' : '#1b2631'} />
        ))}
      </svg>
    </div>
  );
}

interface SavedSicBo {
  chips: number;
  history: Array<[number, number, number]>;
}

function loadSicBo(): SavedSicBo {
  try {
    const raw = localStorage.getItem(SICBO_STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      if (typeof p?.chips === 'number' && Number.isFinite(p.chips)) {
        const hist = Array.isArray(p.history)
          ? p.history.filter((d: unknown) => Array.isArray(d) && d.length === 3).slice(0, 14)
          : [];
        return { chips: Math.max(0, p.chips), history: hist };
      }
    }
  } catch {
    // fallback
  }
  return { chips: SICBO_START_CHIPS, history: [] };
}

export default function SicBo() {
  const theme = useGrokTheme();
  const [saved, setSaved] = useState<SavedSicBo>(() => loadSicBo());
  const [chip, setChip] = useState(25);
  const [bets, setBets] = useState<SicBoBet[]>([]);
  const [lastBets, setLastBets] = useState<SicBoBet[]>([]);
  const [dice, setDice] = useState<[number, number, number]>([3, 4, 5]);
  const [rolling, setRolling] = useState(false);
  const [lastResult, setLastResult] = useState<SicBoSettleResult | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SICBO_STORAGE_KEY, JSON.stringify(saved));
    } catch {
      // ignore
    }
  }, [saved]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, []);

  const totalStaked = bets.reduce((s, b) => s + b.amount, 0);
  const available = saved.chips - totalStaked;

  const addBet = (key: string, kind: SicBoBetKind, label: string, target?: number) => {
    if (rolling || available < chip) return;
    setBets((prev) => {
      const idx = prev.findIndex((b) => b.key === key);
      if (idx >= 0) {
        const next = prev.slice();
        next[idx] = { ...next[idx], amount: next[idx].amount + chip };
        return next;
      }
      return [...prev, { key, kind, target, label, amount: chip }];
    });
  };

  const amtOf = (key: string) => bets.find((b) => b.key === key)?.amount ?? 0;

  const roll = () => {
    if (rolling || bets.length === 0) return;
    setRolling(true);
    setLastBets(bets.map((b) => ({ ...b })));
    const snapshot = bets.slice();
    let ticks = 0;

    intervalRef.current = window.setInterval(() => {
      ticks += 1;
      setDice(rollThreeDice());
      if (ticks >= 10) {
        if (intervalRef.current) window.clearInterval(intervalRef.current);
        const finalDice = rollThreeDice();
        const res = settleSicBo(snapshot, finalDice);
        setDice(finalDice);
        setLastResult(res);
        setSaved((prev) => ({
          chips: Math.max(0, prev.chips + res.netProfit),
          history: [finalDice, ...prev.history].slice(0, 12),
        }));
        setBets([]);
        setRolling(false);
      }
    }, 80);
  };

  const repeat = () => {
    if (rolling || lastBets.length === 0) return;
    const needed = lastBets.reduce((s, b) => s + b.amount, 0);
    if (saved.chips >= needed) setBets(lastBets.map((b) => ({ ...b })));
  };

  const refill = () => {
    if (rolling) return;
    setBets([]);
    setSaved((prev) => ({ ...prev, chips: SICBO_START_CHIPS }));
  };

  const feltBg = theme.kind === 'dark' ? '#2c1419' : '#4a1c24';
  const box: CSSProperties = {
    background: 'rgba(0,0,0,0.24)',
    border: '1px solid rgba(255,255,255,0.18)',
    borderRadius: 10,
    padding: 10,
  };

  const spotBtn = (key: string, kind: SicBoBetKind, title: string, sub: string, target?: number) => {
    const amt = amtOf(key);
    const won = lastResult?.winningKeys.includes(key);
    return (
      <button
        key={key}
        type="button"
        disabled={rolling}
        onClick={() => addBet(key, kind, title, target)}
        style={{
          position: 'relative',
          padding: '8px 4px',
          borderRadius: 8,
          border: won ? '2px solid #ffd54f' : '1px solid rgba(255,255,255,0.26)',
          background: won ? 'rgba(255,213,79,0.22)' : 'rgba(255,255,255,0.08)',
          color: '#fff8ef',
          cursor: rolling ? 'default' : 'pointer',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
          boxSizing: 'border-box',
        }}
      >
        <span style={{ fontWeight: 800, fontSize: 13 }}>{title}</span>
        <span style={{ fontSize: 10, opacity: 0.85 }}>{sub}</span>
        {amt > 0 ? (
          <span
            style={{
              position: 'absolute',
              top: -6,
              right: -4,
              background: '#ffd54f',
              color: '#1b1b1b',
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

  const sum = dice[0] + dice[1] + dice[2];
  const triple = isTriple(dice);

  return (
    <Page
      title="骰宝"
      width="wide"
      lang="zh-Hans"
      summary="三颗骰子组合押注：大小、单双、任意豹子、指定豹子、总点数 4–17 与单点数。纯虚拟筹码，仅供娱乐。"
    >
      <ImmersiveFrame
        layout="banded"
        scrollStage
        intro={
          <Text>
            手机可点「全屏游玩」。纯虚拟筹码仅供单机娱乐；大小与单双在开出豹子时通吃，任意豹子 1:30，指定豹子 1:150，单点出现 1/2/3 次分别赔 1:1 / 1:2 / 1:3。
          </Text>
        }
        hudStats={<span>筹码 {saved.chips} · 已押 {totalStaked}</span>}
        hudActions={
          <>
            <Button label={rolling ? '摇骰中…' : '摇骰开盅'} variant="primary" disabled={rolling || bets.length === 0} onClick={roll} />
            <Button label="免费补满" disabled={rolling} onClick={refill} />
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
            color: '#fff8ef',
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
                上局 {lastResult.netProfit >= 0 ? `+${lastResult.netProfit}` : lastResult.netProfit}
              </span>
            ) : null}
          </div>

          {/* 骰盅展示区 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
              {dice.map((d, i) => <DieSvg key={i} value={d} shaking={rolling} />)}
            </div>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#ffe082' }}>
              {rolling
                ? '正在摇骰…'
                : `点数 ${dice.join(' + ')} = ${sum}（${triple ? '豹子通吃大小单双' : `${sum >= 11 ? '大' : '小'} · ${sum % 2 === 1 ? '单' : '双'}`}）`}
            </div>
          </div>

          {/* 筹码与动作 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center' }}>
              <span style={{ fontSize: 12 }}>筹码：</span>
              {SICBO_CHIPS.map((c) => (
                <Button key={c} label={String(c)} variant={chip === c ? 'primary' : 'quiet'} onClick={() => setChip(c)} />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button label={rolling ? '摇骰中…' : '摇骰开盅'} variant="primary" disabled={rolling || bets.length === 0} onClick={roll} />
              <Button label="重复上局" disabled={rolling || lastBets.length === 0} onClick={repeat} />
              <Button label="清空下注" disabled={rolling || bets.length === 0} onClick={() => setBets([])} />
              {saved.chips < 10 ? <Button label="免费补满" onClick={refill} /> : null}
            </div>
          </div>

          {/* 大小单双与任意豹子 */}
          <div style={{ ...box, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(96px, 1fr))', gap: 6 }}>
            {spotBtn('small', 'small', '小 (4-10)', '1:1 豹通吃')}
            {spotBtn('big', 'big', '大 (11-17)', '1:1 豹通吃')}
            {spotBtn('odd', 'odd', '单', '1:1 豹通吃')}
            {spotBtn('even', 'even', '双', '1:1 豹通吃')}
            {spotBtn('any-triple', 'any-triple', '任意豹子', '1:30')}
          </div>

          {/* 指定豹子 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, opacity: 0.88 }}>指定豹子（赔率 1:150）</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 5 }}>
              {[1, 2, 3, 4, 5, 6].map((n) => spotBtn(`triple:${n}`, 'triple', `${n}${n}${n}`, '1:150', n))}
            </div>
          </div>

          {/* 总点数 4-17 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, opacity: 0.88 }}>总点数押注（4–17）</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 5 }}>
              {Array.from({ length: 14 }, (_, i) => i + 4).map((t) =>
                spotBtn(`total:${t}`, 'total', String(t), `1:${TOTAL_PAYOUTS[t]}`, t),
              )}
            </div>
          </div>

          {/* 单点数 1-6 */}
          <div style={{ ...box, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ fontSize: 12, opacity: 0.88 }}>单点数（出现 1/2/3 次赔 1:1 / 1:2 / 1:3）</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 5 }}>
              {[1, 2, 3, 4, 5, 6].map((n) => spotBtn(`single:${n}`, 'single', `${n} 点`, '1:1~3', n))}
            </div>
          </div>

          {/* 近期记录 */}
          <div style={{ ...box, fontSize: 12 }}>
            <div style={{ fontWeight: 700, marginBottom: 4 }}>近期开奖记录</div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {saved.history.length === 0 ? (
                <span style={{ opacity: 0.7 }}>暂无记录</span>
              ) : (
                saved.history.map((h, i) => {
                  const s = h[0] + h[1] + h[2];
                  const t = isTriple(h);
                  return (
                    <span
                      key={i}
                      style={{
                        padding: '2px 7px',
                        borderRadius: 6,
                        background: t ? '#7b1fa2' : s >= 11 ? '#c62828' : '#1565c0',
                        fontSize: 11,
                      }}
                    >
                      {h.join('-')} ({t ? '豹' : s >= 11 ? '大' : '小'}{s})
                    </span>
                  );
                })
              )}
            </div>
            <div style={{ marginTop: 6, fontSize: 11, color: '#e6c8ce' }}>
              纯虚拟筹码仅供单机娱乐，不涉及真钱交易；进度保存在 localStorage（{SICBO_STORAGE_KEY}）。
            </div>
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
