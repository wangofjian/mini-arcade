import {
  Page, Section, Text, Button, Select, useEffect, useRef, useState, useGrokTheme, type PointerEvent,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import {
  LANE_LEFT, LANE_RIGHT, PB_H as H, PB_W as W, START_Y, applyRoll, createShot, currentFrame,
  emptySheet, frameComplete, gameComplete, hintBowl, launchShot, scoreRolls, flattenRolls,
  standingPins, stepShot, type PlayerSheet, type ShotState,
} from '../rules/pinBowl';

function frameMarks(sheet: PlayerSheet, fi: number): string {
  const r = sheet.rolls[fi] ?? [];
  if (!r.length) return '';
  if (fi < 9) {
    if (r[0] === 10) return 'X';
    const a = String(r[0]);
    const b = r[1] == null ? '' : r[0] + r[1] === 10 ? '/' : String(r[1]);
    return a + ' ' + b;
  }
  return r.map((n, i) => {
    if (n === 10 && (i === 0 || r[i - 1] === 10 || (i === 2 && r[0] + r[1] === 10))) return 'X';
    if (i > 0 && r[i - 1] !== 10 && r[i - 1] + n === 10) return '/';
    return String(n);
  }).join(' ');
}

export default function PinBowl() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const [mode, setMode] = useState<'solo' | 'two'>('solo');
  const [hud, setHud] = useState('拖动球位瞄准，松手或点投出。');
  const [tick, setTick] = useState(0);
  const [aimX, setAimX] = useState((LANE_LEFT + LANE_RIGHT) / 2);
  const [power, setPower] = useState(480);
  const [hintOn, setHintOn] = useState(false);
  const st = useRef({
    sheets: [emptySheet(), emptySheet()] as PlayerSheet[],
    turn: 0,
    shot: createShot(),
    drag: null as { x: number; y: number } | null,
    paused: false,
    lastStanding: 10,
  });

  const reset = () => {
    st.current = { sheets: [emptySheet(), emptySheet()], turn: 0, shot: createShot(), drag: null, paused: false, lastStanding: 10 };
    setAimX((LANE_LEFT + LANE_RIGHT) / 2);
    setPower(480);
    setHud('新的一局，十局计分，全中与补中按常规加算。');
    setTick((n) => n + 1);
  };

  useEffect(() => { reset(); }, [mode]);

  const bump = () => setTick((n) => n + 1);

  const throwBall = (x = aimX, pwr = power) => {
    const s = st.current;
    if (s.paused || !s.shot.settled || gameComplete(s.sheets[s.turn])) return;
    s.lastStanding = standingPins(s.shot.pins).length;
    s.shot = launchShot(s.shot, x, pwr);
    setHud((mode === 'two' ? (s.turn === 0 ? '玩家一' : '玩家二') : '你') + '掷出一球。');
    bump();
  };

  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext('2d'); if (!c || !ctx) return;
    let raf = 0, last = 0;
    const hide = () => { if (document.hidden) st.current.paused = true; };
    const key = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft') setAimX((x) => Math.max(LANE_LEFT + 10, x - 8));
      if (e.code === 'ArrowRight') setAimX((x) => Math.min(LANE_RIGHT - 10, x + 8));
      if (e.code === 'Space' && e.type === 'keydown' && !e.repeat) { e.preventDefault(); throwBall(); }
      if (e.code === 'KeyP' && e.type === 'keydown' && !e.repeat) { st.current.paused = !st.current.paused; setHud(st.current.paused ? '已暂停' : '继续'); }
      if (e.code === 'KeyR' && e.type === 'keydown') reset();
    };
    window.addEventListener('keydown', key); document.addEventListener('visibilitychange', hide);
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.033); last = now;
      const s = st.current;
      if (!s.paused && !s.shot.settled) {
        s.shot = stepShot(s.shot, dt);
        if (s.shot.settled) {
          const knocked = Math.max(0, s.lastStanding - standingPins(s.shot.pins).length);
          const seat = s.turn;
          s.sheets[seat] = applyRoll(s.sheets[seat], knocked);
          const sheet = s.sheets[seat];
          const fi = Math.max(0, currentFrame(sheet) - (frameComplete(sheet, currentFrame(sheet)) ? 0 : 0));
          const doneFrame = frameComplete(sheet, currentFrame(sheet) === 9 && gameComplete(sheet) ? 9 : Math.max(0, sheet.rolls.findIndex((r, i) => !frameComplete(sheet, i))));
          void fi; void doneFrame;
          const justFinishedFrame = (() => {
            const f = sheet.rolls.findIndex((_, i) => !frameComplete(sheet, i));
            if (f === -1) return 9;
            if (f > 0 && frameComplete(sheet, f - 1) && sheet.rolls[f].length === 0) return f - 1;
            return -1;
          })();
          const finishedGame = gameComplete(sheet);
          if (justFinishedFrame >= 0 || finishedGame) {
            if (!finishedGame && mode === 'two') s.turn = (s.turn ^ 1);
            s.shot = createShot();
          } else {
            s.shot = createShot(standingPins(s.shot.pins).map((p) => ({ ...p, vx: 0, vy: 0, down: false })));
          }
          if (finishedGame) {
            if (mode === 'two') {
              const a = scoreRolls(flattenRolls(s.sheets[0])).total;
              const b = scoreRolls(flattenRolls(s.sheets[1])).total;
              if (!gameComplete(s.sheets[0]) || !gameComplete(s.sheets[1])) {
                s.turn = gameComplete(s.sheets[0]) ? 1 : 0;
                s.shot = createShot();
                setHud('换下一位选手，打完十局。');
              } else {
                setHud('结束：玩家一 ' + a + ' 分，玩家二 ' + b + ' 分' + (a === b ? '，平手。' : a > b ? '，玩家一胜。' : '，玩家二胜。'));
              }
            } else {
              setHud('十局结束，总分 ' + scoreRolls(flattenRolls(sheet)).total + '。');
            }
          } else {
            setHud('本球打倒 ' + knocked + ' 瓶。');
          }
          bump();
        }
      }
      const shot: ShotState = s.shot;
      ctx.fillStyle = '#1d2430'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#6b4a2b'; ctx.fillRect(LANE_LEFT - 22, 20, 22, H - 40); ctx.fillRect(LANE_RIGHT, 20, 22, H - 40);
      ctx.fillStyle = '#d8c39a'; ctx.fillRect(LANE_LEFT, 20, LANE_RIGHT - LANE_LEFT, H - 40);
      ctx.strokeStyle = '#c2ad86'; ctx.beginPath();
      for (let i = 1; i < 5; i++) { const x = LANE_LEFT + i * (LANE_RIGHT - LANE_LEFT) / 5; ctx.moveTo(x, 20); ctx.lineTo(x, H - 20); }
      ctx.stroke();
      for (const pin of shot.pins) {
        ctx.fillStyle = pin.down ? '#b9b1a4' : '#f6f1e8';
        ctx.beginPath(); ctx.arc(pin.x, pin.y, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#c23b3b'; ctx.fillRect(pin.x - 3, pin.y - 5, 6, 3);
      }
      if (hintOn && shot.settled) {
        const h = hintBowl(shot);
        ctx.strokeStyle = '#dd9a22'; ctx.setLineDash([5, 4]); ctx.beginPath();
        ctx.moveTo(h.aimX, START_Y); ctx.lineTo((LANE_LEFT + LANE_RIGHT) / 2, 140); ctx.stroke(); ctx.setLineDash([]);
      }
      const ballX = shot.ball.active ? shot.ball.x : aimX;
      const ballY = shot.ball.active ? shot.ball.y : START_Y;
      ctx.fillStyle = '#2b5aa0'; ctx.beginPath(); ctx.arc(ballX, ballY, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f7f5f0'; ctx.font = '15px ' + theme.font.family;
      const names = mode === 'two' ? ['玩家一', '玩家二'] : ['你'];
      ctx.fillText(names[s.turn] + ' · 第 ' + (currentFrame(s.sheets[s.turn]) + 1) + ' 局 · 力度 ' + Math.round(power), 16, 28);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); document.removeEventListener('visibilitychange', hide); };
  }, [mode, hintOn, theme, aimX, power, tick]);

  const pt = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault(); e.currentTarget.setPointerCapture(e.nativeEvent.pointerId);
    if (!st.current.shot.settled) return;
    st.current.drag = pt(e);
    setAimX(Math.max(LANE_LEFT + 10, Math.min(LANE_RIGHT - 10, pt(e).x)));
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!st.current.drag) return;
    const p = pt(e);
    setAimX(Math.max(LANE_LEFT + 10, Math.min(LANE_RIGHT - 10, p.x)));
    const dy = st.current.drag.y - p.y;
    setPower(Math.max(180, Math.min(640, 200 + dy * 2.2)));
  };
  const up = () => {
    if (!st.current.drag) return;
    st.current.drag = null;
    throwBall();
  };

  const sheets = st.current.sheets;
  const players = mode === 'two' ? [0, 1] : [0];

  return (
    <Page title="保龄球" width="wide" lang="zh-Hans" summary="十局保龄球，全中与补中按常规计分。拖动球位瞄准并拉开力度，可独自或轮流双人。物理做了简化，不含旋转油道。">
      <ImmersiveFrame layout="banded" stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」。左右拖动瞄准，向上拉力度，松开即投出。不强加方向键。</Text>}
        hudStats={<span>{hud}</span>}
        hudActions={<><Button label="投出" onClick={() => throwBall()} /><Button label={hintOn ? '关闭参考线' : '参考线'} onClick={() => setHintOn(!hintOn)} /><Button label="重开" onClick={reset} /></>}
        pageActions={<Select label="模式" value={mode} onChange={(v: string) => setMode(v as 'solo' | 'two')} options={[{ value: 'solo', label: '独自打完十局' }, { value: 'two', label: '轮流双人' }]} />}
      >
        <canvas ref={canvas} width={W} height={H} aria-label="保龄球球道，拖动瞄准投球"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          style={immersive ? { width: fit.width, height: fit.height, display: 'block', touchAction: 'none', borderRadius: 12 } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', touchAction: 'none', borderRadius: 12 }} />
        <Section>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', fontSize: 14 }}>
              <thead><tr><th style={{ textAlign: 'left', padding: 4 }}>选手</th>{Array.from({ length: 10 }, (_, i) => <th key={i} style={{ padding: 4 }}>{i + 1}</th>)}<th style={{ padding: 4 }}>分</th></tr></thead>
              <tbody>
                {players.map((pi) => {
                  const scored = scoreRolls(flattenRolls(sheets[pi]));
                  let acc = 0;
                  return (
                    <tr key={pi}>
                      <td style={{ padding: 4 }}>{mode === 'two' ? (pi === 0 ? '玩家一' : '玩家二') : '你'}</td>
                      {Array.from({ length: 10 }, (_, i) => {
                        if (scored.frames[i] != null) acc = scored.frames.slice(0, i + 1).reduce((a, b) => a + b, 0);
                        return <td key={i} style={{ padding: 4, textAlign: 'center' }}>{frameMarks(sheets[pi], i)}{scored.frames[i] != null ? ' / ' + acc : ''}</td>;
                      })}
                      <td style={{ padding: 4 }}>{scored.total || ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Section>
        <Section>
          <label>球位 <input type="range" min={LANE_LEFT + 10} max={LANE_RIGHT - 10} value={aimX} onChange={(e) => setAimX(Number(e.target.value))} /></label>
          <label style={{ marginLeft: 12 }}>力度 <input type="range" min={180} max={640} value={power} onChange={(e) => setPower(Number(e.target.value))} /></label>
        </Section>
        <Section><Text>{hud}{hintOn ? ' ' + hintBowl(st.current.shot).reason : ''}</Text></Section>
        <div className="imm-help">
          <Section heading="怎么玩">
            <Text>每局最多两球（第十局全中再打两球，补中再打一球）。一球打倒十瓶为全中，两球打完为补中，分别把随后一或两球的瓶数加进本局。球道是简化俯视物理：对准瓶阵中心并给足力度更容易多倒瓶，打到沟里则零瓶。没有旋转、油道或球路曲线。不保存未完成对局，刷新即重开。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
