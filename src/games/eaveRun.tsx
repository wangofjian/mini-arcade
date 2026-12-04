import {
  Page, Section, Text, Button, useState, useEffect, useRef, useGrokTheme,
} from '../compat/grok-canvas';
import { HandheldPad } from '../mobile/HandheldPad';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave } from '../rules/progressSave';
import {
  ER_LEVELS, ER_LEVEL_COUNT, ER_SAVE_KEY, createRunner, hintEave, inActionWindow, starsForRun, stepRunner,
  type RunnerState,
} from '../rules/eaveRun';

const W = 840, H = 320;

export default function App() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const [save, setSave] = useState<LevelSave>(() => loadLevelSave(ER_SAVE_KEY, ER_LEVEL_COUNT));
  const [level, setLevel] = useState(0);
  const [hud, setHud] = useState({ text: '点跳跃或滑铲出发', mode: 'ready' as 'ready' | 'play' | 'paused' | 'over' | 'win' });
  const [hintOn, setHintOn] = useState(true);
  const input = useRef({ jump: false, slide: false, jumpTap: false });
  const st = useRef({ runner: createRunner(), mode: 'ready' as typeof hud.mode });

  const persist = (next: LevelSave) => { setSave(next); writeLevelSave(ER_SAVE_KEY, next); };

  const reset = (lv = level) => {
    st.current = { runner: createRunner(), mode: 'ready' };
    setHud({ text: '第 ' + (lv + 1) + ' 段屋檐，点跳跃开始', mode: 'ready' });
  };

  const startJump = () => {
    const s = st.current;
    if (s.mode === 'ready') { s.mode = 'play'; setHud({ text: '跑起来！', mode: 'play' }); }
    if (s.mode === 'play') { input.current.jump = true; input.current.jumpTap = true; }
    if (s.mode === 'over' || s.mode === 'win') reset();
  };

  useEffect(() => { reset(level); }, [level]);

  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext('2d'); if (!c || !ctx) return;
    let raf = 0, last = 0;
    const hide = () => { if (document.hidden && st.current.mode === 'play') { st.current.mode = 'paused'; setHud({ text: '已暂停', mode: 'paused' }); } };
    const key = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (!e.repeat) startJump(); }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { input.current.slide = e.type === 'keydown'; }
      if (e.code === 'KeyP' && !e.repeat) {
        if (st.current.mode === 'play') { st.current.mode = 'paused'; setHud({ text: '已暂停', mode: 'paused' }); }
        else if (st.current.mode === 'paused') { st.current.mode = 'play'; setHud({ text: '继续跑', mode: 'play' }); }
      }
    };
    window.addEventListener('keydown', key); window.addEventListener('keyup', key); document.addEventListener('visibilitychange', hide);
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.033); last = now;
      const s = st.current;
      const levelData = ER_LEVELS[level];
      if (s.mode === 'play') {
        const inp = { jump: input.current.jumpTap || input.current.jump, slide: input.current.slide };
        input.current.jumpTap = false;
        s.runner = stepRunner(s.runner, levelData, inp, dt);
        if (!s.runner.alive) { s.mode = 'over'; setHud({ text: s.runner.fail === 'gap' ? '踩空了屋檐缺口' : s.runner.fail === 'beam' ? '碰到低梁' : s.runner.fail === 'lantern' ? '撞到灯笼' : '时间到了', mode: 'over' }); }
        else if (s.runner.finished) {
          const stars = starsForRun(levelData, s.runner);
          persist(applyLevelClear(save, level, stars, Math.round((levelData.timeLimit - s.runner.time) * 10), ER_LEVEL_COUNT));
          s.mode = 'win'; setHud({ text: '到达檐角！' + stars + ' 星', mode: 'win' });
        }
      }
      const r = s.runner;
      const cam = Math.max(0, r.x - 140);
      ctx.fillStyle = '#1c2330'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#32415a';
      for (let i = 0; i < 8; i++) { const x = ((i * 160 - cam * 0.3) % (W + 160)); ctx.fillRect(x, 40, 70, 90); }
      const groundY = 230;
      ctx.fillStyle = '#6a4a32'; ctx.fillRect(0, groundY + 20, W, H - groundY);
      ctx.fillStyle = '#b67a3e';
      const drawEave = (x0: number, x1: number) => { ctx.fillRect(x0 - cam, groundY, x1 - x0, 22); };
      let cursor = 0;
      for (const h of levelData.hazards) {
        if (h.kind === 'gap') { drawEave(cursor, h.x); cursor = h.x + h.w; }
      }
      drawEave(cursor, levelData.length + 80);
      for (const h of levelData.hazards) {
        const x = h.x - cam;
        const active = hintOn && inActionWindow(h, r.x);
        if (h.kind === 'beam') { ctx.fillStyle = active ? '#dd9a22' : '#c8b48a'; ctx.fillRect(x, groundY - 52, h.w, 14); }
        if (h.kind === 'lantern') { ctx.fillStyle = active ? '#dd9a22' : '#d9a441'; ctx.beginPath(); ctx.arc(x + h.w / 2, groundY - 58, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#eee'; ctx.beginPath(); ctx.moveTo(x + h.w / 2, groundY - 90); ctx.lineTo(x + h.w / 2, groundY - 70); ctx.stroke(); }
        if (h.kind === 'gap' && active) { ctx.fillStyle = '#dd9a2288'; ctx.fillRect(x, groundY, h.w, 22); }
      }
      const px = r.x - cam, py = groundY - 8 - r.y;
      ctx.fillStyle = '#f0d2b0';
      const hgt = r.slide > 0 ? 18 : 36;
      ctx.fillRect(px - 10, py - hgt, 22, hgt);
      ctx.fillStyle = '#1a5fb8'; ctx.fillRect(px - 10, py - hgt, 22, 6);
      ctx.fillStyle = '#f7f5f0'; ctx.font = '16px ' + theme.font.family;
      ctx.fillText('时间 ' + Math.max(0, levelData.timeLimit - r.time).toFixed(1) + 's', 16, 24);
      if (s.mode !== 'play') {
        ctx.fillStyle = '#0b1018cc'; ctx.fillRect(200, 80, 440, 130);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 22px ' + theme.font.family; ctx.textAlign = 'center';
        ctx.fillText(hud.text, 420, 140);
        ctx.font = '16px ' + theme.font.family; ctx.fillText(s.mode === 'ready' ? '跳跃或点画面出发' : '再点一次重来或继续', 420, 176);
        ctx.textAlign = 'left';
      }
      input.current.jump = false;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); document.removeEventListener('visibilitychange', hide); };
  }, [level, hintOn, theme, save, hud.text]);

  const hint = hintEave(ER_LEVELS[level], st.current.runner.x);

  return (
    <Page title="屋檐疾走" width="wide" lang="zh-Hans" summary="沿着屋檐短程奔跑：自动向前，跳跃过缺口和灯笼，滑铲过低梁。提示只标出前方危险，不会代跳。">
      <ImmersiveFrame layout="overlay" stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」。画面或「跳」起跳，按住「铲」滑行。建议横屏。</Text>}
        hudStats={<span>{hud.text}</span>}
        hudActions={<><Button label="跳" variant="primary" onClick={startJump} /><Button label={st.current.mode === 'paused' ? '继续' : '暂停'} onClick={() => {
          const s = st.current;
          if (s.mode === 'play') { s.mode = 'paused'; setHud({ text: '已暂停', mode: 'paused' }); }
          else if (s.mode === 'paused') { s.mode = 'play'; setHud({ text: '继续跑', mode: 'play' }); }
        }} /><Button label={hintOn ? '关闭提示' : '打开提示'} onClick={() => setHintOn(!hintOn)} /><Button label="重开" onClick={() => reset()} /></>}
        pad={<HandheldPad
          dirs={{
            up: { mode: 'tap', onDown: () => startJump(), ariaLabel: '跳跃' },
            down: { mode: 'hold', onDown: () => { input.current.slide = true; }, onUp: () => { input.current.slide = false; }, ariaLabel: '滑铲' },
          }}
          actions={[{ label: '跳', ariaLabel: '跳跃', onDown: () => startJump() }]}
        />}
        help={<Text>空格 / ↑ / W 跳跃，↓ / S 滑铲，P 暂停。提示只把即将遇到的缺口、灯笼或低梁标黄，不会自动起跳或滑行。</Text>}
      >
        <Section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {ER_LEVELS.map((_, i) => (
              <Button key={i} label={'第 ' + (i + 1) + ' 段' + (save.stars[i] ? ' · ' + save.stars[i] + ' 星' : '')} disabled={i >= save.unlocked} onClick={() => setLevel(i)} />
            ))}
          </div>
        </Section>
        <canvas ref={canvas} width={W} height={H} aria-label="屋檐疾走，点画面跳跃" onPointerDown={(e) => { e.preventDefault(); startJump(); }} style={immersive ? { width: fit.width, height: fit.height, display: 'block', touchAction: 'none', borderRadius: 12 } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', touchAction: 'none', borderRadius: 12 }} />
        <Section><Text>{hintOn ? hint.reason : hud.text}</Text></Section>
        <div className="imm-help">
          <Section heading="怎么玩">
            <Text>角色会自动沿屋檐向前跑，这是短程闯关而不是大地图平台跳跃。缺口要跳过，半空灯笼要跳过，低梁要滑铲。限时到达檐角，剩余时间多为三星。提示只高亮前方障碍，从不代操。进度写入本机 eave-run-save，不跨设备同步。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
