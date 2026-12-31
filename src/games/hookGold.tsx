import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  HG_H, HG_LEVEL_COUNT, HG_ORIGIN, HG_W, clearHgLevel, createHgLevel, hgFire, hgTogglePause, loadHgSave, saveHgProgress, stepHg, type HgState,
} from '../rules/hookGold';

export default function HookGold() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, HG_W, HG_H, immersive, true);
  const saveRef = useRef(loadHgSave());
  const [level, setLevel] = useState(0);
  const state = useRef<HgState>(createHgLevel(0));
  const [hud, setHud] = useState({ score: 0, goal: 0, time: 0, phase: '', unlocked: saveRef.current.unlocked });
  const sync = () => setHud({ score: state.current.score, goal: state.current.goal, time: Math.ceil(state.current.timeLeft), phase: state.current.phase, unlocked: saveRef.current.unlocked });
  const goLevel = (i: number) => { if (i + 1 > saveRef.current.unlocked) return; setLevel(i); state.current = createHgLevel(i); sync(); };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) { state.current = hgFire(state.current); sync(); e.preventDefault(); }
      if (e.code === 'KeyP' && !e.repeat) { state.current = hgTogglePause(state.current); sync(); }
    };
    window.addEventListener('keydown', key);
    const colors: Record<string, string> = { gold: '#f1c232', goldBig: '#ffd966', rock: '#888', bag: '#c27ba0', diamond: '#6d9eeb' };
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      const prev = state.current;
      state.current = stepHg(prev, dt);
      if (state.current.phase === 'won' && prev.phase !== 'won') {
        saveRef.current = clearHgLevel(saveRef.current, state.current.level, state.current.score);
        saveHgProgress(saveRef.current);
      }
      if (state.current.phase !== prev.phase || Math.ceil(state.current.timeLeft) !== Math.ceil(prev.timeLeft) || state.current.score !== prev.score) sync();
      const s = state.current;
      ctx.fillStyle = '#3d2914'; ctx.fillRect(0, 0, HG_W, HG_H);
      ctx.fillStyle = '#5a3a1a'; ctx.fillRect(0, 0, HG_W, 90);
      for (const it of s.items) {
        if (it.taken) continue;
        ctx.fillStyle = colors[it.kind];
        ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill();
      }
      const tipX = HG_ORIGIN.x + Math.sin(s.angle) * s.len;
      const tipY = HG_ORIGIN.y + Math.cos(s.angle) * s.len;
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(HG_ORIGIN.x, HG_ORIGIN.y); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.fillStyle = '#ccc'; ctx.beginPath(); ctx.arc(tipX, tipY, 6, 0, Math.PI * 2); ctx.fill();
      if (s.caught) {
        ctx.fillStyle = colors[s.caught.kind];
        ctx.beginPath(); ctx.arc(tipX, tipY + s.caught.r, s.caught.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ctx.font = '14px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('分 ' + s.score + '/' + s.goal + '  时间 ' + Math.ceil(s.timeLeft), 12, 24);
      ctx.fillText(s.message, 12, 44);
      if (s.phase === 'won' || s.phase === 'lost') {
        ctx.fillStyle = '#000b'; ctx.fillRect(30, 200, HG_W - 60, 100);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 20px sans-serif';
        ctx.fillText(s.phase === 'won' ? '过关！' : '失败', HG_W / 2, 250);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, [level]);
  return (
    <Page title="挂钩淘金" summary="钩子左右摆，点一下放出，限时凑够分数过关。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。金子分高，石头又沉又便宜。钻石最香。</p>}
        hudStats={<><span>{hud.score}/{hud.goal}</span><span>{hud.time}s</span></>}
        hudActions={<>
          <Button label="放钩" variant="primary" onClick={() => { state.current = hgFire(state.current); sync(); }} />
          <Button label="重开本关" onClick={() => { state.current = createHgLevel(level); sync(); }} />
        </>}
        side={<>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {Array.from({ length: HG_LEVEL_COUNT }, (_, i) => (
              <Button key={i} label={'关' + (i + 1)} variant={i === level ? 'primary' : 'quiet'} onClick={() => goLevel(i)} disabled={i + 1 > hud.unlocked} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
            <span>分数 {hud.score}/{hud.goal} · {hud.time}s</span>
            <Button label="放钩 / 空格" variant="primary" onClick={() => { state.current = hgFire(state.current); sync(); }} />
            <Button label="重开" onClick={() => { state.current = createHgLevel(level); sync(); }} />
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>点画面或空格放钩 · 关卡进度保存在本机</p>}
      >
        <canvas ref={canvas} width={HG_W} height={HG_H} tabIndex={0} aria-label="挂钩淘金"
          onPointerDown={(e) => { e.preventDefault(); state.current = hgFire(state.current); sync(); }}
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: HG_W, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
