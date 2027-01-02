import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  DS_H, DS_W, DS_PLAYER_H, DS_PLAYER_W, createDsState, loadDsSave, saveDsBest, setDsInput, startDs, stepDs, toggleDsPause, type DsState,
} from '../rules/deepShaft';

export default function DeepShaft() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, DS_W, DS_H, immersive, true);
  const state = useRef<DsState>(createDsState(loadDsSave().best));
  const keys = useRef({ left: false, right: false });
  const [hud, setHud] = useState({ mode: 'ready' as DsState['mode'], floor: 0, best: state.current.best });
  const sync = () => setHud({ mode: state.current.mode, floor: state.current.floor, best: state.current.best });
  const applyInput = () => { state.current = setDsInput(state.current, keys.current.left, keys.current.right); };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const down = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keys.current.left = true; e.preventDefault(); }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { keys.current.right = true; e.preventDefault(); }
      if (e.code === 'Space' && !e.repeat) { state.current = startDs(state.current); sync(); }
      if (e.code === 'KeyP' && !e.repeat) { state.current = toggleDsPause(state.current); sync(); }
      if (e.code === 'KeyR' && !e.repeat) { state.current = createDsState(state.current.best); sync(); }
      applyInput();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.current.right = false;
      applyInput();
    };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const colors: Record<string, string> = { normal: '#6aa84f', beltL: '#3d85c6', beltR: '#3d85c6', spring: '#f1c232', spike: '#cc4125', narrow: '#8f7c5a' };
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      applyInput();
      const prev = state.current;
      if (prev.mode === 'ready') state.current = startDs(prev);
      state.current = stepDs(state.current, dt);
      if (state.current.mode === 'over' && prev.mode === 'play') saveDsBest(state.current.best);
      if (state.current.floor !== prev.floor || state.current.mode !== prev.mode) sync();
      const s = state.current;
      ctx.fillStyle = '#121820'; ctx.fillRect(0, 0, DS_W, DS_H);
      ctx.fillStyle = '#a33'; ctx.fillRect(0, 0, DS_W, 22);
      for (const p of s.plats) {
        ctx.fillStyle = colors[p.kind] || '#888';
        ctx.fillRect(p.x, p.y, p.w, 12);
        if (p.kind === 'spike') { ctx.fillStyle = '#f66'; for (let i = 0; i < p.w; i += 10) { ctx.beginPath(); ctx.moveTo(p.x + i, p.y); ctx.lineTo(p.x + i + 5, p.y - 8); ctx.lineTo(p.x + i + 10, p.y); ctx.fill(); } }
      }
      ctx.fillStyle = '#ffe082'; ctx.fillRect(s.x, s.y, DS_PLAYER_W, DS_PLAYER_H);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(s.floor + ' 层', DS_W / 2, 48);
      if (s.mode === 'over') {
        ctx.fillStyle = '#000b'; ctx.fillRect(20, 200, DS_W - 40, 120);
        ctx.fillStyle = '#fff'; ctx.fillText('掉下去了 · 最佳 ' + s.best, DS_W / 2, 260);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);
  const hold = (dir: 'left' | 'right', v: boolean) => { keys.current[dir] = v; applyInput(); };
  return (
    <Page title="是男人就下100层" summary="平台上升，左右走位往下踩。顶部有刺，踩空或踩刺结束。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。竖井往下走，平台一直上升。别被顶到刺上。</p>}
        hudStats={<><span>{hud.floor} 层</span><span>最佳 {hud.best}</span></>}
        hudActions={<>
          <Button label="◀" onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)} />
          <Button label="▶" onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)} />
          <Button label="重开" onClick={() => { state.current = createDsState(state.current.best); sync(); }} />
        </>}
        side={<div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <span>{hud.floor} 层 · 最佳 {hud.best}</span>
          <Button label="◀ 左" onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)} />
          <Button label="右 ▶" onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)} />
          <Button label="重新开始" onClick={() => { state.current = createDsState(state.current.best); sync(); }} />
        </div>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>左右移动 · 普通/传送带/弹簧/刺/窄板 · 最高层保存在本机</p>}
      >
        <canvas ref={canvas} width={DS_W} height={DS_H} tabIndex={0} aria-label="是男人就下100层"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: DS_W, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
