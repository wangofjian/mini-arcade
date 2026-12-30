import { Page, Text, Button, Select, useEffect, useRef, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  FRUIT_EMOJI, FRUIT_LABEL, aiRingDelayMs, createBellMatch, flipCard, fruitTotals, ringBell,
  shouldAiRing, type BellMode, type BellState,
} from '../rules/bellMatch';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, validateBellSave, type BellSave } from '../rules/nineSaves';

export default function BellMatch() {
  const [restored] = useState<BellSave | null>(() => readMatchSave(NINE_SAVE_KEYS.bellMatch, validateBellSave));
  const [mode, setMode] = useState<BellMode>(restored?.mode ?? 'ai');
  const [humans, setHumans] = useState(restored?.humans ?? 2);
  const [s, setS] = useState<BellState>(() => restored?.state ?? createBellMatch('ai', 1, (Date.now() % 10000) + 1));

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.bellMatch, { state: s, mode, humans });
  }, [s, mode, humans]);
  const timer = useRef<number | null>(null);

  const restart = (m = mode) => {
    if (timer.current) window.clearTimeout(timer.current);
    setS(createBellMatch(m, m === 'ai' ? 1 : humans, (Date.now() % 100000) + 4));
  };

  useEffect(() => {
    if (!shouldAiRing(s) || s.phase === 'over') return;
    const aiIndex = s.players.findIndex((p) => p.ai);
    if (aiIndex < 0) return;
    const delay = aiRingDelayMs(s.seed + s.flips);
    timer.current = window.setTimeout(() => {
      setS((cur) => (shouldAiRing(cur) ? ringBell(cur, aiIndex) : cur));
    }, delay);
    return () => { if (timer.current) window.clearTimeout(timer.current); };
  }, [s.phase, s.open, s.flips]);

  const totals = fruitTotals(s.open);
  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { const m = v as BellMode; setMode(m); restart(m); }}
        options={[{ value: 'ai', label: '人对电脑' }, { value: 'hotseat', label: '同机 2–4 人' }]} />
      {mode === 'hotseat' ? (
        <Select label="人数" value={String(humans)} onChange={(v: string) => { setHumans(Number(v)); }}
          options={[2, 3, 4].map((n) => ({ value: String(n), label: n + ' 人' }))} />
      ) : null}
      <Button label="新开一局" onClick={() => restart()} />
    </>
  );

  return (
    <Page title="抢铃配对" width="wide" lang="zh-Hans"
      summary="德国心脏病思路：翻水果牌，某种水果总数恰好为 5 时抢铃。抢对加分，抢错扣分。电脑有反应延迟。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。同机多人时每人点自己的抢铃按钮。归入棋牌分类（这是一款游戏，不是记分工具）。</Text>}
        hudStats={<span>{s.phase === 'over' ? '结束' : '翻牌 ' + s.flips} · {s.players.map((p) => p.name + p.score).join(' / ')}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 640px)', padding: 12, boxSizing: 'border-box', background: '#143d2b', color: '#f4f1ea', borderRadius: 12 }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85 }}>已恢复上次的比分与牌堆，刷新或离开后也会保留。</p> : null}
          <p style={{ lineHeight: 1.5 }}>{s.message}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, minHeight: 88 }}>
            {s.open.slice(-6).map((c, i) => (
              <div key={i} style={{ width: 72, height: 84, borderRadius: 10, background: '#fff', color: '#222', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontWeight: 800 }}>
                <div style={{ fontSize: 28 }}>{FRUIT_EMOJI[c.fruit]}</div>
                <div>×{c.count}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8, fontSize: 13 }}>
            {(Object.keys(totals) as (keyof typeof totals)[]).map((f) => (
              <span key={f}>{FRUIT_EMOJI[f]}{FRUIT_LABEL[f]} {totals[f]}</span>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            <Button label="翻一张" onClick={() => setS(flipCard(s))} disabled={s.phase === 'over'} />
            {s.players.map((p, i) => !p.ai ? (
              <button key={i} type="button" onClick={() => setS(ringBell(s, i))}
                style={{ minHeight: 52, minWidth: 96, borderRadius: 12, border: 'none', background: '#e74c3c', color: '#fff', fontWeight: 800, fontSize: 16 }}>
                {p.name} 抢铃
              </button>
            ) : null)}
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
