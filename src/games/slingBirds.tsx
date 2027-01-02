import { Page, useEffect, useRef, useState, useGrokTheme, Button } from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { SP_GROUND, SP_HEIGHT, SP_MAX_PULL, SP_SLING, SP_WIDTH } from '../rules/slingPhysics';
import {
  BIRD_KIND_HINT,
  BIRD_KIND_LABEL,
  SBIRD_LEVEL_COUNT,
  SBIRD_LEVELS,
  clearSbirdLevel,
  createSbirdMatch,
  loadSbirdSave,
  livingTargets,
  saveSbirdProgress,
  sbirdAbility,
  sbirdAim,
  sbirdLaunch,
  stepSbird,
  type BirdKind,
  type SbBirdMatch,
} from '../rules/slingBirds';

const CW = SP_WIDTH;
const CH = SP_HEIGHT;

const BIRD_FILL: Record<BirdKind, string> = {
  swift: '#ef5350',
  trio: '#42a5f5',
  dash: '#78909c',
  boom: '#ab47bc',
};

function drawSling(ctx: CanvasRenderingContext2D, pull: { x: number; y: number } | null, birdColor: string | null) {
  const baseX = SP_SLING.x;
  const baseY = SP_SLING.y + 18;
  // post
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(baseX - 8, SP_SLING.y - 8, 16, SP_GROUND - (SP_SLING.y - 8));
  // Y fork
  ctx.strokeStyle = '#4e342e';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(baseX - 28, SP_SLING.y - 52);
  ctx.lineTo(baseX - 6, SP_SLING.y - 8);
  ctx.lineTo(baseX + 6, SP_SLING.y - 8);
  ctx.lineTo(baseX + 28, SP_SLING.y - 52);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#8d6e63';
  ctx.beginPath();
  ctx.moveTo(baseX - 26, SP_SLING.y - 50);
  ctx.lineTo(baseX - 6, SP_SLING.y - 10);
  ctx.moveTo(baseX + 26, SP_SLING.y - 50);
  ctx.lineTo(baseX + 6, SP_SLING.y - 10);
  ctx.stroke();

  const left = { x: baseX - 26, y: SP_SLING.y - 50 };
  const right = { x: baseX + 26, y: SP_SLING.y - 50 };
  const pouch = pull ?? { x: baseX, y: SP_SLING.y - 6 };
  // rubber bands
  ctx.strokeStyle = '#212121';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(left.x, left.y);
  ctx.lineTo(pouch.x, pouch.y);
  ctx.lineTo(right.x, right.y);
  ctx.stroke();
  // pouch
  ctx.fillStyle = '#6d4c41';
  ctx.beginPath();
  ctx.ellipse(pouch.x, pouch.y, 14, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  if (birdColor) {
    drawBird(ctx, pouch.x, pouch.y - 2, 0, birdColor, true);
  }
  void baseY;
}

function drawBird(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, color: string, small = false) {
  const r = small ? 14 : 16;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // body
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();
  // belly
  ctx.fillStyle = '#fff3e0';
  ctx.beginPath();
  ctx.ellipse(2, 4, r * 0.55, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  // beak
  ctx.fillStyle = '#ffb300';
  ctx.beginPath();
  ctx.moveTo(r - 2, -2);
  ctx.lineTo(r + 10, 2);
  ctx.lineTo(r - 2, 6);
  ctx.closePath();
  ctx.fill();
  // eye
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(4, -5, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#212121';
  ctx.beginPath();
  ctx.arc(5.5, -5, 2, 0, Math.PI * 2);
  ctx.fill();
  // brow
  ctx.strokeStyle = '#212121';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-1, -9);
  ctx.lineTo(9, -8);
  ctx.stroke();
  // tail feathers
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-r + 2, 0);
  ctx.lineTo(-r - 10, -8);
  ctx.lineTo(-r - 4, 2);
  ctx.lineTo(-r - 10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCreature(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // ears
  ctx.fillStyle = '#fb8c00';
  ctx.beginPath();
  ctx.ellipse(-8, -r + 2, 6, 8, -0.4, 0, Math.PI * 2);
  ctx.ellipse(8, -r + 2, 6, 8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // body
  ctx.fillStyle = '#ffb74d';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe0b2';
  ctx.beginPath();
  ctx.arc(0, 4, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-5, -3, 4, 0, Math.PI * 2);
  ctx.arc(5, -3, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3e2723';
  ctx.beginPath();
  ctx.arc(-4, -3, 1.8, 0, Math.PI * 2);
  ctx.arc(6, -3, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // snout
  ctx.fillStyle = '#ef6c00';
  ctx.beginPath();
  ctx.ellipse(0, 5, 5, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBlock(ctx: CanvasRenderingContext2D, b: { x: number; y: number; angle: number; hw: number; hh: number; material: string }) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  const mat = b.material;
  if (mat === 'wood') {
    ctx.fillStyle = '#a1887f';
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 1;
    for (let i = -b.hw + 4; i < b.hw; i += 8) {
      ctx.beginPath();
      ctx.moveTo(i, -b.hh + 1);
      ctx.lineTo(i + 2, b.hh - 1);
      ctx.stroke();
    }
    ctx.strokeStyle = '#5d4037';
    ctx.strokeRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
  } else if (mat === 'glass') {
    ctx.fillStyle = 'rgba(129, 212, 250, 0.75)';
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.strokeStyle = '#4fc3f7';
    ctx.lineWidth = 2;
    ctx.strokeRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(-b.hw + 3, b.hh - 3);
    ctx.lineTo(b.hw - 4, -b.hh + 4);
    ctx.stroke();
  } else if (mat === 'stone') {
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
    ctx.fillStyle = '#78909c';
    ctx.fillRect(-b.hw + 3, -b.hh + 3, Math.max(4, b.hw - 2), Math.max(4, b.hh - 2));
    ctx.strokeStyle = '#546e7a';
    ctx.strokeRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
  } else {
    ctx.fillStyle = '#bdbdbd';
    ctx.fillRect(-b.hw, -b.hh, b.hw * 2, b.hh * 2);
  }
  ctx.restore();
}

function drawHudPanel(ctx: CanvasRenderingContext2D, lines: string[], x: number, y: number) {
  const pad = 10;
  const lineH = 20;
  const w = 320;
  const h = pad * 2 + lines.length * lineH;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.strokeStyle = 'rgba(33,33,33,0.15)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1b2b34';
  ctx.font = '14px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  lines.forEach((line, i) => {
    ctx.fillText(line, x + pad, y + pad + i * lineH);
  });
}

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
  const [hud, setHud] = useState({
    message: '',
    phase: 'aim',
    unlocked: saveRef.current.unlocked,
    stars: saveRef.current.stars,
    birdLabel: '',
  });
  const sync = () => {
    const m = match.current;
    const kind = m ? m.flock[Math.min(m.index, m.flock.length - 1)] : null;
    setHud({
      message: m?.message ?? '',
      phase: m?.phase ?? 'aim',
      unlocked: saveRef.current.unlocked,
      stars: [...saveRef.current.stars],
      birdLabel: kind ? BIRD_KIND_LABEL[kind] : '',
    });
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = 0;

    const toLocal = (ev: PointerEvent) => {
      const rect = c.getBoundingClientRect();
      return {
        x: ((ev.clientX - rect.left) / rect.width) * CW,
        y: ((ev.clientY - rect.top) / rect.height) * CH,
      };
    };

    const onDown = (ev: PointerEvent) => {
      if (screen === 'select') {
        const p = toLocal(ev);
        SBIRD_LEVELS.forEach((_, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const x = 40 + col * 230;
          const y = 120 + row * 120;
          if (p.x >= x && p.x <= x + 214 && p.y >= y && p.y <= y + 104) {
            if (i + 1 > saveRef.current.unlocked) return;
            match.current = createSbirdMatch(i);
            pull.current = null;
            setScreen('play');
            sync();
          }
        });
        return;
      }
      const m = match.current;
      if (!m) return;
      if (m.phase === 'fly') {
        match.current = sbirdAbility(m);
        sync();
        return;
      }
      if (m.phase !== 'aim') return;
      const p = toLocal(ev);
      c.setPointerCapture(ev.pointerId);
      pull.current = p;
      match.current = sbirdAim(m, p.x, p.y);
      sync();
    };
    const onMove = (ev: PointerEvent) => {
      if (screen !== 'play' || !match.current || match.current.phase !== 'aim' || !pull.current) return;
      const p = toLocal(ev);
      const dx = p.x - SP_SLING.x;
      const dy = p.y - SP_SLING.y;
      const dist = Math.hypot(dx, dy);
      const scale = dist > SP_MAX_PULL ? SP_MAX_PULL / dist : 1;
      pull.current = { x: SP_SLING.x + dx * scale, y: SP_SLING.y + dy * scale };
      match.current = sbirdAim(match.current, pull.current.x, pull.current.y);
    };
    const onUp = (ev: PointerEvent) => {
      if (screen !== 'play' || !match.current || match.current.phase !== 'aim' || !pull.current) return;
      try { c.releasePointerCapture(ev.pointerId); } catch { /* */ }
      match.current = sbirdLaunch(match.current, pull.current.x, pull.current.y);
      pull.current = null;
      sync();
    };

    c.addEventListener('pointerdown', onDown);
    c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);

    const frame = (t: number) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.033);
      last = t;
      if (screen === 'play' && match.current) {
        const prev = match.current;
        match.current = stepSbird(prev, dt);
        if (match.current.phase === 'won' && prev.phase !== 'won') {
          saveRef.current = clearSbirdLevel(saveRef.current, match.current.level, match.current.stars, match.current.score);
          saveSbirdProgress(saveRef.current);
          sync();
        } else if (match.current.phase !== prev.phase) sync();
      }

      const sky = ctx.createLinearGradient(0, 0, 0, CH);
      sky.addColorStop(0, '#81d4fa');
      sky.addColorStop(0.55, '#e3f2fd');
      sky.addColorStop(1, '#c8e6c9');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, CW, CH);
      // clouds
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (const cl of [[120, 70, 50], [420, 50, 60], [720, 90, 45]] as const) {
        ctx.beginPath();
        ctx.ellipse(cl[0], cl[1], cl[2], cl[2] * 0.45, 0, 0, Math.PI * 2);
        ctx.ellipse(cl[0] + 30, cl[1] + 6, cl[2] * 0.7, cl[2] * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // ground
      ctx.fillStyle = '#66bb6a';
      ctx.fillRect(0, SP_GROUND, CW, CH - SP_GROUND);
      ctx.fillStyle = '#558b2f';
      ctx.fillRect(0, SP_GROUND, CW, 6);

      if (screen === 'select') {
        ctx.fillStyle = '#1b2b34';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('愤怒的小鸟', CW / 2, 52);
        ctx.font = '15px sans-serif';
        ctx.fillStyle = '#37474f';
        ctx.fillText('拉弓弹射，打落堡垒里的圆耳兽。飞行中点一下发动技能。', CW / 2, 82);
        SBIRD_LEVELS.forEach((lv, i) => {
          const col = i % 4;
          const row = Math.floor(i / 4);
          const x = 40 + col * 230;
          const y = 120 + row * 110;
          const locked = i + 1 > saveRef.current.unlocked;
          ctx.fillStyle = locked ? '#cfd8dc' : '#fff8e1';
          ctx.beginPath();
          ctx.roundRect(x, y, 214, 104, 12);
          ctx.fill();
          ctx.strokeStyle = locked ? '#90a4ae' : '#ffb74d';
          ctx.stroke();
          ctx.fillStyle = '#222';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText((locked ? '锁定 · ' : '') + (i + 1) + ' ' + lv.name, x + 14, y + 30);
          const stars = saveRef.current.stars[i] ?? 0;
          ctx.fillStyle = '#ef6c00';
          ctx.font = '14px sans-serif';
          ctx.fillText(stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : locked ? '先过上一关' : '尚未挑战', x + 14, y + 56);
          ctx.fillStyle = '#607d8b';
          ctx.font = '12px sans-serif';
          ctx.font = '11px sans-serif';
          ctx.fillText(lv.flock.map((k) => BIRD_KIND_LABEL[k]).join(' '), x + 14, y + 86);
        });
      } else if (match.current) {
        const m = match.current;
        const kind = m.flock[Math.min(m.index, m.flock.length - 1)];
        const aiming = m.phase === 'aim';
        drawSling(ctx, aiming ? pull.current : null, aiming ? BIRD_FILL[kind] : null);

        if (aiming && pull.current) {
          ctx.strokeStyle = '#ffffff99';
          ctx.setLineDash([6, 6]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(SP_SLING.x, SP_SLING.y);
          ctx.lineTo(pull.current.x, pull.current.y);
          ctx.stroke();
          ctx.setLineDash([]);
          for (const p of m.traj) {
            ctx.fillStyle = '#ffffffaa';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        for (const b of m.world.bodies) {
          if (b.destroyed || b.material === 'ground') continue;
          if (b.isTarget) {
            drawCreature(ctx, b.x, b.y, b.angle, b.radius);
            continue;
          }
          if (b.shape === 'circle' && m.activeIds.includes(b.id)) {
            const birdKind = kind;
            drawBird(ctx, b.x, b.y, b.angle, BIRD_FILL[birdKind] ?? '#ef5350');
            continue;
          }
          if (b.shape === 'circle') {
            // leftover ability birds etc.
            const fill =
              b.material === 'iron' ? BIRD_FILL.dash :
              b.material === 'rubber' ? BIRD_FILL.boom :
              b.material === 'cork' ? BIRD_FILL.swift : '#ef5350';
            drawBird(ctx, b.x, b.y, b.angle, fill);
            continue;
          }
          drawBlock(ctx, b);
        }

        const remain = livingTargets(m.world).length;
        const flockLabels = m.flock.map((k, i) => (i === m.index ? '【' + BIRD_KIND_LABEL[k] + '】' : BIRD_KIND_LABEL[k])).join(' ');
        drawHudPanel(ctx, [
          '第 ' + (m.level + 1) + ' 关 · ' + SBIRD_LEVELS[m.level].name,
          '当前：' + BIRD_KIND_LABEL[kind] + '（' + (m.index + 1) + '/' + m.flock.length + '）· ' + BIRD_KIND_HINT[kind],
          '队列 ' + flockLabels,
          m.message || '向后拉弹弓，松手发射',
          '剩余圆耳兽 ' + remain + (m.phase === 'fly' && !m.abilityUsed && kind !== 'swift' ? ' · 点画面发动技能' : ''),
        ], 12, 12);

        if (m.phase === 'won' || m.phase === 'lost') {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(0, 0, CW, CH);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 36px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(m.phase === 'won' ? '过关！' : '再试一次', CW / 2, CH / 2 - 10);
          ctx.font = '16px sans-serif';
          ctx.fillText(m.message, CW / 2, CH / 2 + 28);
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
    <Page title="愤怒的小鸟" summary="拉弓弹射，飞行中发动技能打落堡垒圆耳兽。" width="wide" lang="zh-Hans">
      <ImmersiveFrame layout="banded" stageRef={stageRef} focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。迅羽、分羽、冲羽、爆羽各有技能；进度保存在本机。</p>}
        hudStats={<><span>{hud.birdLabel || '选关'}</span><span>{hud.phase}</span></>}
        hudActions={<>
          {screen === 'play' && <Button label="返回选关" onClick={() => { setScreen('select'); match.current = null; sync(); }} />}
          {screen === 'play' && <Button label="本关重来" onClick={() => { if (match.current) { match.current = createSbirdMatch(match.current.level); pull.current = null; sync(); } }} />}
          {screen === 'play' && <Button label="发动技能" variant="primary" onClick={() => { if (match.current) { match.current = sbirdAbility(match.current); sync(); } }} />}
        </>}
        side={<>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button label="选关" onClick={() => { setScreen('select'); match.current = null; sync(); }} />
            <Button label="重开本关" onClick={() => { if (match.current) { match.current = createSbirdMatch(match.current.level); pull.current = null; sync(); } }} />
            <Button label="发动技能" variant="primary" onClick={() => { if (match.current) { match.current = sbirdAbility(match.current); sync(); } }} />
          </div>
        </>}
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>拖动拉弓松手发射 · 飞行中点画面发动技能 · 进度保存在本机</p>}
      >
        <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="愤怒的小鸟"
          style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default } : { width: '100%', maxWidth: 960, height: 'auto', display: 'block', borderRadius: 16, touchAction: 'none', border: '1px solid ' + theme.border.default }} />
      </ImmersiveFrame>
    </Page>
  );
}
