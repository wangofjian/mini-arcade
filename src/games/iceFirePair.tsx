import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  IF_LEVEL_COUNT, IF_TH, IF_TILE, IF_TW, clearIfLevel, createIfLevel, ifMove, loadIfSave, saveIfProgress, startIf, toggleIfPause, type IfState,
} from '../rules/iceFirePair';

const CW = IF_TW * IF_TILE;
const CH = IF_TH * IF_TILE;

export default function IceFirePair() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CW, CH, immersive, true);
  const saveRef = useRef(loadIfSave());
  const [level, setLevel] = useState(0);
  const state = useRef<IfState>(createIfLevel(0));
  const [hud, setHud] = useState({ phase: 'ready', message: '', unlocked: 1 });
  const sync = () => setHud({ phase: state.current.phase, message: state.current.message, unlocked: saveRef.current.unlocked });
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const key = (e: KeyboardEvent) => {
      let s = state.current;
      if (s.phase === 'ready') s = startIf(s);
      if (e.code === 'KeyW') s = ifMove(s, 'ice', 0, -1);
      if (e.code === 'KeyS') s = ifMove(s, 'ice', 0, 1);
      if (e.code === 'KeyA') s = ifMove(s, 'ice', -1, 0);
      if (e.code === 'KeyD') s = ifMove(s, 'ice', 1, 0);
      if (e.code === 'ArrowUp') s = ifMove(s, 'fire', 0, -1);
      if (e.code === 'ArrowDown') s = ifMove(s, 'fire', 0, 1);
      if (e.code === 'ArrowLeft') s = ifMove(s, 'fire', -1, 0);
      if (e.code === 'ArrowRight') s = ifMove(s, 'fire', 1, 0);
      if (e.code === 'KeyP') s = toggleIfPause(s);
      if (e.code === 'KeyR') s = createIfLevel(level);
      state.current = s;
      if (s.phase === 'won') { saveRef.current = clearIfLevel(saveRef.current, s.level); saveIfProgress(saveRef.current); }
      sync();
    };
    window.addEventListener('keydown', key);
    let raf = 0;
    const frame = () => {
      const s = state.current;
      for (let y = 0; y < IF_TH; y++) for (let x = 0; x < IF_TW; x++) {
        const t = s.grid[y][x];
        let col = '#2b3340';
        if (t === '#') col = '#111';
        if (t === 'W') col = '#3d85c6';
        if (t === 'L') col = '#e06666';
        if (t === 'A' || t === 'B') col = '#f6b26b';
        if (t === 'a') col = s.buttons.A ? '#2b3340' : '#999';
        if (t === 'b') col = s.buttons.B ? '#2b3340' : '#999';
        if (t === 'X') col = '#a0c4ff';
        if (t === 'Y') col = '#ffadad';
        ctx.fillStyle = col;
        ctx.fillRect(x * IF_TILE, y * IF_TILE, IF_TILE - 1, IF_TILE - 1);
      }
      ctx.fillStyle = '#90caf9'; ctx.beginPath(); ctx.arc(s.ice.x * IF_TILE + 12, s.ice.y * IF_TILE + 12, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8a65'; ctx.beginPath(); ctx.arc(s.fire.x * IF_TILE + 12, s.fire.y * IF_TILE + 12, 9, 0, Math.PI * 2); ctx.fill();
      if (s.phase === 'won' || s.phase === 'lost') {
        ctx.fillStyle = '#000b'; ctx.fillRect(60, 100, CW - 120, 70);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(s.message, CW / 2, 140);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, [level]);
  const mv = (who: 'ice' | 'fire', dx: number, dy: number) => {
    let s = state.current.phase === 'ready' ? startIf(state.current) : state.current;
    s = ifMove(s, who, dx, dy);
    state.current = s;
    if (s.phase === 'won') { saveRef.current = clearIfLevel(saveRef.current, s.level); saveIfProgress(saveRef.current); }
    sync();
  };
  return (
    <Page title="森林冰火人" summary="同屏合作：冰怕熔岩，火怕水。一起开机关到出口。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。冰用 WASD，火用方向键。手机上两套按钮。</p>}
        hudStats={<><span>关 {level + 1}</span><span>{hud.phase}</span></>}
        hudActions={<>
          <Button label="冰↑" onClick={() => mv('ice', 0, -1)} /><Button label="冰↓" onClick={() => mv('ice', 0, 1)} />
          <Button label="火↑" onClick={() => mv('fire', 0, -1)} /><Button label="火↓" onClick={() => mv('fire', 0, 1)} />
        </>}
        side={<>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {Array.from({ length: IF_LEVEL_COUNT }, (_, i) => (
              <Button key={i} label={'关' + (i + 1)} variant={i === level ? 'primary' : 'quiet'} disabled={i + 1 > hud.unlocked}
                onClick={() => { setLevel(i); state.current = createIfLevel(i); sync(); }} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
            <span>冰</span>
            <Button label="↑" onClick={() => mv('ice', 0, -1)} /><Button label="↓" onClick={() => mv('ice', 0, 1)} />
            <Button label="←" onClick={() => mv('ice', -1, 0)} /><Button label="→" onClick={() => mv('ice', 1, 0)} />
            <span>火</span>
            <Button label="↑" onClick={() => mv('fire', 0, -1)} /><Button label="↓" onClick={() => mv('fire', 0, 1)} />
            <Button label="←" onClick={() => mv('fire', -1, 0)} /><Button label="→" onClick={() => mv('fire', 1, 0)} />
            <Button label="重开" onClick={() => { state.current = createIfLevel(level); sync(); }} />
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>两套触控 · 关卡进度保存在本机</p>}
      >
        <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="森林冰火人"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: CW, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
