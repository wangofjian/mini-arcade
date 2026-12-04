import {
  Page, Section, Text, Button, Select, useState, useEffect, useRef, useGrokTheme, type PointerEvent,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave } from '../rules/progressSave';
import {
  MALLET_R, PUCK_R, TH_H as H, TH_LEVELS, TH_LEVEL_COUNT, TH_SAVE_KEY, TH_W as W,
  createHockey, hintStand, moveMallet, starsForMatch, stepAiMallet, stepHockey,
  type HockeyState,
} from '../rules/tableHockey';

export default function App() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const [save, setSave] = useState<LevelSave>(() => loadLevelSave(TH_SAVE_KEY, TH_LEVEL_COUNT));
  const [level, setLevel] = useState(0);
  const [mode, setMode] = useState<'ai' | 'two'>('two');
  const [hintOn, setHintOn] = useState(false);
  const [hud, setHud] = useState('一人一边拖动球拍，先到目标分获胜。');
  const [score, setScore] = useState<[number, number]>([0, 0]);
  const st = useRef({ game: createHockey(), paused: true, keys: {} as Record<string, boolean> });
  const pointers = useRef<Record<number, 0 | 1>>({});

  const persist = (next: LevelSave) => { setSave(next); writeLevelSave(TH_SAVE_KEY, next); };
  const cfg = TH_LEVELS[level];

  const reset = () => {
    st.current.game = createHockey();
    st.current.paused = true;
    setScore([0, 0]);
    setHud('准备开球，点开始或拖动球拍。');
  };

  useEffect(() => { reset(); }, [level, mode]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      st.current.keys[e.code] = true;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { if (st.current.game.ended === null) st.current.paused = !st.current.paused; setHud(st.current.paused ? '已暂停' : '比赛中'); } }
      if (e.code === 'KeyR' && !e.repeat) reset();
    };
    const up = (e: KeyboardEvent) => { st.current.keys[e.code] = false; };
    const hide = () => { if (document.hidden && !st.current.paused && st.current.game.ended === null) { st.current.paused = true; setHud('已暂停'); } };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); document.addEventListener('visibilitychange', hide);
    const c = canvas.current, ctx = c?.getContext('2d'); if (!c || !ctx) return;
    let raf = 0, last = 0;
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.033); last = now;
      const s = st.current;
      if (!s.paused && s.game.ended === null) {
        const speed = 340;
        const k = s.keys;
        let x0 = s.game.mallets[0].x, y0 = s.game.mallets[0].y;
        if (k.KeyA) x0 -= speed * dt; if (k.KeyD) x0 += speed * dt; if (k.KeyW) y0 -= speed * dt; if (k.KeyS) y0 += speed * dt;
        s.game.mallets[0] = moveMallet(s.game.mallets[0], 0, x0, y0, dt);
        if (mode === 'two') {
          let x1 = s.game.mallets[1].x, y1 = s.game.mallets[1].y;
          if (k.ArrowLeft) x1 -= speed * dt; if (k.ArrowRight) x1 += speed * dt; if (k.ArrowUp) y1 -= speed * dt; if (k.ArrowDown) y1 += speed * dt;
          s.game.mallets[1] = moveMallet(s.game.mallets[1], 1, x1, y1, dt);
        } else {
          s.game.mallets[1] = stepAiMallet(s.game, cfg, dt);
        }
        const prev = s.game.score.slice() as [number, number];
        s.game = stepHockey(s.game, dt, cfg.goal);
        if (s.game.score[0] !== prev[0] || s.game.score[1] !== prev[1]) {
          setScore([...s.game.score] as [number, number]);
          if (s.game.ended !== null) {
            s.paused = true;
            const won = s.game.ended === 0;
            if (mode === 'ai' && won) persist(applyLevelClear(save, level, starsForMatch(s.game.score, cfg.goal, true), s.game.score[0], TH_LEVEL_COUNT));
            setHud(s.game.ended === 0 ? '左侧获胜！' : mode === 'ai' ? '人机获胜。' : '右侧获胜！');
          }
        }
      }
      const g: HockeyState = s.game;
      ctx.fillStyle = '#14324a'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#8fd0e8'; ctx.lineWidth = 4; ctx.strokeRect(18, 18, W - 36, H - 36);
      ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.moveTo(W / 2, 22); ctx.lineTo(W / 2, H - 22); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#0d1c28';
      ctx.fillRect(10, H / 2 - 60, 16, 120); ctx.fillRect(W - 26, H / 2 - 60, 16, 120);
      if (hintOn) {
        const h = hintStand(g, 0);
        ctx.strokeStyle = '#dd9a22'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(h.x, h.y, MALLET_R, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.fillStyle = '#d1712c'; ctx.beginPath(); ctx.arc(g.mallets[0].x, g.mallets[0].y, MALLET_R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3ec3c9'; ctx.beginPath(); ctx.arc(g.mallets[1].x, g.mallets[1].y, MALLET_R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f4f1ea'; ctx.beginPath(); ctx.arc(g.puck.x, g.puck.y, PUCK_R, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8f6ff'; ctx.font = 'bold 48px ' + theme.font.family; ctx.textAlign = 'center';
      ctx.fillText(String(g.score[0]), W / 2 - 80, 64); ctx.fillText(String(g.score[1]), W / 2 + 80, 64);
      if (s.paused) {
        ctx.fillStyle = '#0b1018bb'; ctx.fillRect(W / 2 - 200, H / 2 - 50, 400, 100);
        ctx.font = '22px ' + theme.font.family; ctx.fillStyle = '#fff';
        ctx.fillText(g.ended !== null ? hud : (s.paused ? '暂停 / 准备' : ''), W / 2, H / 2 + 8);
      }
      ctx.textAlign = 'left';
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); document.removeEventListener('visibilitychange', hide); };
  }, [level, mode, hintOn, theme, save, cfg, hud]);

  const point = (e: PointerEvent<HTMLCanvasElement>, start: boolean) => {
    e.preventDefault();
    const r = e.currentTarget.getBoundingClientRect();
    const id = e.nativeEvent.pointerId;
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    let side = pointers.current[id];
    if (start || side === undefined) {
      side = mode === 'ai' ? 0 : (x < W / 2 ? 0 : 1);
      pointers.current[id] = side;
      e.currentTarget.setPointerCapture(id);
    }
    if (mode === 'ai' && side === 1) return;
    const m = st.current.game.mallets[side];
    st.current.game.mallets[side] = moveMallet(m, side, x, y, 0.016);
    if (st.current.paused && st.current.game.ended === null) { st.current.paused = false; setHud('比赛中'); }
  };
  const release = (e: PointerEvent<HTMLCanvasElement>) => { delete pointers.current[e.nativeEvent.pointerId]; };

  return (
    <Page title="对桌冰球" width="wide" lang="zh-Hans" summary="同机空气冰球：一人一边拖动球拍。也可挑战人机。提示只画出建议站位，不会自动挡球。">
      <ImmersiveFrame layout="banded" stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」。左右半场各用一只手指拖动己方球拍，可同时操作。建议横屏。不强加方向键。</Text>}
        hudStats={<span>左侧 {score[0]} : {score[1]} {mode === 'ai' ? '人机' : '右侧'} · {hud}</span>}
        hudActions={<><Button label={st.current.paused ? '开始 / 继续' : '暂停'} variant="primary" onClick={() => { if (st.current.game.ended !== null) return; st.current.paused = !st.current.paused; setHud(st.current.paused ? '已暂停' : '比赛中'); }} /><Button label={hintOn ? '关闭站位提示' : '站位提示'} onClick={() => setHintOn(!hintOn)} /><Button label="重开" onClick={reset} /></>}
        pageActions={<>
          <Select label="模式" value={mode} onChange={(v: string) => setMode(v as 'ai' | 'two')} options={[{ value: 'two', label: '同机双人' }, { value: 'ai', label: '人机' }]} />
        </>}
      >
        {mode === 'ai' ? (
          <Section>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {TH_LEVELS.map((lv, i) => (
                <Button key={i} label={'人机第 ' + (i + 1) + ' 档（先至 ' + lv.goal + ' 分）' + (save.stars[i] ? ' · ' + save.stars[i] + ' 星' : '')} disabled={i >= save.unlocked} onClick={() => setLevel(i)} />
              ))}
            </div>
          </Section>
        ) : null}
        <canvas ref={canvas} width={W} height={H} aria-label="对桌冰球台，左右拖动球拍" onPointerDown={(e: PointerEvent<HTMLCanvasElement>) => point(e, true)} onPointerMove={(e: PointerEvent<HTMLCanvasElement>) => point(e, false)} onPointerUp={release} onPointerCancel={release} style={immersive ? { width: fit.width, height: fit.height, display: 'block', touchAction: 'none', borderRadius: 12 } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', touchAction: 'none', borderRadius: 12 }} />
        <Section><Text>{hud}{hintOn ? ' ' + hintStand(st.current.game, 0).reason : ''}</Text></Section>
        <div className="imm-help">
          <Section heading="怎么玩">
            <Text>球台左右各有球门，先到本档目标分者胜。同机双人时左侧为玩家一（WASD 或左半场拖动），右侧为玩家二（方向键或右半场拖动），两指可同时拖。人机有三档，胜出且净胜较多为三星，进度写入 table-hockey-save。站位提示只画参考圈，不会自动移动球拍。切到后台会暂停。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
