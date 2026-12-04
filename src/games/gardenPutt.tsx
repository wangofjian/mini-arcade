import {
  Page, Section, Text, Button, Select, useState, useEffect, useRef, useGrokTheme, type PointerEvent,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave } from '../rules/progressSave';
import {
  GP_HOLES, GP_LEVEL_COUNT, GP_SAVE_KEY, createPuttBall, hintPutt, isStopped, starsForStrokes, stepPutt, stroke,
  type PuttBall,
} from '../rules/gardenPutt';

const W = 720, H = 420;

export default function App() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const [save, setSave] = useState<LevelSave>(() => loadLevelSave(GP_SAVE_KEY, GP_LEVEL_COUNT));
  const [holeI, setHoleI] = useState(0);
  const [mode, setMode] = useState<'solo' | 'two'>('solo');
  const [hintOn, setHintOn] = useState(false);
  const [hud, setHud] = useState('停稳后拖动瞄准，松开即推杆。');
  const hole = GP_HOLES[holeI];
  const st = useRef({
    balls: [createPuttBall(hole), createPuttBall(hole)] as PuttBall[],
    strokes: [0, 0],
    turn: 0,
    drag: null as { x: number; y: number } | null,
    done: [false, false],
    paused: false,
  });

  const persist = (next: LevelSave) => { setSave(next); writeLevelSave(GP_SAVE_KEY, next); };

  const resetHole = (i = holeI) => {
    const h = GP_HOLES[i];
    st.current = { balls: [createPuttBall(h), createPuttBall(h)], strokes: [0, 0], turn: 0, drag: null, done: [false, false], paused: false };
    setHintOn(false);
    setHud('第 ' + (i + 1) + ' 洞，标准杆 ' + h.par + '。');
  };

  useEffect(() => { resetHole(holeI); }, [holeI, mode]);

  const aimOf = (ball: PuttBall, px: number, py: number) => {
    const dx = ball.x - px, dy = ball.y - py;
    return { angle: Math.atan2(dy, dx) * 180 / Math.PI, power: Math.min(520, Math.hypot(dx, dy) * 2.1) };
  };

  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext('2d'); if (!c || !ctx) return;
    let raf = 0, last = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.033); last = now;
      const s = st.current;
      if (!s.paused) {
        for (let i = 0; i < (mode === 'two' ? 2 : 1); i++) {
          if (!isStopped(s.balls[i]) && !s.balls[i].holed) s.balls[i] = stepPutt(s.balls[i], hole, dt);
          else if (s.balls[i].holed && !s.done[i]) {
            s.done[i] = true;
            if (mode === 'solo' && i === 0) {
              const stars = starsForStrokes(s.strokes[0], hole.par);
              persist(applyLevelClear(save, holeI, stars, Math.max(0, 20 - s.strokes[0]), GP_LEVEL_COUNT));
              setHud('推进洞了，用了 ' + s.strokes[0] + ' 杆（标准 ' + hole.par + '），' + stars + ' 星。');
            } else if (mode === 'two' && s.done[0] && s.done[1]) {
              const a = s.strokes[0], b = s.strokes[1];
              setHud('本洞结束：玩家一 ' + a + ' 杆，玩家二 ' + b + ' 杆' + (a === b ? '，平手。' : a < b ? '，玩家一胜。' : '，玩家二胜。'));
            }
          }
        }
        if (mode === 'two' && isStopped(s.balls[s.turn]) && !s.done[s.turn] && s.done[s.turn] === false) {
          /* wait for stroke */
        } else if (mode === 'two' && isStopped(s.balls[s.turn]) && s.done[s.turn] && !s.done[s.turn ^ 1]) {
          s.turn = s.turn ^ 1;
        }
      }
      ctx.fillStyle = '#8fbf7a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#cbb56a';
      for (const sand of hole.sands) ctx.fillRect(sand.x, sand.y, sand.w, sand.h);
      ctx.strokeStyle = '#355338'; ctx.lineWidth = 6; ctx.beginPath();
      for (const w of hole.walls) { ctx.moveTo(w.ax, w.ay); ctx.lineTo(w.bx, w.by); }
      ctx.stroke();
      ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(hole.cup.x, hole.cup.y, hole.cupR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9d9d9'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hole.cup.x, hole.cup.y, hole.cupR, 0, Math.PI * 2); ctx.stroke();
      const drawBall = (b: PuttBall, color: string) => {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI * 2); ctx.fill();
      };
      if (mode === 'two') { drawBall(s.balls[1], '#2a7d8c'); drawBall(s.balls[0], '#d1712c'); }
      else drawBall(s.balls[0], '#f4f1ea');
      const cur = s.balls[mode === 'two' ? s.turn : 0];
      if (hintOn && isStopped(cur) && !cur.holed) {
        const h = hintPutt(hole, cur);
        const rad = h.angle * Math.PI / 180;
        ctx.strokeStyle = '#dd9a22'; ctx.setLineDash([6, 5]); ctx.beginPath();
        ctx.moveTo(cur.x, cur.y); ctx.lineTo(cur.x + Math.cos(rad) * h.power * 0.35, cur.y + Math.sin(rad) * h.power * 0.35); ctx.stroke(); ctx.setLineDash([]);
      }
      if (s.drag && isStopped(cur)) {
        ctx.strokeStyle = '#1a5fb8'; ctx.beginPath(); ctx.moveTo(cur.x, cur.y); ctx.lineTo(s.drag.x, s.drag.y); ctx.stroke();
      }
      ctx.fillStyle = '#1f1a14'; ctx.font = '16px ' + theme.font.family;
      ctx.fillText(mode === 'two' ? ('一 ' + s.strokes[0] + ' 杆  二 ' + s.strokes[1] + ' 杆') : ('杆数 ' + s.strokes[0] + ' / 标准 ' + hole.par), 16, 24);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [hole, holeI, mode, hintOn, theme, save]);

  const pt = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault(); e.currentTarget.setPointerCapture(e.nativeEvent.pointerId);
    const s = st.current; const cur = s.balls[mode === 'two' ? s.turn : 0];
    if (!isStopped(cur) || cur.holed) return;
    s.drag = pt(e);
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => { if (st.current.drag) st.current.drag = pt(e); };
  const up = () => {
    const s = st.current; if (!s.drag) return;
    const curI = mode === 'two' ? s.turn : 0; const cur = s.balls[curI];
    if (isStopped(cur) && !cur.holed) {
      const aim = aimOf(cur, s.drag.x, s.drag.y);
      s.balls[curI] = stroke(cur, aim.angle, aim.power);
      s.strokes[curI] += 1;
      setHud((mode === 'two' ? (curI === 0 ? '玩家一' : '玩家二') : '你') + '推出第 ' + s.strokes[curI] + ' 杆。');
      if (mode === 'two') {
        const other = curI ^ 1;
        if (!s.done[other]) s.turn = other as 0 | 1;
      }
    }
    s.drag = null;
  };

  const curBall = () => st.current.balls[mode === 'two' ? st.current.turn : 0];

  return (
    <Page title="花园推杆" width="wide" lang="zh-Hans" summary="短洞迷你高尔夫。停稳后拖动瞄准再松开推杆。可独自挑战标准杆，或两人轮流比杆数。提示只画参考方向，不会代推。">
      <ImmersiveFrame layout="banded" stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」。从球向后拉出方向和力度，松开推杆。不强加方向键。</Text>}
        hudStats={<span>{hud}</span>}
        hudActions={<><Button label={hintOn ? '关闭参考线' : '参考线'} onClick={() => setHintOn(!hintOn)} /><Button label="重开本洞" onClick={() => resetHole()} /></>}
        pageActions={<Select label="模式" value={mode} onChange={(v: string) => setMode(v as 'solo' | 'two')} options={[{ value: 'solo', label: '独自计杆' }, { value: 'two', label: '轮流双人' }]} />}
      >
        <Section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {GP_HOLES.map((h, i) => (
              <Button key={i} label={'第 ' + (i + 1) + ' 洞（标准 ' + h.par + '）' + (save.stars[i] ? ' · ' + save.stars[i] + ' 星' : '')} disabled={i >= save.unlocked} onClick={() => setHoleI(i)} />
            ))}
          </div>
        </Section>
        <canvas ref={canvas} width={W} height={H} aria-label="花园推杆场地，拖动瞄准" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} style={immersive ? { width: fit.width, height: fit.height, display: 'block', touchAction: 'none', borderRadius: 12 } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', touchAction: 'none', borderRadius: 12 }} />
        <Section>
          <Text>{hud}{hintOn ? ' ' + hintPutt(hole, curBall()).reason : ''}</Text>
        </Section>
        <div className="imm-help">
          <Section heading="怎么玩">
            <Text>球完全停下后才能再推。碰到花园围栏会反弹，浅沙会明显减速；速度较慢且靠近球洞时会吸入。独自模式按杆数对照标准杆评星。双人在同一洞轮流推，先各自推完再比杆数。参考线只是入门方向，不会代推，也不保证最少杆。进度写入本机 garden-putt-save，不跨设备同步。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
