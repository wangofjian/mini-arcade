import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  CF_H, CF_W, createCfState, loadCfSave, saveCfBest, setCfHolding, startCf, stepCf, toggleCfPause, type CfState,
} from '../rules/caveFlight';

export default function CaveFlight() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CF_W, CF_H, immersive, true);
  const state = useRef<CfState>(createCfState(loadCfSave().best));
  const [hud, setHud] = useState(() => ({ mode: state.current.mode, dist: 0, best: state.current.best }));
  const sync = () => {
    const s = state.current;
    setHud({ mode: s.mode, dist: Math.floor(s.dist), best: s.best });
  };
  const hold = (v: boolean) => {
    let s = state.current;
    if (v && (s.mode === 'ready' || s.mode === 'over')) s = startCf(s);
    s = setCfHolding(s, v);
    state.current = s;
    sync();
  };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hold(true); }
      if (e.code === 'KeyP' && !e.repeat) { state.current = toggleCfPause(state.current); sync(); }
      if (e.code === 'KeyR' && !e.repeat) { state.current = createCfState(state.current.best); sync(); }
    };
    const up = (e: KeyboardEvent) => { if (e.code === 'Space') hold(false); };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', up);
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      const prev = state.current;
      state.current = stepCf(prev, dt);
      if (state.current.mode === 'over' && prev.mode === 'play') saveCfBest(state.current.best);
      if (state.current.mode !== prev.mode || Math.floor(state.current.dist) !== Math.floor(prev.dist)) sync();
      const s = state.current;
      ctx.fillStyle = '#1a2430'; ctx.fillRect(0, 0, CF_W, CF_H);
      ctx.fillStyle = '#2c3e50';
      for (const w of s.walls) {
        ctx.fillRect(w.x, 0, 54, w.top);
        ctx.fillRect(w.x, w.top + w.gap, 54, CF_H - (w.top + w.gap));
        ctx.fillStyle = '#3d566e'; ctx.fillRect(w.x + 4, 0, 8, w.top); ctx.fillRect(w.x + 4, w.top + w.gap, 8, CF_H - (w.top + w.gap));
        ctx.fillStyle = '#2c3e50';
      }
      ctx.fillStyle = '#7fdbda';
      ctx.beginPath(); ctx.ellipse(70, s.y, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(Math.floor(s.dist)), CF_W / 2, 40);
      if (s.mode !== 'play') {
        ctx.fillStyle = '#000a'; ctx.fillRect(30, 200, CF_W - 60, 140);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
        ctx.fillText(s.mode === 'ready' ? '按住飞行' : s.mode === 'paused' ? '暂停' : '撞壁了', CF_W / 2, 250);
        ctx.font = '14px sans-serif'; ctx.fillText('最佳 ' + s.best + ' · 按住上升松开下降', CF_W / 2, 290);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); window.removeEventListener('keyup', up); };
  }, []);
  return (
    <Page title="直升机穿洞" summary="按住上升、松开下降，穿过起伏洞壁，比飞行距离。" width="wide" lang="zh-Hans">
      <ImmersiveFrame
        layout="banded"
        stageRef={stageRef}
        focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。和像素鸟不同：这里要持续按住才上升。全屏后按住画面飞行。</p>}
        hudStats={<><span>距离 {hud.dist}</span><span>最佳 {hud.best}</span></>}
        hudActions={<>
          <Button label="按住飞" variant="primary" onPointerDown={() => hold(true)} onPointerUp={() => hold(false)} onPointerLeave={() => hold(false)} />
          <Button label={hud.mode === 'paused' ? '继续' : '暂停'} onClick={() => { state.current = toggleCfPause(state.current); sync(); }} />
          <Button label="重开" onClick={() => { state.current = createCfState(state.current.best); sync(); }} />
        </>}
        side={<>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span>距离 {hud.dist}</span><span>最佳 {hud.best}</span>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button label="按住飞" variant="primary" onPointerDown={() => hold(true)} onPointerUp={() => hold(false)} onPointerLeave={() => hold(false)} />
            <Button label={hud.mode === 'paused' ? '继续' : '暂停'} onClick={() => { state.current = toggleCfPause(state.current); sync(); }} />
            <Button label="重新开始" onClick={() => { state.current = createCfState(state.current.best); sync(); }} />
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>按住空格/按钮上升，松开下降 · P 暂停 · R 重开。最佳距离保存在本机。</p>}
      >
        <canvas
          ref={canvas}
          width={CF_W}
          height={CF_H}
          tabIndex={0}
          aria-label="直升机穿洞"
          onPointerDown={(e) => { e.preventDefault(); hold(true); }}
          onPointerUp={() => hold(false)}
          onPointerCancel={() => hold(false)}
          style={immersive
            ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }
            : { width: '100%', maxWidth: CF_W, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }}
        />
      </ImmersiveFrame>
    </Page>
  );
}
