import { Page, Text, Button, Select, useEffect, useState } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import {
  MS_EVENTS, createMiniSports, currentEvent, lightReact, pressReact, ranking, rollHighLow,
  startEvent, startStopper, stopStopper, type MsMode, type MsState,
} from '../rules/miniSports';
import { readMatchSave, writeMatchSave } from '../rules/matchSave';
import { NINE_SAVE_KEYS, normalizeMiniSportsAfterRestore, validateMiniSportsSave, type MiniSportsSave } from '../rules/nineSaves';

export default function MiniSports() {
  const [restored] = useState<MiniSportsSave | null>(() => readMatchSave(NINE_SAVE_KEYS.miniSports, validateMiniSportsSave));
  const [mode, setMode] = useState<MsMode>(restored?.mode ?? 'hotseat');
  const [humans, setHumans] = useState(restored?.humans ?? 2);
  const [s, setS] = useState<MsState>(() => restored ? normalizeMiniSportsAfterRestore(restored.state) : createMiniSports('hotseat', 2, (Date.now() % 10000) + 1));

  useEffect(() => {
    writeMatchSave(NINE_SAVE_KEYS.miniSports, { state: s, mode, humans });
  }, [s, mode, humans]);
  const [nowTick, setNowTick] = useState(0);

  const restart = (m = mode) => setS(createMiniSports(m, m === 'ai' ? 1 : humans, (Date.now() % 100000) + 8));

  // 反应灯延迟点亮
  useEffect(() => {
    if (!s.react || s.react.lit || s.phase !== 'event') return;
    const t = window.setTimeout(() => setS((cur) => lightReact(cur, performance.now())), s.react.delay);
    return () => window.clearTimeout(t);
  }, [s.react?.delay, s.phase, s.eventIndex]);

  // 电脑自动玩
  useEffect(() => {
    if (s.phase !== 'event') return;
    const ai = s.players.findIndex((p) => p.ai);
    if (ai < 0) return;
    const id = currentEvent(s);
    if (id === 'react' && s.react?.lit && !s.react.reacted.includes(ai) && !s.react.falseStart.includes(ai)) {
      const t = window.setTimeout(() => setS((cur) => pressReact(cur, ai, performance.now())), 280 + (ai * 40));
      return () => window.clearTimeout(t);
    }
    if (id === 'highlow' && s.highlow && s.highlow.rolling === ai) {
      const t = window.setTimeout(() => setS((cur) => rollHighLow(cur, ai)), 350);
      return () => window.clearTimeout(t);
    }
    if (id === 'stopper' && s.stopper) {
      if (!s.stopper.running) {
        const t = window.setTimeout(() => setS((cur) => startStopper(cur, performance.now())), 300);
        return () => window.clearTimeout(t);
      }
      if (s.stopper.current === ai) {
        const t = window.setTimeout(() => setS((cur) => stopStopper(cur, performance.now())), Math.max(200, (s.stopper.target - 80)));
        return () => window.clearTimeout(t);
      }
    }
  }, [s]);

  useEffect(() => {
    if (!s.stopper?.running) return;
    const id = window.setInterval(() => setNowTick((x) => x + 1), 50);
    return () => window.clearInterval(id);
  }, [s.stopper?.running]);

  const controls = (
    <>
      <Select label="模式" value={mode} onChange={(v: string) => { const m = v as MsMode; setMode(m); restart(m); }}
        options={[{ value: 'hotseat', label: '同机多人' }, { value: 'ai', label: '人对电脑' }]} />
      {mode === 'hotseat' ? (
        <Select label="人数" value={String(humans)} onChange={(v: string) => setHumans(Number(v))}
          options={[2, 3, 4].map((n) => ({ value: String(n), label: n + ' 人' }))} />
      ) : null}
      <Button label="重新开始" onClick={() => restart()} />
    </>
  );

  const ev = s.phase === 'lobby' ? null : MS_EVENTS.find((e) => e.id === (s.eventOrder[Math.min(s.eventIndex, s.eventOrder.length - 1)]));
  const elapsed = s.stopper?.running ? Math.round(performance.now() - s.stopper.startedAt) : 0;
  void nowTick;

  return (
    <Page title="迷你运动会" width="wide" lang="zh-Hans"
      summary="胡闹运动会思路的超短派对合集：反应灯、比大小、停表手。同机 2–4 人或人对电脑，累计总分排名。">
      <ImmersiveFrame layout="banded" scrollStage
        intro={<Text>手机可点「全屏游玩」。三个小项目轮流计分，不是大型体育游戏。</Text>}
        hudStats={<span>{s.players.map((p) => p.name + p.score).join(' · ')}</span>}
        hudActions={controls}
        pageActions={controls}
      >
        <div style={{ width: 'min(94vw, 640px)', padding: 12, boxSizing: 'border-box', background: '#102a43', color: '#f4f1ea', borderRadius: 12 }}>
          {restored ? <p style={{ fontSize: 12, opacity: 0.85 }}>已恢复上次的比分与进度，刷新或离开后也会保留。</p> : null}
          <p style={{ lineHeight: 1.5 }}>{s.message}</p>
          {(s.phase === 'lobby' || s.phase === 'eventResult') ? (
            <Button label={s.phase === 'lobby' ? '开始项目' : '下一项'} onClick={() => setS(startEvent(s))} />
          ) : null}
          {s.phase === 'event' && currentEvent(s) === 'react' ? (
            <div>
              <div style={{
                height: 100, borderRadius: 16, margin: '10px 0',
                background: s.react?.lit ? '#2ecc71' : '#2c3e50',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, fontWeight: 800,
              }}>{s.react?.lit ? '亮！' : '等待…'}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {s.players.map((p, i) => !p.ai ? (
                  <button key={i} type="button" onClick={() => setS(pressReact(s, i, performance.now()))}
                    style={{ minHeight: 52, minWidth: 100, borderRadius: 12, border: 'none', background: '#3498db', color: '#fff', fontWeight: 800 }}>
                    {p.name} 按下
                  </button>
                ) : null)}
              </div>
            </div>
          ) : null}
          {s.phase === 'event' && currentEvent(s) === 'highlow' && s.highlow ? (
            <div>
              <div style={{ marginBottom: 8 }}>掷骰进度：{s.highlow.rolls.map((v, i) => s.players[i].name + ':' + (v ?? '-')).join(' · ')}</div>
              {!s.players[s.highlow.rolling].ai ? (
                <Button label={s.players[s.highlow.rolling].name + ' 掷骰'} onClick={() => setS(rollHighLow(s, s.highlow!.rolling))} />
              ) : <Text>电脑掷骰中…</Text>}
            </div>
          ) : null}
          {s.phase === 'event' && currentEvent(s) === 'stopper' && s.stopper ? (
            <div>
              <div>目标：{s.stopper.target} ms {s.stopper.running ? '· 当前 ' + elapsed + ' ms' : ''}</div>
              {!s.stopper.running ? (
                <Button label="开始计时" onClick={() => setS(startStopper(s, performance.now()))} />
              ) : !s.players[s.stopper.current].ai ? (
                <Button label={s.players[s.stopper.current].name + ' 按停'} onClick={() => setS(stopStopper(s, performance.now()))} />
              ) : <Text>电脑按停中…</Text>}
            </div>
          ) : null}
          {s.phase === 'podium' ? (
            <div>
              <h3 style={{ margin: '8px 0' }}>领奖台</h3>
              {ranking(s).map((r, i) => (
                <div key={r.index}>{i + 1}. {r.name} — {r.score} 分</div>
              ))}
              <Button label="再来一轮" onClick={() => restart()} />
            </div>
          ) : null}
          {ev ? <p style={{ fontSize: 12, opacity: 0.85 }}>当前项目：{ev.title} — {ev.desc}</p> : null}
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
