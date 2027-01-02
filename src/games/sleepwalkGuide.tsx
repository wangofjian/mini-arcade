import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  SG_LEVEL_COUNT, SG_TH, SG_TW, clearSgLevel, createSgLevel, loadSgSave, resetSg, saveSgProgress, sgToggleAt, startSg, stepSg, type SgState,
} from '../rules/sleepwalkGuide';

const TW = 22;
const CW = SG_TW * TW;
const CH = SG_TH * TW;

export default function SleepwalkGuide() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CW, CH, immersive, true);
  const saveRef = useRef(loadSgSave());
  const [level, setLevel] = useState(0);
  const state = useRef<SgState>(createSgLevel(0));
  const [hud, setHud] = useState({ phase: 'ready', message: '', unlocked: 1 });
  const sync = () => setHud({ phase: state.current.phase, message: state.current.message, unlocked: saveRef.current.unlocked });
  useEffect(() => { sync(); }, [level]);
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, acc = 0, last = 0;
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05); last = t;
      if (state.current.phase === 'run') {
        acc += dt;
        if (acc > 0.28) { acc = 0; const prev = state.current; state.current = stepSg(prev);
          if (state.current.phase === 'won' && prev.phase !== 'won') {
            saveRef.current = clearSgLevel(saveRef.current, state.current.level);
            saveSgProgress(saveRef.current);
          }
          sync();
        }
      }
      const s = state.current;
      for (let y = 0; y < SG_TH; y++) for (let x = 0; x < SG_TW; x++) {
        const tile = s.grid[y][x];
        ctx.fillStyle = tile === '#' ? '#333' : tile === 'X' ? '#a33' : tile === 'G' ? '#3a3' : tile === 'B' ? '#654' : '#2a3a4a';
        ctx.fillRect(x * TW, y * TW, TW - 1, TW - 1);
      }
      for (const g of s.gadgets) {
        ctx.fillStyle = g.kind === 'turn' ? '#f1c232' : g.kind === 'stop' ? '#c27ba0' : g.on ? '#6aa84f' : '#999';
        ctx.fillRect(g.x * TW + 3, g.y * TW + 3, TW - 7, TW - 7);
      }
      ctx.fillStyle = '#ffe082';
      ctx.beginPath(); ctx.arc(s.x * TW + TW / 2, s.y * TW + TW / 2, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '12px sans-serif'; ctx.fillText(s.message, 8, CH - 8);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [level]);
  const click = (e: { currentTarget: HTMLCanvasElement; clientX: number; clientY: number }) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * SG_TW);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * SG_TH);
    state.current = sgToggleAt(state.current, x, y);
    sync();
  };
  return (
    <Page title="梦游先生" summary="角色自己往前走，你点机关让他安全到家。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。黄=转向，粉=停步，桥要先打开。点机关后再出发。</p>}
        hudStats={<><span>关 {level + 1}</span><span>{hud.phase}</span></>}
        hudActions={<>
          <Button label="出发" variant="primary" onClick={() => { state.current = startSg(state.current); sync(); }} />
          <Button label="重置" onClick={() => { state.current = resetSg(state.current); sync(); }} />
        </>}
        side={<>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {Array.from({ length: SG_LEVEL_COUNT }, (_, i) => (
              <Button key={i} label={'关' + (i + 1)} variant={i === level ? 'primary' : 'quiet'} disabled={i + 1 > hud.unlocked}
                onClick={() => { setLevel(i); state.current = createSgLevel(i); sync(); }} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <Button label="出发" variant="primary" onClick={() => { state.current = startSg(state.current); sync(); }} />
            <Button label="重置本关" onClick={() => { state.current = resetSg(state.current); sync(); }} />
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>点机关切换 · 关卡进度保存在本机</p>}
      >
        <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="梦游先生" onPointerDown={click}
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: CW, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
