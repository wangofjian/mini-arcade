import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  SB_H, SB_LEVEL_COUNT, SB_W, clearSbLevel, createSbLevel, loadSbSave, saveSbProgress, setSbInput, startSb, stepSb, toggleSbPause, type SbState,
} from '../rules/stickBrawl';

export default function StickBrawl() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, SB_W, SB_H, immersive, true);
  const saveRef = useRef(loadSbSave());
  const [level, setLevel] = useState(0);
  const state = useRef<SbState>(createSbLevel(0));
  const keys = useRef({ left: false, right: false, jump: false, attack: false });
  const [hud, setHud] = useState({ phase: 'ready', hp: 5, wave: 0, unlocked: saveRef.current.unlocked });
  const sync = () => setHud({ phase: state.current.phase, hp: state.current.player.hp, wave: state.current.wave, unlocked: saveRef.current.unlocked });
  const apply = () => { state.current = setSbInput(state.current, keys.current.left, keys.current.right, keys.current.jump, keys.current.attack); };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const down = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.current.right = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { keys.current.jump = true; e.preventDefault(); }
      if (e.code === 'KeyJ' || e.code === 'KeyK') keys.current.attack = true;
      if (e.code === 'Enter' && !e.repeat) { state.current = startSb(state.current); sync(); }
      if (e.code === 'KeyP') state.current = toggleSbPause(state.current);
      apply(); sync();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.current.right = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.current.jump = false;
      if (e.code === 'KeyJ' || e.code === 'KeyK') keys.current.attack = false;
      apply();
    };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up);
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      apply();
      const prev = state.current;
      state.current = stepSb(prev, dt);
      if (state.current.phase === 'won' && prev.phase !== 'won') {
        saveRef.current = clearSbLevel(saveRef.current, state.current.level);
        saveSbProgress(saveRef.current);
        sync();
      }
      if (state.current.phase !== prev.phase || state.current.player.hp !== prev.player.hp) sync();
      const s = state.current;
      ctx.fillStyle = '#202428'; ctx.fillRect(0, 0, SB_W, SB_H);
      ctx.fillStyle = '#3e4a3c'; ctx.fillRect(0, 220, SB_W, 50);
      // player stick
      const drawStick = (x: number, y: number, facing: number, color: string, attacking: boolean) => {
        ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x, y); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - 38, 6, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + facing * (attacking ? 22 : 12), y - 18); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 18); ctx.moveTo(x, y); ctx.lineTo(x + 8, y + 18); ctx.stroke();
      };
      drawStick(s.player.x, s.player.y, s.player.facing, '#7ec8ff', s.player.attackT > 0.1);
      for (const e of s.enemies) drawStick(e.x, e.y, e.facing, '#ff8a80', e.attackT > 0.5);
      ctx.fillStyle = '#fff'; ctx.font = '14px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('HP ' + s.player.hp + '  波次 ' + s.wave + '/' + s.waves, 12, 20);
      if (s.phase !== 'play') {
        ctx.fillStyle = '#000b'; ctx.fillRect(80, 90, SB_W - 160, 80);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 18px sans-serif';
        ctx.fillText(s.phase === 'ready' ? '点开始' : s.phase === 'won' ? '过关！' : s.phase === 'paused' ? '暂停' : '失败', SB_W / 2, 135);
      }
      keys.current.attack = false; keys.current.jump = false;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [level]);
  const hold = (k: keyof typeof keys.current, v: boolean) => { keys.current[k] = v; apply(); };
  return (
    <Page title="闪客快打" summary="横版火柴人近战，打倒一波波敌人过关。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。左右移动，跳，出拳。手机用下方按钮。</p>}
        hudStats={<><span>HP {hud.hp}</span><span>波 {hud.wave}</span></>}
        hudActions={<>
          <Button label="◀" onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)} />
          <Button label="▶" onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)} />
          <Button label="跳" onClick={() => hold('jump', true)} />
          <Button label="打" variant="primary" onClick={() => hold('attack', true)} />
          <Button label="开始" onClick={() => { state.current = startSb(state.current); sync(); }} />
        </>}
        side={<>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {Array.from({ length: SB_LEVEL_COUNT }, (_, i) => (
              <Button key={i} label={'关' + (i + 1)} variant={i === level ? 'primary' : 'quiet'} disabled={i + 1 > hud.unlocked}
                onClick={() => { setLevel(i); state.current = createSbLevel(i); sync(); }} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button label="◀" onPointerDown={() => hold('left', true)} onPointerUp={() => hold('left', false)} onPointerLeave={() => hold('left', false)} />
            <Button label="▶" onPointerDown={() => hold('right', true)} onPointerUp={() => hold('right', false)} onPointerLeave={() => hold('right', false)} />
            <Button label="跳" onClick={() => { keys.current.jump = true; apply(); }} />
            <Button label="攻击" variant="primary" onClick={() => { keys.current.attack = true; apply(); }} />
            <Button label="开始/继续" onClick={() => { state.current = startSb(state.current); sync(); }} />
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>A/D 移动，空格跳，J 攻击 · 关卡进度保存在本机</p>}
      >
        <canvas ref={canvas} width={SB_W} height={SB_H} tabIndex={0} aria-label="闪客快打"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: SB_W, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
