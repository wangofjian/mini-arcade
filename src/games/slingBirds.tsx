import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { SP_GROUND, SP_HEIGHT, SP_SLING, SP_WIDTH } from '../rules/slingPhysics';
import {
  SBIRD_LEVEL_COUNT, SBIRD_LEVELS, clearSbirdLevel, createSbirdMatch, loadSbirdSave, livingTargets, saveSbirdProgress,
  sbirdAbility, sbirdAim, sbirdLaunch, stepSbird, type SbBirdMatch,
} from '../rules/slingBirds';

const CW = SP_WIDTH;
const CH = SP_HEIGHT;

export default function SlingBirds() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CW, CH, immersive, true);
  const saveRef = useRef(loadSbirdSave());
  const [screen, setScreen] = useState<'select' | 'play'>('select');
  const match = useRef<SbBirdMatch | null>(null);
  const pull = useRef<{ x: number; y: number } | null>(null);
  const [hud, setHud] = useState({ message: '', phase: 'aim', unlocked: saveRef.current.unlocked, stars: saveRef.current.stars });
  const sync = () => {
    const m = match.current;
    setHud({
      message: m?.message ?? '',
      phase: m?.phase ?? 'aim',
      unlocked: saveRef.current.unlocked,
      stars: [...saveRef.current.stars],
    });
  };
  const startLevel = (i: number) => {
    if (i + 1 > saveRef.current.unlocked) return;
    match.current = createSbirdMatch(i);
    setScreen('play');
    sync();
  };
  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const toWorld = (clientX: number, clientY: number) => {
      const rect = c.getBoundingClientRect();
      return {
        x: ((clientX - rect.left) / rect.width) * CW,
        y: ((clientY - rect.top) / rect.height) * CH,
      };
    };
    const onDown = (e: PointerEvent) => {
      if (screen === 'select') {
        const p = toWorld(e.clientX, e.clientY);
        const col = Math.floor((p.x - 40) / 230);
        const row = Math.floor((p.y - 120) / 110);
        if (col >= 0 && col < 4 && row >= 0 && row < 2) startLevel(row * 4 + col);
        return;
      }
      const m = match.current; if (!m) return;
      if (m.phase === 'fly') { match.current = sbirdAbility(m); sync(); return; }
      if (m.phase !== 'aim') return;
      c.setPointerCapture(e.pointerId);
      pull.current = toWorld(e.clientX, e.clientY);
      match.current = sbirdAim(m, pull.current.x, pull.current.y);
      sync();
    };
    const onMove = (e: PointerEvent) => {
      if (!pull.current || !match.current || match.current.phase !== 'aim') return;
      pull.current = toWorld(e.clientX, e.clientY);
      match.current = sbirdAim(match.current, pull.current.x, pull.current.y);
    };
    const onUp = (e: PointerEvent) => {
      if (!pull.current || !match.current || match.current.phase !== 'aim') { pull.current = null; return; }
      const p = toWorld(e.clientX, e.clientY);
      match.current = sbirdLaunch(match.current, p.x, p.y);
      pull.current = null;
      sync();
    };
    c.addEventListener('pointerdown', onDown);
    c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);
    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033); last = t;
      if (screen === 'play' && match.current) {
        const prev = match.current;
        match.current = stepSbird(prev, dt);
        if (match.current.phase === 'won' && prev.phase !== 'won') {
          saveRef.current = clearSbirdLevel(saveRef.current, match.current.level, match.current.stars, match.current.score);
          saveSbirdProgress(saveRef.current);
          sync();
        } else if (match.current.phase !== prev.phase) sync();
      }
      // draw
      const sky = ctx.createLinearGradient(0, 0, 0, CH);
      sky.addColorStop(0, '#87ceeb'); sky.addColorStop(1, '#c8e6c9');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, CW, CH);
      ctx.fillStyle = '#66bb6a'; ctx.fillRect(0, SP_GROUND, CW, CH - SP_GROUND);
      if (screen === 'select') {
        ctx.fillStyle = '#1b2'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('弹弓飞鸟', CW / 2, 58);
        ctx.font = '15px sans-serif'; ctx.fillText('拉弓弹射，打落堡垒里的小圆兽。飞行中点一下发动技能。', CW / 2, 88);
        SBIRD_LEVELS.forEach((lv, i) => {
          const col = i % 4, row = Math.floor(i / 4);
          const x = 40 + col * 230, y = 120 + row * 110;
          const locked = i + 1 > saveRef.current.unlocked;
          ctx.fillStyle = locked ? '#cfd8dc' : '#fff8e1';
          ctx.beginPath(); ctx.roundRect(x, y, 214, 94, 10); ctx.fill();
          ctx.fillStyle = '#222'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText((locked ? '锁定 ' : '') + (i + 1) + ' ' + lv.name, x + 14, y + 34);
          const stars = saveRef.current.stars[i] ?? 0;
          ctx.fillStyle = '#ef6c00'; ctx.font = '14px sans-serif';
          ctx.fillText(stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : locked ? '先过上一关' : '尚未挑战', x + 14, y + 64);
        });
      } else if (match.current) {
        const m = match.current;
        // sling
        ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(SP_SLING.x - 18, SP_SLING.y - 40); ctx.lineTo(SP_SLING.x, SP_SLING.y); ctx.lineTo(SP_SLING.x + 18, SP_SLING.y - 40); ctx.stroke();
        if (m.phase === 'aim' && pull.current) {
          ctx.strokeStyle = '#ffffff88'; ctx.setLineDash([6, 6]);
          ctx.beginPath(); ctx.moveTo(SP_SLING.x, SP_SLING.y); ctx.lineTo(pull.current.x, pull.current.y); ctx.stroke();
          ctx.setLineDash([]);
          for (const p of m.traj) { ctx.fillStyle = '#fff6'; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill(); }
        }
        const matColor: Record<string, string> = { wood: '#a1887f', glass: '#81d4fa', stone: '#90a4ae', ceramic: '#ffb74d', cork: '#ef5350', iron: '#5c6bc0', rubber: '#ab47bc', ground: '#0000' };
        for (const b of m.world.bodies) {
          if (b.destroyed || b.material === 'ground') continue;
          ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.angle);
          ctx.fillStyle = matColor[b.material] || '#ccc';
          if (b.shape === 'circle') { ctx.beginPath(); ctx.arc(0, 0, b.radius, 0, Math.PI * 2); ctx.fill(); if (b.isTarget) { ctx.fillStyle = '#5d4037'; ctx.beginPath(); ctx.arc(4, -3, 3, 0, Math.PI * 2); ctx.fill(); } }
          else { ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2); }
          ctx.restore();
        }
        ctx.fillStyle = '#1b2'; ctx.font = '16px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(SBIRD_LEVELS[m.level].name + ' · ' + m.flock[m.index] + ' (' + (m.index + 1) + '/' + m.flock.length + ')', 16, 28);
        ctx.fillText(m.message, 16, 50);
        ctx.fillText('剩余目标 ' + livingTargets(m.world).length, 16, 72);
        if (m.phase === 'won' || m.phase === 'lost') {
          ctx.fillStyle = '#000a'; ctx.fillRect(CW / 2 - 160, 180, 320, 120);
          ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = 'bold 24px sans-serif';
          ctx.fillText(m.phase === 'won' ? m.stars + ' 星通关' : '再试一次', CW / 2, 230);
          ctx.font = '14px sans-serif'; ctx.fillText('点「选关」返回', CW / 2, 265);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener('pointerdown', onDown);
      c.removeEventListener('pointermove', onMove);
      c.removeEventListener('pointerup', onUp);
      c.removeEventListener('pointercancel', onUp);
    };
  }, [screen]);
  return (
    <Page title="弹弓飞鸟" summary="拉弓弹射原创小鸟，飞行中发动技能，打落堡垒里的小圆兽。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。迅羽普通撞、分羽一分为三、冲羽加速、爆羽爆炸。和弹射工坊是不同的一款。</p>}
        hudStats={<><span>{hud.phase}</span><span>已解锁 {hud.unlocked}/{SBIRD_LEVEL_COUNT}</span></>}
        hudActions={<>
          <Button label="选关" onClick={() => { setScreen('select'); match.current = null; sync(); }} />
          <Button label="重开本关" onClick={() => { if (match.current) startLevel(match.current.level); }} />
          <Button label="技能" variant="primary" onClick={() => { if (match.current) { match.current = sbirdAbility(match.current); sync(); } }} />
        </>}
        side={<>
          <p style={{ margin: 0, textAlign: 'center', color: theme.text.secondary }}>{hud.message || '选择关卡开始'}</p>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Button label="选关列表" onClick={() => { setScreen('select'); match.current = null; sync(); }} />
            <Button label="重开" onClick={() => { if (match.current) startLevel(match.current.level); }} />
            <Button label="发动技能" variant="primary" onClick={() => { if (match.current) { match.current = sbirdAbility(match.current); sync(); } }} />
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>拖动拉弓松手发射 · 飞行中点画面发动技能 · 进度保存在本机</p>}
      >
        <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="弹弓飞鸟"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: 960, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
