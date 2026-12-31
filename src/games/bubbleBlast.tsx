import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  BB_H, BB_TILE, BB_W, bbAi, bbBomb, bbMove, createBbState, loadBbSave, saveBbSave, stepBb, toggleBbPause, type BbMode, type BbState,
} from '../rules/bubbleBlast';

const CW = BB_W * BB_TILE;
const CH = BB_H * BB_TILE;

export default function BubbleBlast() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CW, CH, immersive, true);
  const [mode, setMode] = useState<BbMode>(loadBbSave().mode);
  const state = useRef<BbState>(createBbState(mode));
  const [hud, setHud] = useState({ phase: 'play', message: '', mode });
  const sync = () => setHud({ phase: state.current.phase, message: state.current.message, mode: state.current.mode });
  const restart = (m: BbMode = mode) => { saveBbSave(m); setMode(m); state.current = createBbState(m); sync(); };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0, aiAcc = 0;
    const down = (e: KeyboardEvent) => {
      const s = state.current;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') state.current = bbMove(s, e.code.startsWith('Arrow') && s.mode === 'local' ? 1 : 0, 0, -1);
      if (e.code === 'KeyS' || e.code === 'ArrowDown') state.current = bbMove(state.current, e.code.startsWith('Arrow') && state.current.mode === 'local' ? 1 : 0, 0, 1);
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') state.current = bbMove(state.current, e.code.startsWith('Arrow') && state.current.mode === 'local' ? 1 : 0, -1, 0);
      if (e.code === 'KeyD' || e.code === 'ArrowRight') state.current = bbMove(state.current, e.code.startsWith('Arrow') && state.current.mode === 'local' ? 1 : 0, 1, 0);
      if (e.code === 'Space') { e.preventDefault(); state.current = bbBomb(state.current, 0); }
      if (e.code === 'Enter') state.current = bbBomb(state.current, 1);
      if (e.code === 'KeyP') state.current = toggleBbPause(state.current);
      if (e.code === 'KeyR') restart();
      sync();
    };
    window.addEventListener('keydown', down);
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      aiAcc += dt;
      if (aiAcc > 0.35) { aiAcc = 0; state.current = bbAi(state.current); }
      state.current = stepBb(state.current, dt);
      const s = state.current;
      ctx.fillStyle = '#234'; ctx.fillRect(0, 0, CW, CH);
      for (let y = 0; y < BB_H; y++) for (let x = 0; x < BB_W; x++) {
        const cell = s.grid[y * BB_W + x];
        if (cell === 2) ctx.fillStyle = '#555';
        else if (cell === 1) ctx.fillStyle = '#8b5a2b';
        else ctx.fillStyle = '#2a5';
        ctx.fillRect(x * BB_TILE, y * BB_TILE, BB_TILE - 1, BB_TILE - 1);
      }
      for (const b of s.bombs) {
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(b.x * BB_TILE + 14, b.y * BB_TILE + 14, 10, 0, Math.PI * 2); ctx.fill();
      }
      for (const f of s.flames) {
        ctx.fillStyle = '#f80a'; ctx.fillRect(f.x * BB_TILE, f.y * BB_TILE, BB_TILE, BB_TILE);
      }
      for (const d of s.drops) {
        const dx = d.x * BB_TILE + BB_TILE / 2, dy = d.y * BB_TILE + BB_TILE / 2;
        ctx.fillStyle = d.kind === 'range' ? '#42a5f5' : d.kind === 'bomb' ? '#ef5350' : '#66bb6a';
        ctx.beginPath(); ctx.arc(dx, dy, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(d.kind === 'range' ? '射' : d.kind === 'bomb' ? '泡' : '速', dx, dy);
      }
      const cols = ['#4fc3f7', '#ff8a65'];
      s.players.forEach((p, i) => {
        if (!p.alive) return;
        ctx.fillStyle = cols[i];
        ctx.beginPath(); ctx.arc(p.x * BB_TILE + 14, p.y * BB_TILE + 14, 11, 0, Math.PI * 2); ctx.fill();
      });
      if (s.phase === 'over') {
        ctx.fillStyle = '#000b'; ctx.fillRect(40, CH / 2 - 40, CW - 80, 80);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(s.message, CW / 2, CH / 2);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); };
  }, [mode]);
  const move = (who: 0 | 1, dx: number, dy: number) => { state.current = bbMove(state.current, who, dx, dy); sync(); };
  return (
    <Page title="泡泡爆破" summary="放泡泡炸开十字，可炸软墙、打倒对手。人机或同机双人。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。轻量放泡爆破。人机用方向键/WASD；同机双人时玩家2用方向键+回车。</p>}
        hudStats={<><span>{hud.mode === 'ai' ? '人机' : '双人'}</span><span>{hud.message}</span></>}
        hudActions={<>
          <Button label="上" onClick={() => move(0, 0, -1)} /><Button label="下" onClick={() => move(0, 0, 1)} />
          <Button label="左" onClick={() => move(0, -1, 0)} /><Button label="右" onClick={() => move(0, 1, 0)} />
          <Button label="泡泡" variant="primary" onClick={() => { state.current = bbBomb(state.current, 0); sync(); }} />
          <Button label="重开" onClick={() => restart()} />
        </>}
        side={<>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <Button label="人机" variant={mode === 'ai' ? 'primary' : 'quiet'} onClick={() => restart('ai')} />
            <Button label="同机双人" variant={mode === 'local' ? 'primary' : 'quiet'} onClick={() => restart('local')} />
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button label="↑" onClick={() => move(0, 0, -1)} /><Button label="↓" onClick={() => move(0, 0, 1)} />
            <Button label="←" onClick={() => move(0, -1, 0)} /><Button label="→" onClick={() => move(0, 1, 0)} />
            <Button label="放泡" variant="primary" onClick={() => { state.current = bbBomb(state.current, 0); sync(); }} />
            {mode === 'local' && <Button label="P2泡" onClick={() => { state.current = bbBomb(state.current, 1); sync(); }} />}
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>WASD/方向移动，空格放泡 · 玩法偏好保存在本机</p>}
      >
        <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="泡泡爆破"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: CW, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
