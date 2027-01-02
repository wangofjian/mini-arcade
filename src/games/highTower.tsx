import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  HT_H, HT_W, HT_PH, HT_PW, createHtState, loadHtSave, saveHtBest, setHtInput, startHt, stepHt, toggleHtPause, type HtState,
} from '../rules/highTower';

export default function HighTower() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, HT_W, HT_H, immersive, true);
  const state = useRef<HtState>(createHtState(loadHtSave().best));
  const keys = useRef({ left: false, right: false, jump: false });
  const [hud, setHud] = useState({ mode: 'ready' as HtState['mode'], floor: 0, best: state.current.best });
  const sync = () => setHud({ mode: state.current.mode, floor: state.current.floor, best: state.current.best });
  const apply = () => { state.current = setHtInput(state.current, keys.current.left, keys.current.right, keys.current.jump); };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const down = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.current.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { keys.current.jump = true; e.preventDefault(); }
      if (e.code === 'KeyP' && !e.repeat) state.current = toggleHtPause(state.current);
      if (e.code === 'KeyR' && !e.repeat) state.current = createHtState(state.current.best);
      apply(); sync();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.current.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.current.jump = false;
      apply();
    };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const colors: Record<string, string> = { normal: '#6aa84f', ice: '#a0e0ff', spike: '#cc4125', beltL: '#3d85c6', beltR: '#3d85c6', moving: '#b07cff' };
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      apply();
      const prev = state.current;
      if (prev.mode === 'ready') state.current = startHt(prev);
      state.current = stepHt(state.current, dt);
      if (state.current.mode === 'over' && prev.mode === 'play') saveHtBest(state.current.best);
      if (state.current.floor !== prev.floor || state.current.mode !== prev.mode) sync();
      const s = state.current;
      ctx.fillStyle = '#0f1c2e'; ctx.fillRect(0, 0, HT_W, HT_H);
      ctx.save(); ctx.translate(0, s.camY);
      for (const p of s.plats) {
        ctx.fillStyle = colors[p.kind] || '#888';
        ctx.fillRect(p.x, p.y, p.w, 12);
      }
      ctx.fillStyle = '#ffd54f'; ctx.fillRect(s.x, s.y, HT_PW, HT_PH);
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(s.floor + ' 层', HT_W / 2, 36);
      if (s.mode === 'over') {
        ctx.fillStyle = '#000b'; ctx.fillRect(20, 200, HT_W - 40, 120);
        ctx.fillStyle = '#fff'; ctx.fillText('掉下去了 · 最佳 ' + s.best, HT_W / 2, 260);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  const hold = (k: 'left' | 'right' | 'jump', v: boolean) => { keys.current[k] = v; apply(); };
  return (
    <Page title="是男人就上100层" summary="左右移动加跳跃，一层层往上爬。和深井相反：这是向上跳。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。往上跳，镜头跟着升。别掉出画面。</p>}
        hudStats={<><span>{hud.floor} 层</span><span>最佳 {hud.best}</span></>}
        hudActions={<>
          <Button label="◀" onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)} />
          <Button label="跳" variant="primary" onPointerDown={() => hold('jump', true)} onPointerUp={() => hold('jump', false)} onPointerLeave={() => hold('jump', false)} />
          <Button label="▶" onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)} />
          <Button label="重开" onClick={() => { state.current = createHtState(state.current.best); sync(); }} />
        </>}
        side={<div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <span>{hud.floor} 层 · 最佳 {hud.best}</span>
          <Button label="◀" onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)} />
          <Button label="跳" variant="primary" onPointerDown={() => hold('jump', true)} onPointerUp={() => hold('jump', false)} onPointerLeave={() => hold('jump', false)} />
          <Button label="▶" onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)} />
          <Button label="重新开始" onClick={() => { state.current = createHtState(state.current.best); sync(); }} />
        </div>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>左右移动，空格跳跃 · 冰面更滑 · 最高层保存在本机</p>}
      >
        <canvas ref={canvas} width={HT_W} height={HT_H} tabIndex={0} aria-label="是男人就上100层"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: HT_W, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
