import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  OT_COLOR_HEX, createOtState, loadOtSave, otPointAt, saveOtBest, shootOt, startOt, stepOt, toggleOtPause, type OtState,
} from '../rules/orbTrack';

const W = 360, H = 520;

export default function OrbTrack() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const state = useRef<OtState>(createOtState(loadOtSave().best));
  const [hud, setHud] = useState({ score: 0, best: state.current.best, mode: state.current.mode, ammo: 0, queue: 0 });
  const sync = () => setHud({ score: state.current.score, best: state.current.best, mode: state.current.mode, ammo: state.current.ammo, queue: state.current.queue });
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const s = state.current.mode === 'ready' || state.current.mode === 'over' || state.current.mode === 'won' ? startOt(state.current) : state.current;
        // shoot at nearest orb dist under crosshair mid path
        const target = s.orbs[Math.floor(s.orbs.length / 2)]?.dist ?? 200;
        state.current = shootOt(s.mode === 'play' ? s : { ...s, mode: 'play' }, target);
        sync(); e.preventDefault();
      }
      if (e.code === 'KeyP' && !e.repeat) { state.current = toggleOtPause(state.current); sync(); }
      if (e.code === 'KeyR' && !e.repeat) { state.current = createOtState(state.current.best); sync(); }
    };
    window.addEventListener('keydown', key);
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      const prev = state.current;
      if (prev.mode === 'ready') { /* wait */ }
      else state.current = stepOt(prev, dt);
      if ((state.current.mode === 'over' || state.current.mode === 'won') && prev.mode === 'play') saveOtBest(state.current.best);
      if (state.current.score !== prev.score || state.current.mode !== prev.mode) sync();
      const s = state.current;
      ctx.fillStyle = '#1b1f2a'; ctx.fillRect(0, 0, W, H);
      // path guide
      ctx.strokeStyle = '#333'; ctx.lineWidth = 18; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let d = 0; d < s.pathLen; d += 8) {
        const p = otPointAt(d);
        if (d === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      for (const o of s.orbs) {
        const p = otPointAt(o.dist);
        ctx.fillStyle = OT_COLOR_HEX[o.color];
        ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = OT_COLOR_HEX[s.ammo];
      ctx.beginPath(); ctx.arc(W / 2, H - 50, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = OT_COLOR_HEX[s.queue];
      ctx.beginPath(); ctx.arc(W / 2 + 40, H - 50, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(String(s.score), W / 2, 36);
      if (s.mode !== 'play') {
        ctx.fillStyle = '#000b'; ctx.fillRect(40, 200, W - 80, 110);
        ctx.fillStyle = '#fff'; ctx.fillText(s.mode === 'ready' ? '点轨道发射' : s.mode === 'won' ? '清空！' : s.mode === 'paused' ? '暂停' : '进洞了', W / 2, 250);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, []);
  const fireAt = (clientX: number, clientY: number) => {
    const c = canvas.current; if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    let best = state.current.orbs[0]?.dist ?? 120;
    let bestD = 1e9;
    for (const o of state.current.orbs) {
      const p = otPointAt(o.dist);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = o.dist; }
    }
    let s = state.current;
    if (s.mode !== 'play') s = startOt(s);
    state.current = shootOt({ ...s, mode: 'play' }, best);
    sync();
  };
  return (
    <Page title="彩珠轨道" summary="发射彩珠，三个同色消除，别让珠子滚进洞。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。点轨道上的珠串位置插入当前颜色。</p>}
        hudStats={<><span>得分 {hud.score}</span><span>最佳 {hud.best}</span></>}
        hudActions={<>
          <Button label={hud.mode === 'ready' ? '开始' : '重开'} variant="primary" onClick={() => { state.current = hud.mode === 'ready' ? startOt(state.current) : createOtState(state.current.best); sync(); }} />
        </>}
        side={<div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <span>得分 {hud.score} · 最佳 {hud.best}</span>
          <Button label="开始 / 重开" variant="primary" onClick={() => { state.current = createOtState(state.current.best); state.current = startOt(state.current); sync(); }} />
        </div>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>点珠串插入 · 最高分保存在本机</p>}
      >
        <canvas ref={canvas} width={W} height={H} tabIndex={0} aria-label="彩珠轨道"
          onPointerDown={(e) => { e.preventDefault(); fireAt(e.clientX, e.clientY); }}
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
