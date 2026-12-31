import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  HG_H, HG_ORIGIN, HG_SHOP, HG_W, clearHgLevel, createHgLevel, hgBombRock, hgBuy, hgFire, hgLeaveShop,
  hgTip, hgTogglePause, loadHgSave, saveHgProgress, stepHg, type HgShopId, type HgState,
} from '../rules/hookGold';

const CW = HG_W;
const CH = HG_H;
const KIND_COLOR: Record<string, string> = {
  gold: '#f5c542', goldBig: '#f0a020', rock: '#9e9e9e', bag: '#8d6e63', diamond: '#4fc3f7',
};

export default function HookGold() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CW, CH, immersive, true);
  const saveRef = useRef(loadHgSave());
  const state = useRef<HgState>(createHgLevel(Math.min(saveRef.current.unlocked - 1, 5)));
  const [hud, setHud] = useState({ score: 0, goal: 0, time: 0, msg: '', phase: 'swing', coins: 0, level: 0, bombs: 0 });
  const sync = () => {
    const s = state.current;
    setHud({ score: s.score, goal: s.goal, time: Math.ceil(s.timeLeft), msg: s.message, phase: s.phase, coins: s.coins, level: s.level, bombs: s.buffs.bombs });
  };

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0; let last = 0;
    const onDown = () => {
      if (state.current.phase === 'shop') return;
      state.current = hgFire(state.current);
      sync();
    };
    c.addEventListener('pointerdown', onDown);
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05); last = t;
      const prev = state.current;
      state.current = stepHg(prev, dt);
      if (state.current.phase === 'shop' && prev.phase !== 'shop') {
        saveRef.current = clearHgLevel(saveRef.current, prev.level, prev.score);
        saveHgProgress(saveRef.current);
        sync();
      } else if (state.current.phase === 'won' && prev.phase !== 'won') {
        saveRef.current = clearHgLevel(saveRef.current, prev.level, prev.score);
        saveHgProgress(saveRef.current);
        sync();
      } else if (state.current.phase !== prev.phase || Math.floor(state.current.timeLeft) !== Math.floor(prev.timeLeft)) sync();

      const s = state.current;
      ctx.fillStyle = '#1a237e'; ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = '#4e342e'; ctx.fillRect(0, 40, CW, CH - 40);
      // soil texture
      ctx.fillStyle = '#3e2723';
      for (let y = 80; y < CH; y += 28) for (let x = 10; x < CW; x += 34) {
        ctx.fillRect(x, y, 18, 10);
      }
      for (const it of s.items) {
        if (it.taken && s.caught?.id !== it.id) continue;
        const draw = s.caught?.id === it.id ? s.caught : it;
        ctx.fillStyle = KIND_COLOR[draw.kind] || '#ccc';
        ctx.beginPath(); ctx.arc(draw.x, draw.y, draw.r, 0, Math.PI * 2); ctx.fill();
        if (draw.kind === 'diamond') {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(draw.x, draw.y - draw.r); ctx.lineTo(draw.x + draw.r * 0.7, draw.y); ctx.lineTo(draw.x, draw.y + draw.r); ctx.lineTo(draw.x - draw.r * 0.7, draw.y); ctx.closePath(); ctx.stroke();
        }
      }
      const tipX = HG_ORIGIN.x + Math.sin(s.angle) * s.len;
      const tipY = HG_ORIGIN.y + Math.cos(s.angle) * s.len;
      ctx.strokeStyle = '#ffecb3'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(HG_ORIGIN.x, HG_ORIGIN.y); ctx.lineTo(tipX, tipY); ctx.stroke();
      ctx.fillStyle = '#ffc107'; ctx.beginPath(); ctx.arc(tipX, tipY, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = '14px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('第' + (s.level + 1) + '关  ' + s.score + '/' + s.goal + '  ⏱' + Math.ceil(s.timeLeft) + '  金币' + s.coins, 10, 24);
      ctx.font = '12px sans-serif'; ctx.fillText(s.message, 10, CH - 12);

      if (s.phase === 'shop') {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = '#fff8e1'; ctx.beginPath(); ctx.roundRect(24, 70, CW - 48, 340, 14); ctx.fill();
        ctx.fillStyle = '#1b2b34'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('关间商店', CW / 2, 100);
        ctx.font = '13px sans-serif'; ctx.fillText('金币 ' + s.coins + ' · 买好物再进下一关', CW / 2, 124);
        HG_SHOP.forEach((item, i) => {
          const y = 150 + i * 52;
          ctx.fillStyle = s.coins >= item.cost ? '#fff' : '#eceff1';
          ctx.beginPath(); ctx.roundRect(40, y, CW - 80, 44, 8); ctx.fill();
          ctx.fillStyle = '#222'; ctx.textAlign = 'left'; ctx.font = 'bold 14px sans-serif';
          ctx.fillText(item.name + '  ¥' + item.cost, 54, y + 18);
          ctx.font = '12px sans-serif'; ctx.fillStyle = '#546e7a';
          ctx.fillText(item.desc, 54, y + 34);
        });
        ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.roundRect(40, 365, CW - 80, 36, 8); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 14px sans-serif';
        ctx.fillText('进入下一关', CW / 2, 388);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); c.removeEventListener('pointerdown', onDown); };
  }, []);

  const buy = (id: HgShopId) => { state.current = hgBuy(state.current, id); sync(); };
  const leaveShop = () => { state.current = hgLeaveShop(state.current); sync(); };

  // shop tap regions via buttons below for reliability on mobile
  return (
    <Page title="挂钩淘金" summary="钩子摆动抓金块石头，限时达标；关间可用金币买道具。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。点画面放钩。钻石分高体重轻；过关后可进商店。</p>}
        hudStats={<><span>{hud.score}/{hud.goal}</span><span>{hud.time}s</span><span>币{hud.coins}</span></>}
        hudActions={<>
          <Button label="暂停" onClick={() => { state.current = hgTogglePause(state.current); sync(); }} />
          <Button label="提示" onClick={() => { state.current = { ...state.current, message: hgTip(state.current) }; sync(); }} />
          {hud.bombs > 0 && <Button label="炸石头" onClick={() => { state.current = hgBombRock(state.current); sync(); }} />}
          <Button label="重开本关" onClick={() => { state.current = createHgLevel(state.current.level, state.current.coins); sync(); }} />
        </>}
        side={hud.phase === 'shop' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
            <span>关间商店 · 金币 {hud.coins}</span>
            {HG_SHOP.map((item) => (
              <Button key={item.id} label={item.name + ' ¥' + item.cost} onClick={() => buy(item.id)} />
            ))}
            <Button label="进入下一关" variant="primary" onClick={leaveShop} />
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button label="放钩" variant="primary" onClick={() => { state.current = hgFire(state.current); sync(); }} />
            <Button label="暂停" onClick={() => { state.current = hgTogglePause(state.current); sync(); }} />
            {hud.bombs > 0 && <Button label="炸石头" onClick={() => { state.current = hgBombRock(state.current); sync(); }} />}
            <Button label="提示" onClick={() => { state.current = { ...state.current, message: hgTip(state.current) }; sync(); }} />
          </div>
        )}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>点画面或按「放钩」· 关间商店买下一关增益 · 进度保存在本机</p>}
      >
        <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="挂钩淘金"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: CW, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
