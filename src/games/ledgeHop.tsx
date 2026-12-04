import {
  Page, Section, Text, Button, useEffect, useRef, useState, useGrokTheme,
} from '../compat/grok-canvas';
import { HandheldPad } from '../mobile/HandheldPad';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave } from '../rules/progressSave';
import {
  LH_H as H, LH_LEVELS, LH_LEVEL_COUNT, LH_SAVE_KEY, LH_W as W, PLAYER_H, PLAYER_W,
  createLedge, hintLedge, starsForLedge, stepLedge,
  type LedgePlayer, type MovingPlat,
} from '../rules/ledgeHop';

export default function LedgeHop() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, W, H, immersive, true);
  const [save, setSave] = useState<LevelSave>(() => loadLevelSave(LH_SAVE_KEY, LH_LEVEL_COUNT));
  const [level, setLevel] = useState(0);
  const [hud, setHud] = useState('左右移动，跳过缺口和尖刺，到达终点旗。');
  const [hintOn, setHintOn] = useState(true);
  const input = useRef({ left: false, right: false, jump: false });
  const st = useRef({ player: createLedge(0).player as LedgePlayer, movers: [] as MovingPlat[], mode: 'ready' as 'ready' | 'play' | 'paused' | 'over' | 'win' });

  const persist = (next: LevelSave) => { setSave(next); writeLevelSave(LH_SAVE_KEY, next); };

  const reset = (lv = level) => {
    const born = createLedge(lv);
    st.current = { player: born.player, movers: born.movers, mode: 'ready' };
    input.current = { left: false, right: false, jump: false };
    setHud('第 ' + (lv + 1) + ' 段，点跳跃或按方向出发。短关跑酷，不是大地图。');
  };

  const begin = () => {
    const s = st.current;
    if (s.mode === 'ready') { s.mode = 'play'; setHud('跑起来！'); }
    if (s.mode === 'over' || s.mode === 'win') reset();
  };

  useEffect(() => { reset(level); }, [level]);

  useEffect(() => {
    const c = canvas.current, ctx = c?.getContext('2d'); if (!c || !ctx) return;
    let raf = 0, last = 0;
    const hide = () => { if (document.hidden && st.current.mode === 'play') { st.current.mode = 'paused'; setHud('已暂停'); } };
    const key = (e: KeyboardEvent) => {
      const down = e.type === 'keydown';
      if (['ArrowLeft', 'KeyA'].includes(e.code)) { input.current.left = down; if (down) begin(); }
      if (['ArrowRight', 'KeyD'].includes(e.code)) { input.current.right = down; if (down) begin(); }
      if (['ArrowUp', 'KeyW', 'Space'].includes(e.code)) { e.preventDefault(); input.current.jump = down; if (down && !e.repeat) begin(); }
      if (e.code === 'KeyP' && down && !e.repeat) {
        if (st.current.mode === 'play') { st.current.mode = 'paused'; setHud('已暂停'); }
        else if (st.current.mode === 'paused') { st.current.mode = 'play'; setHud('继续跑'); }
      }
    };
    window.addEventListener('keydown', key); window.addEventListener('keyup', key); document.addEventListener('visibilitychange', hide);
    const frame = (now: number) => {
      const dt = Math.min((now - (last || now)) / 1000, 0.033); last = now;
      const s = st.current;
      const levelData = LH_LEVELS[level];
      if (s.mode === 'play') {
        const out = stepLedge(s.player, levelData, s.movers, input.current, dt);
        s.player = out.player; s.movers = out.movers;
        if (!s.player.alive) { s.mode = 'over'; setHud(s.player.fail === 'spike' ? '碰到尖刺了' : '掉下平台了'); }
        else if (s.player.won) {
          const stars = starsForLedge(levelData, s.player);
          persist(applyLevelClear(save, level, stars, Math.max(0, 200 - Math.round(s.player.time * 10)), LH_LEVEL_COUNT));
          s.mode = 'win'; setHud('到达终点！' + stars + ' 星');
        }
      }
      const p = s.player;
      const cam = Math.max(0, Math.min(levelData.width - W, p.x - 180));
      ctx.fillStyle = '#1a2738'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#31465f';
      for (let i = 0; i < 10; i++) ctx.fillRect(((i * 180 - cam * 0.25) % (W + 180)), 40, 80, 90);
      ctx.fillStyle = '#2d6a4f';
      for (const plat of [...levelData.platforms, ...s.movers]) ctx.fillRect(plat.x - cam, plat.y, plat.w, plat.h);
      ctx.fillStyle = '#c44c3a';
      for (const sp of levelData.spikes) {
        for (let x = sp.x; x < sp.x + sp.w; x += 10) {
          ctx.beginPath(); ctx.moveTo(x - cam, sp.y + sp.h); ctx.lineTo(x - cam + 5, sp.y); ctx.lineTo(x - cam + 10, sp.y + sp.h); ctx.fill();
        }
      }
      const g = levelData.goal;
      ctx.fillStyle = '#dd9a22'; ctx.fillRect(g.x - cam, g.y, 8, g.h);
      ctx.fillStyle = '#e85d4c'; ctx.fillRect(g.x - cam + 8, g.y, 28, 18);
      if (hintOn) {
        const h = hintLedge(levelData, p);
        if (h.action === 'jump') { ctx.fillStyle = '#dd9a2288'; ctx.fillRect(p.x - cam + PLAYER_W + 4, p.y, 36, PLAYER_H); }
      }
      ctx.fillStyle = '#f0d2b0'; ctx.fillRect(p.x - cam, p.y, PLAYER_W, PLAYER_H);
      ctx.fillStyle = '#1a5fb8'; ctx.fillRect(p.x - cam, p.y, PLAYER_W, 6);
      ctx.fillStyle = '#f7f5f0'; ctx.font = '16px ' + theme.font.family;
      ctx.fillText('时间 ' + p.time.toFixed(1) + 's', 16, 24);
      if (s.mode !== 'play') {
        ctx.fillStyle = '#0b1018cc'; ctx.fillRect(200, 90, 440, 130);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 22px ' + theme.font.family; ctx.textAlign = 'center';
        ctx.fillText(hud, 420, 150);
        ctx.font = '16px ' + theme.font.family; ctx.fillText(s.mode === 'ready' ? '方向或跳跃出发' : '再按一次重来或继续', 420, 186);
        ctx.textAlign = 'left';
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('keydown', key); window.removeEventListener('keyup', key); document.removeEventListener('visibilitychange', hide); };
  }, [level, hintOn, theme, save, hud]);

  return (
    <Page title="短平台跳跃" width="wide" lang="zh-Hans" summary="四段短关平台跑酷：左右跑、起跳越过缺口和尖刺，碰到终点旗即可。不是大型横版冒险。">
      <ImmersiveFrame layout="overlay" stageRef={stageRef}
        intro={<Text>手机可点「全屏游玩」。左右移动，上方或「跳」起跳。建议横屏。</Text>}
        hudStats={<span>{hud}</span>}
        hudActions={<><Button label="跳" variant="primary" onClick={() => { begin(); input.current.jump = true; setTimeout(() => { input.current.jump = false; }, 80); }} /><Button label={st.current.mode === 'paused' ? '继续' : '暂停'} onClick={() => {
          const s = st.current;
          if (s.mode === 'play') { s.mode = 'paused'; setHud('已暂停'); }
          else if (s.mode === 'paused') { s.mode = 'play'; setHud('继续跑'); }
        }} /><Button label={hintOn ? '关闭提示' : '打开提示'} onClick={() => setHintOn(!hintOn)} /><Button label="重开" onClick={() => reset()} /></>}
        pad={<HandheldPad
          dirs={{
            left: { mode: 'hold', onDown: () => { input.current.left = true; begin(); }, onUp: () => { input.current.left = false; }, ariaLabel: '向左' },
            right: { mode: 'hold', onDown: () => { input.current.right = true; begin(); }, onUp: () => { input.current.right = false; }, ariaLabel: '向右' },
            up: { mode: 'tap', onDown: () => { input.current.jump = true; begin(); setTimeout(() => { input.current.jump = false; }, 80); }, ariaLabel: '跳跃' },
          }}
          actions={[{ label: '跳', ariaLabel: '跳跃', onDown: () => { input.current.jump = true; begin(); setTimeout(() => { input.current.jump = false; }, 80); } }]}
        />}
        help={<Text>A / ← 左移，D / → 右移，空格 / ↑ / W 跳跃，P 暂停。提示只标出前方可能的缺口，不会代跳。</Text>}
      >
        <Section>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {LH_LEVELS.map((_, i) => (
              <Button key={i} label={'第 ' + (i + 1) + ' 段' + (save.stars[i] ? ' · ' + save.stars[i] + ' 星' : '')} disabled={i >= save.unlocked} onClick={() => setLevel(i)} />
            ))}
          </div>
        </Section>
        <canvas ref={canvas} width={W} height={H} aria-label="短平台跳跃" style={immersive ? { width: fit.width, height: fit.height, display: 'block', touchAction: 'none', borderRadius: 12 } : { width: '100%', maxWidth: W, height: 'auto', display: 'block', touchAction: 'none', borderRadius: 12 }} />
        <Section><Text>{hintOn ? hintLedge(LH_LEVELS[level], st.current.player).reason : hud}</Text></Section>
        <div className="imm-help">
          <Section heading="怎么玩">
            <Text>每关只有一小段平台，目标是跑到旗子。缺口要跳，地上尖刺也要跳过，有的关卡有来回移动的踏板。进度写入本机 ledge-hop-save，不跨设备同步。</Text>
          </Section>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
