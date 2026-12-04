import {
  Page, Section, Text, Button, useEffect, useRef, useState, useGrokTheme,
} from '../compat/grok-canvas';
import { HandheldPad } from '../mobile/HandheldPad';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave } from '../rules/progressSave';
import {
  HOME_ROW, LC_H as H, LC_HOMES, LC_LEVEL_COUNT, LC_SAVE_KEY, LC_TILE, LC_W as W,
  MID_ROW, ROAD_ROWS, START_ROW, WATER_ROWS, createLily, hintLily, hopLily, starsForLily, stepLily,
  type Dir, type LilyState,
} from '../rules/lilyCross';

export default function LilyCross() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const [save, setSave] = useState<LevelSave>(() => loadLevelSave(LC_SAVE_KEY, LC_LEVEL_COUNT));
  const [level, setLevel] = useState(0);
  const [hud, setHud] = useState('方向键或十字键跳格子，穿过车道和河面。');
  const [hintOn, setHintOn] = useState(true);
  const st = useRef({ game: createLily(0), paused: true, mode: 'ready' as 'ready' | 'play' | 'paused' | 'over' | 'win' });

  const persist = (next: LevelSave) => { setSave(next); writeLevelSave(LC_SAVE_KEY, next); };

  const reset = (lv = level) => {
    st.current = { game: createLily(lv), paused: true, mode: 'ready' };
    setHud('第 ' + (lv + 1) + ' 关，点开始或按方向出发。填满岸上莲叶。');
  };

  const startOrHop = (dir: Dir) => {
    const s = st.current;
    if (s.mode === 'ready' || s.mode === 'paused') { s.mode = 'play'; s.paused = false; setHud('过河！'); }
    if (s.mode === 'over' || s.mode === 'win') { reset(); return; }
    if (s.mode === 'play') s.game = hopLily(s.game, dir);
  };

  useEffect(() => { reset(level); }, [level]);

  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext('2d'); if (!c || !ctx) return;
    let raf = 0, last = 0;
    const hide = () => { if (document.hidden && st.current.mode === 'play') { st.current.mode = 'paused'; st.current.paused = true; setHud('已暂停'); } };
    const key = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
      const dir = map[e.code];
      if (dir && e.type === 'keydown' && !e.repeat) { e.preventDefault(); startOrHop(dir); }
      if (e.code === 'KeyP' && e.type === 'keydown' && !e.repeat) {
        if (st.current.mode === 'play') { st.current.mode = 'paused'; st.current.paused = true; setHud('已暂停'); }
        else if (st.current.mode === 'paused') { st.current.mode = 'play'; st.current.paused = false; setHud('继续过河'); }
      }
    };
    window.addEventListener('keydown', key); window.addEventListener('keyup', key); document.addEventListener('visibilitychange', hide);
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.033); last = now;
      const s = st.current;
      if (s.mode === 'play' && !s.paused) {
        const prevLives = s.game.lives;
        const prevDone = s.game.finishedLevel;
        s.game = stepLily(s.game, dt);
        if (s.game.finishedLevel && !prevDone) {
          persist(applyLevelClear(save, level, starsForLily(s.game), Math.round((s.game.timeLimit - s.game.time) * 10), LC_LEVEL_COUNT));
          s.mode = 'win'; s.paused = true;
          setHud(s.game.won ? '全部关卡完成！' : '本关莲叶都站满了，' + starsForLily(s.game) + ' 星');
        } else if (!s.game.alive) {
          s.mode = 'over'; s.paused = true;
          setHud(s.game.fail === 'car' ? '被车撞到，生命用尽。' : s.game.fail === 'water' ? '落水，生命用尽。' : '时间到或越界，生命用尽。');
        } else if (s.game.lives < prevLives) {
          const why = s.game.fail === 'car' ? '被车撞到' : s.game.fail === 'water' ? '落水了' : s.game.fail === 'home' ? '莲叶不对或已被占' : s.game.fail === 'edge' ? '掉出河岸' : '时间不够了';
          setHud(why + '，还剩 ' + s.game.lives + ' 条命。');
        }
      }
      const g: LilyState = s.game;
      ctx.fillStyle = '#14301f'; ctx.fillRect(0, 0, W, H);
      for (let r = 0; r < 12; r++) {
        if (r === START_ROW || r === MID_ROW) ctx.fillStyle = '#3d6b3a';
        else if (r === HOME_ROW) ctx.fillStyle = '#2f5c38';
        else if (ROAD_ROWS.includes(r)) ctx.fillStyle = r % 2 ? '#2a2d33' : '#32363e';
        else if (WATER_ROWS.includes(r)) ctx.fillStyle = r % 2 ? '#1c5d86' : '#18709a';
        else ctx.fillStyle = '#1c3c28';
        ctx.fillRect(0, r * LC_TILE, W, LC_TILE);
      }
      LC_HOMES.forEach((col, i) => {
        ctx.fillStyle = g.homes[i] ? '#7dce6a' : '#c9e39a';
        ctx.beginPath(); ctx.arc((col + 0.5) * LC_TILE, 0.5 * LC_TILE, 16, 0, Math.PI * 2); ctx.fill();
      });
      for (const m of g.movers) {
        ctx.fillStyle = m.kind === 'car' ? '#d4553a' : '#8a5a2b';
        const y = m.row * LC_TILE + 8;
        ctx.fillRect(m.x, y, m.w, LC_TILE - 16);
        if (m.kind === 'car') { ctx.fillStyle = '#f0e6c8'; ctx.fillRect(m.x + 8, y + 6, 10, LC_TILE - 28); }
      }
      if (hintOn) {
        const h = hintLily(g);
        if (h.dir === 'up') {
          ctx.fillStyle = '#dd9a2244';
          ctx.fillRect(g.frog.x - 18, g.frog.y - LC_TILE - 18, 36, 36);
        }
      }
      ctx.fillStyle = '#68c15a';
      ctx.beginPath(); ctx.ellipse(g.frog.x, g.frog.y + 4, 14, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d7f3a6';
      ctx.beginPath(); ctx.arc(g.frog.x, g.frog.y - 6, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#14301f';
      ctx.fillRect(g.frog.x - 3, g.frog.y - 8, 2, 2); ctx.fillRect(g.frog.x + 2, g.frog.y - 8, 2, 2);
      ctx.fillStyle = '#f7f5f0'; ctx.font = '15px ' + theme.font.family;
      ctx.fillText('命 ' + g.lives + '  时间 ' + Math.max(0, g.timeLimit - g.time).toFixed(1) + 's  莲叶 ' + g.homes.filter(Boolean).length + '/' + LC_HOMES.length, 10, 20);
      if (s.mode !== 'play') {
        ctx.fillStyle = '#0b1018bb'; ctx.fillRect(30, 180, W - 60, 120);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 20px ' + theme.font.family; ctx.textAlign = 'center';
        ctx.fillText(hud, W / 2, 240);
        ctx.font = '14px ' + theme.font.family; ctx.fillText(s.mode === 'ready' ? '按方向或点十字键开始' : '再按方向重来或继续', W / 2, 270);
        ctx.textAlign = 'left';
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); document.removeEventListener('visibilitychange', hide); };
  }, [level, hintOn, theme, save, hud]);

  const dirCfg = (dir: Dir) => ({ mode: 'tap' as const, onDown: () => startOrHop(dir), ariaLabel: dir === 'up' ? '向上' : dir === 'down' ? '向下' : dir === 'left' ? '向左' : '向右' });

  return (
    <Page title="青蛙过河" width="wide" lang="zh-Hans" summary="一格一跳，先穿过车道再踏河上浮木，占满对岸莲叶。车撞、落水或漂出河边都会丢掉一条命。速度随关卡加快。">
      <ImmersiveFrame layout="overlay" stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」，用十字键跳动。建议竖屏。提示只淡标前方一格，不会代跳。</Text>}
        hudStats={<span>{hud}</span>}
        hudActions={<><Button label={st.current.mode === 'paused' ? '继续' : '暂停'} onClick={() => {
          const s = st.current;
          if (s.mode === 'play') { s.mode = 'paused'; s.paused = true; setHud('已暂停'); }
          else if (s.mode === 'paused') { s.mode = 'play'; s.paused = false; setHud('继续过河'); }
        }} /><Button label={hintOn ? '关闭提示' : '打开提示'} onClick={() => setHintOn(!hintOn)} /><Button label="重开" onClick={() => reset()} /></>}
        pad={<HandheldPad dirs={{ up: dirCfg('up'), down: dirCfg('down'), left: dirCfg('left'), right: dirCfg('right') }} />}
        help={<Text>方向键或 WASD 跳动，P 暂停。站在浮木上会随木移动。提示不会自动跳。</Text>}
      >
        <Section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {Array.from({ length: LC_LEVEL_COUNT }, (_, i) => (
              <Button key={i} label={'第 ' + (i + 1) + ' 关' + (save.stars[i] ? ' · ' + save.stars[i] + ' 星' : '')} disabled={i >= save.unlocked} onClick={() => setLevel(i)} />
            ))}
          </div>
        </Section>
        <canvas ref={canvas} width={W} height={H} aria-label="青蛙过河，用方向跳动"
          style={immersive ? { width: fit.width, height: fit.height, display: 'block', touchAction: 'none', borderRadius: 12 } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', touchAction: 'none', borderRadius: 12 }} />
        <Section><Text>{hintOn ? hintLily(st.current.game).reason : hud}</Text></Section>
        <div className="imm-help">
          <Section heading="怎么玩">
            <Text>一共四关短途过河，不是大地图自由探索。每关要跳上对岸全部空莲叶。车道上来往车辆，河面上是流动浮木，必须踏在木上。难度主要来自车与木的速度加快。进度写入本机 lily-cross-save，不跨设备同步。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
