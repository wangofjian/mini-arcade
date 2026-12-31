import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  KT_FLOORS, KT_N, clearKt, createKtState, ktMove, loadKtSave, saveKtProgress, type KtState,
} from '../rules/keyTower';

const TW = 34;
const CW = KT_N * TW;
const CH = KT_N * TW + 70;

export default function KeyTower() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CW, CH, immersive, true);
  const saveRef = useRef(loadKtSave());
  const state = useRef<KtState>(createKtState());
  const [hud, setHud] = useState({ hp: 100, floor: 1, message: '', phase: 'play' });
  const sync = () => setHud({ hp: state.current.hero.hp, floor: state.current.hero.floor + 1, message: state.current.message, phase: state.current.phase });
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const key = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') state.current = ktMove(state.current, 0, -1);
      if (e.code === 'ArrowDown' || e.code === 'KeyS') state.current = ktMove(state.current, 0, 1);
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') state.current = ktMove(state.current, -1, 0);
      if (e.code === 'ArrowRight' || e.code === 'KeyD') state.current = ktMove(state.current, 1, 0);
      if (e.code === 'KeyR') state.current = createKtState();
      if (state.current.phase === 'won') { saveRef.current = clearKt(saveRef.current); saveKtProgress(saveRef.current); }
      sync();
    };
    window.addEventListener('keydown', key);
    let raf = 0;
    const frame = () => {
      const s = state.current;
      const floor = s.floors[s.hero.floor];
      ctx.fillStyle = '#1a1a22'; ctx.fillRect(0, 0, CW, CH);
      for (let y = 0; y < KT_N; y++) for (let x = 0; x < KT_N; x++) {
        const cell = floor[y][x];
        let col = '#2d3340';
        if (cell.tile === 'wall') col = '#111';
        if (cell.tile === 'doorY') col = '#f1c232';
        if (cell.tile === 'doorB') col = '#3d85c6';
        if (cell.tile === 'doorR') col = '#cc4125';
        if (cell.tile === 'stairs') col = '#b07cff';
        if (cell.tile === 'enemy') col = '#843';
        if (cell.tile === 'item') col = '#3a6';
        ctx.fillStyle = col;
        ctx.fillRect(x * TW, y * TW, TW - 1, TW - 1);
      }
      ctx.fillStyle = '#ffe082';
      ctx.beginPath(); ctx.arc(s.hero.x * TW + TW / 2, s.hero.y * TW + TW / 2, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '13px sans-serif'; ctx.textAlign = 'left';
      const h = s.hero;
      ctx.fillText('HP ' + h.hp + '  ATK ' + h.atk + '  DEF ' + h.def + '  层 ' + (h.floor + 1) + '/' + KT_FLOORS, 8, CH - 48);
      ctx.fillText('钥匙 黄' + h.keyY + ' 蓝' + h.keyB + ' 红' + h.keyR + '  ' + s.message, 8, CH - 28);
      ctx.fillText(s.log.slice(-1)[0] || '', 8, CH - 10);
      if (s.phase !== 'play') {
        ctx.fillStyle = '#000b'; ctx.fillRect(40, 100, CW - 80, 80);
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 20px sans-serif';
        ctx.fillText(s.phase === 'won' ? '通关！' : '失败', CW / 2, 145);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); };
  }, []);
  const mv = (dx: number, dy: number) => { state.current = ktMove(state.current, dx, dy); if (state.current.phase === 'won') { saveRef.current = clearKt(saveRef.current); saveKtProgress(saveRef.current); } sync(); };
  return (
    <Page title="钥匙高塔" summary="轻量魔塔：走格子、打怪、捡钥匙、开门上楼。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。五层小塔。算好攻防再硬拼。</p>}
        hudStats={<><span>HP {hud.hp}</span><span>层 {hud.floor}</span></>}
        hudActions={<>
          <Button label="↑" onClick={() => mv(0, -1)} /><Button label="↓" onClick={() => mv(0, 1)} />
          <Button label="←" onClick={() => mv(-1, 0)} /><Button label="→" onClick={() => mv(1, 0)} />
          <Button label="重开" onClick={() => { state.current = createKtState(); sync(); }} />
        </>}
        side={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <span>HP {hud.hp} · 层 {hud.floor}</span>
          <Button label="↑" onClick={() => mv(0, -1)} /><Button label="↓" onClick={() => mv(0, 1)} />
          <Button label="←" onClick={() => mv(-1, 0)} /><Button label="→" onClick={() => mv(1, 0)} />
          <Button label="重新开始" onClick={() => { state.current = createKtState(); sync(); }} />
        </div>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>方向键移动 · 通关进度保存在本机</p>}
      >
        <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="钥匙高塔"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: CW, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
