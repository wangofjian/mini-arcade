import {
  Page, Section, Text, Button, Select, useState, useEffect, useRef, useGrokTheme, type PointerEvent,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave } from '../rules/progressSave';
import {
  AS_LEVELS, AS_LEVEL_COUNT, AS_SAVE_KEY, createBall, hintShot, hoopXAt, boardXAt, starsForMakes, stepBall,
  type AlleyBall, type AlleyWorld,
} from '../rules/alleyShot';

const W = 640, H = 360;
const cy = (y: number) => H - y;

export default function App() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const [save, setSave] = useState<LevelSave>(() => loadLevelSave(AS_SAVE_KEY, AS_LEVEL_COUNT));
  const [level, setLevel] = useState(0);
  const [mode, setMode] = useState<'solo' | 'two'>('solo');
  const [angle, setAngle] = useState(48);
  const [power, setPower] = useState(480);
  const [hint, setHint] = useState<{ angle: number; power: number; reason: string } | null>(null);
  const [hud, setHud] = useState('点「投篮」或拖动画出手弧。');
  const world = AS_LEVELS[level];
  const st = useRef({
    ball: null as AlleyBall | null,
    t: 0,
    shots: [0, 0],
    makes: [0, 0],
    turn: 0,
    flying: false,
    paused: false,
  });

  const persist = (next: LevelSave) => { setSave(next); writeLevelSave(AS_SAVE_KEY, next); };

  const resetRound = (lv = level) => {
    const s = st.current;
    s.ball = null; s.t = 0; s.shots = [0, 0]; s.makes = [0, 0]; s.turn = 0; s.flying = false; s.paused = false;
    setHint(null);
    setHud('第 ' + (lv + 1) + ' 巷，准备出手。');
  };

  const finishIfDone = () => {
    const s = st.current;
    const need = mode === 'two' ? 5 : 7;
    if (s.shots[0] < (mode === 'two' ? 5 : 7) || (mode === 'two' && s.shots[1] < 5)) return;
    if (mode === 'solo') {
      const stars = starsForMakes(s.makes[0], s.shots[0]);
      persist(applyLevelClear(save, level, stars, s.makes[0], AS_LEVEL_COUNT));
      setHud('本巷投进 ' + s.makes[0] + ' / ' + s.shots[0] + '，获得 ' + stars + ' 星。');
    } else {
      const a = s.makes[0], b = s.makes[1];
      setHud('轮番结束：玩家一 ' + a + '，玩家二 ' + b + (a === b ? '，平手。' : a > b ? '，玩家一胜。' : '，玩家二胜。'));
    }
  };

  const shoot = () => {
    const s = st.current;
    if (s.flying || s.shots[0] + (mode === 'two' ? s.shots[1] : 0) >= (mode === 'two' ? 10 : 7)) return;
    s.ball = createBall(world, angle, power);
    s.flying = true;
    s.shots[s.turn] += 1;
    setHud((mode === 'two' ? (s.turn === 0 ? '玩家一' : '玩家二') : '你') + '出手中…');
  };

  useEffect(() => { resetRound(level); }, [level, mode]);

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let raf = 0, last = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.033); last = now;
      const s = st.current;
      if (!s.paused) s.t += dt;
      if (s.flying && s.ball && !s.paused) {
        s.ball = stepBall(s.ball, world, dt, s.t);
        if (s.ball.scored || s.ball.missed) {
          s.flying = false;
          if (s.ball.scored) s.makes[s.turn] += 1;
          setHud(s.ball.scored ? '进了！' : '没进。');
          if (mode === 'two') s.turn = s.turn ^ 1;
          finishIfDone();
        }
      }
      ctx.clearRect(0, 0, W, H);
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#c9e4f2'); sky.addColorStop(1, '#e7d7b8');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#8d8a83'; ctx.fillRect(0, cy(world.floor), W, world.floor);
      ctx.fillStyle = '#6b4a32';
      for (let i = 0; i < 6; i++) ctx.fillRect(30 + i * 110, cy(120), 16, 100);
      const hx = hoopXAt(world, s.t), bx = boardXAt(world, s.t);
      ctx.fillStyle = '#d9d4cc'; ctx.fillRect(bx, cy(world.boardBot), 8, world.boardBot - world.boardTop);
      ctx.strokeStyle = '#c45c26'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(hx - world.hoopW / 2, cy(world.hoopY)); ctx.lineTo(hx + world.hoopW / 2, cy(world.hoopY)); ctx.stroke();
      ctx.fillStyle = '#1a5fb8'; ctx.beginPath(); ctx.arc(world.shootX, cy(world.shootY), 8, 0, Math.PI * 2); ctx.fill();
      const preview = hint ?? { angle, power, reason: '' };
      const ang = (preview.angle * Math.PI) / 180;
      ctx.strokeStyle = hint ? '#dd9a22' : '#1a5fb888'; ctx.setLineDash(hint ? [6, 5] : [4, 6]); ctx.beginPath();
      let px = world.shootX, py = world.shootY, vx = Math.cos(ang) * preview.power, vy = Math.sin(ang) * preview.power;
      ctx.moveTo(px, cy(py));
      for (let i = 0; i < 28; i++) { vy -= world.gravity / 60; px += vx / 60; py += vy / 60; ctx.lineTo(px, cy(py)); }
      ctx.stroke(); ctx.setLineDash([]);
      if (s.ball) {
        ctx.fillStyle = s.ball.scored ? '#d9a441' : '#e8e0d4';
        ctx.beginPath(); ctx.arc(s.ball.x, cy(s.ball.y), 8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#1f1a14'; ctx.font = '16px ' + theme.font.family;
      ctx.fillText((mode === 'two' ? ('一 ' + s.makes[0] + '/' + s.shots[0] + '  二 ' + s.makes[1] + '/' + s.shots[1]) : ('进球 ' + s.makes[0] + ' / ' + s.shots[0])), 16, 28);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [world, angle, power, hint, mode, theme, save, level]);

  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W - world.shootX;
    const y = H - ((e.clientY - r.top) / r.height) * H - world.shootY;
    setAngle(Math.max(8, Math.min(80, Math.atan2(y, Math.max(20, x)) * 180 / Math.PI)));
    setPower(Math.max(120, Math.min(820, Math.hypot(x, y) * 1.6)));
  };

  return (
    <Page title="巷口投篮" width="wide" lang="zh-Hans" summary="在巷口把球投进篮筐。可独自计分闯巷，或两人轮流比谁投进更多。提示只画出参考弧，不会代投。">
      <ImmersiveFrame
        layout="banded" stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」。拖动画出手方向和力度，或用下方滑条，再点投篮。不强加方向键。</Text>}
        hudStats={<span>{hud}</span>}
        hudActions={<><Button label="投篮" variant="primary" onClick={shoot} /><Button label="参考弧" onClick={() => setHint(hintShot(world, st.current.t))} /><Button label="清除提示" onClick={() => setHint(null)} /><Button label="重开本巷" onClick={() => resetRound()} /></>}
        pageActions={<>
          <Select label="模式" value={mode} onChange={(v: string) => setMode(v as 'solo' | 'two')} options={[{ value: 'solo', label: '独自计分' }, { value: 'two', label: '轮流双人' }]} />
        </>}
      >
        <Section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {AS_LEVELS.map((_, i) => (
              <Button key={i} label={'第 ' + (i + 1) + ' 巷' + (save.stars[i] ? ' · ' + save.stars[i] + ' 星' : '')} disabled={i >= save.unlocked} onClick={() => { setLevel(i); resetRound(i); }} />
            ))}
          </div>
        </Section>
        <canvas ref={canvas} width={W} height={H} aria-label="巷口投篮场地，拖动瞄准" onPointerDown={(e: PointerEvent<HTMLCanvasElement>) => { e.currentTarget.setPointerCapture(e.nativeEvent.pointerId); drag(e); }} onPointerMove={(e: PointerEvent<HTMLCanvasElement>) => { if (e.buttons) drag(e); }} style={immersive ? { width: fit.width, height: fit.height, display: 'block', touchAction: 'none', borderRadius: 12 } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', touchAction: 'none', borderRadius: 12 }} />
        <Section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <label>角度 {Math.round(angle)}° <input type="range" min={8} max={80} value={angle} onChange={(e) => setAngle(Number(e.target.value))} /></label>
            <label>力度 {Math.round(power)} <input type="range" min={120} max={820} value={power} onChange={(e) => setPower(Number(e.target.value))} /></label>
            <Button label="投篮" variant="primary" onClick={shoot} />
            <Button label="参考弧" onClick={() => setHint(hintShot(world, st.current.t))} />
            <Button label="清除提示" onClick={() => setHint(null)} />
          </div>
          <Text>{hud}{hint ? ' ' + hint.reason : ''}</Text>
        </Section>
        <div className="imm-help">
          <Section heading="怎么玩">
            <Text>独自模式每巷最多 7 投，进 5 个且用时少为三星。双人则各投 5 次，比较进球数。第三巷的篮筐会左右摆动，参考弧只按当前瞬间估算，移动后不一定进。提示不会代投，也不保证必进。关卡星级写入本机 localStorage 键 alley-shot-save，不跨设备同步；存储不可用时仍可玩。画面为自绘巷口与篮筐，没有商业商标。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
