import {
  Page,
  Button,
  useEffect,
  useRef,
  useState,
  useGrokTheme,
} from '../compat/grok-canvas';
import { ImmersiveFrame } from '../mobile/ImmersiveFrame';
import { useImmersivePlay } from '../mobile/immersivePlay';
import { useStageFit } from '../mobile/useStageFit';
import { clientToLogical } from '../mobile/coords';
import { applyLevelClear, loadLevelSave, writeLevelSave, type LevelSave } from '../rules/progressSave';
import {
  SP_DT,
  SP_G,
  SP_GROUND,
  SP_HEIGHT,
  SP_MAX_PULL,
  SP_SLING,
  SP_WIDTH,
  launchVelocity,
  livingTargets,
  type SpBody,
} from '../rules/slingPhysics';
import {
  SW_LEVELS,
  SW_LEVEL_COUNT,
  SW_SAVE_KEY,
  ammoLeft,
  createSwMatch,
  currentShot,
  fireSw,
  shotRadius,
  tickSw,
  type ShotKind,
  type SwMatch,
} from '../rules/slingWorkshop';

const CW = SP_WIDTH;
const CH = SP_HEIGHT;
type Ctx = CanvasRenderingContext2D;

const AMMO: Record<ShotKind, { name: string; hint: string; color: string }> = {
  cork: { name: '木塞', hint: '轻重适中，适合试射和打碎玻璃', color: '#d6a45e' },
  iron: { name: '铁珠', hint: '分量很沉，适合砸开石头和木梁', color: '#77818c' },
  rubber: { name: '橡皮弹', hint: '弹性很强，可借助反弹击中陶罐', color: '#8964b8' },
};

const GLAZES = [
  { light: '#f6b184', mid: '#cf7048', dark: '#8d402b', deco: '#fff0cc' },
  { light: '#9cddd0', mid: '#368f83', dark: '#205e58', deco: '#fff1cc' },
  { light: '#a9c8e4', mid: '#527eaa', dark: '#304f76', deco: '#fff2d3' },
  { light: '#f7dc99', mid: '#cda04d', dark: '#896027', deco: '#fff8e5' },
];

function seeded(i: number) {
  const n = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, rot = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2);
  ctx.fill();
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, fill: string | CanvasGradient, r = 0) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  if (r) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

function drawAmmo(ctx: Ctx, kind: string, x: number, y: number, r: number, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'cork') {
    ctx.rotate(angle - 0.32);
    const g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, '#9b6435');
    g.addColorStop(0.25, '#dfb477');
    g.addColorStop(0.48, '#f0ce96');
    g.addColorStop(0.8, '#c99555');
    g.addColorStop(1, '#8d572e');
    ctx.beginPath();
    ctx.moveTo(-r * 0.85, -r * 0.62);
    ctx.lineTo(r * 0.85, -r * 0.62);
    ctx.lineTo(r * 0.68, r * 0.68);
    ctx.quadraticCurveTo(0, r * 1.17, -r * 0.68, r * 0.68);
    ctx.closePath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#704623';
    ctx.lineWidth = Math.max(1, r * 0.11);
    ctx.stroke();
    for (let i = 0; i < 15; i++) {
      const px = (seeded(i + 3) - 0.5) * r * 1.18;
      const py = (-0.28 + seeded(i + 31) * 0.96) * r;
      ellipse(ctx, px, py, r * (0.06 + seeded(i + 8) * 0.09), r * 0.055, i % 3 ? '#925d3055' : '#fff0c8aa');
    }
    ellipse(ctx, 0, -r * 0.64, r * 0.88, r * 0.36, '#f3d8a8');
    ctx.strokeStyle = '#80532d';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath(); ctx.ellipse(0, -r * 0.64, r * 0.88, r * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#cda36c';
    ctx.beginPath(); ctx.ellipse(0, -r * 0.64, r * 0.57, r * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffe4b4';
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, r * 0.65);
    ctx.quadraticCurveTo(0, r * 1.02, r * 0.65, r * 0.65);
    ctx.stroke();
  } else if (kind === 'iron') {
    const g = ctx.createRadialGradient(-r * 0.38, -r * 0.42, r * 0.04, 0, 0, r * 1.12);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.15, '#eef1f2');
    g.addColorStop(0.3, '#aeb8c1');
    g.addColorStop(0.56, '#687380');
    g.addColorStop(0.8, '#343c46');
    g.addColorStop(0.94, '#596370');
    g.addColorStop(1, '#252c34');
    ellipse(ctx, 0, 0, r, r, g);
    ctx.strokeStyle = '#2b3038';
    ctx.lineWidth = Math.max(1, r * 0.09);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#d5dde480';
    ctx.lineWidth = r * 0.12;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.77, 0.2, 1.35); ctx.stroke();
    ellipse(ctx, -r * 0.34, -r * 0.4, r * 0.25, r * 0.13, '#ffffffdd', -0.65);
  } else {
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r * 1.1);
    g.addColorStop(0, '#e8d5ff');
    g.addColorStop(0.3, '#b18cdd');
    g.addColorStop(0.7, '#835bb5');
    g.addColorStop(1, '#513775');
    ellipse(ctx, 0, 0, r, r, g);
    ctx.strokeStyle = '#4d326b';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.rotate(angle - 0.45);
    ctx.strokeStyle = '#f0dcff';
    ctx.lineWidth = r * 0.15;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.92, r * 0.4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#5e3e8733';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath(); ctx.ellipse(0, r * 0.16, r * 0.85, r * 0.36, 0, 0.1, Math.PI - 0.1); ctx.stroke();
    ellipse(ctx, -r * 0.35, -r * 0.5, r * 0.24, r * 0.12, '#ffffffd9', -0.3);
  }
  ctx.restore();
}

function drawPot(ctx: Ctx, x: number, y: number, r: number, id: number, angle = 0, ratio = 1) {
  const pal = GLAZES[Math.abs(id) % GLAZES.length];
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r / 18, r / 18);

  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.beginPath();
    ctx.moveTo(8, -9);
    ctx.bezierCurveTo(24, -15, 24, 7, 12, 8);
    ctx.strokeStyle = '#553526';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = pal.mid;
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.restore();
  }

  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-6.5, -13);
    ctx.lineTo(-6.5, -8);
    ctx.bezierCurveTo(-18, -5, -19, 10, -11, 16);
    ctx.quadraticCurveTo(-10, 18, 0, 18);
    ctx.quadraticCurveTo(10, 18, 11, 16);
    ctx.bezierCurveTo(19, 10, 18, -5, 6.5, -8);
    ctx.lineTo(6.5, -13);
    ctx.closePath();
  };
  body();
  const g = ctx.createLinearGradient(-16, 0, 16, 0);
  g.addColorStop(0, pal.dark);
  g.addColorStop(0.25, pal.light);
  g.addColorStop(0.48, pal.mid);
  g.addColorStop(0.82, pal.mid);
  g.addColorStop(1, pal.dark);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#54372a';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.save();
  body();
  ctx.clip();
  box(ctx, -18, 0, 36, 8, pal.deco);
  ctx.fillStyle = pal.dark;
  for (let i = -12; i <= 12; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 1.5); ctx.lineTo(i + 2.3, 4); ctx.lineTo(i, 6.5); ctx.lineTo(i - 2.3, 4);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#f7dfb4';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-15, 12); ctx.quadraticCurveTo(0, 15, 15, 12); ctx.stroke();

  // 釉面流淌纹
  ctx.fillStyle = pal.dark + '55';
  ctx.beginPath();
  ctx.moveTo(-18, -12); ctx.lineTo(18, -12); ctx.lineTo(18, -4);
  ctx.lineTo(10, -4); ctx.quadraticCurveTo(8, 1, 6, -4);
  ctx.lineTo(-2, -3); ctx.quadraticCurveTo(-4, 0, -6, -4);
  ctx.lineTo(-18, -3); ctx.closePath(); ctx.fill();

  ctx.strokeStyle = '#ffffffb8';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-10, -5); ctx.quadraticCurveTo(-14, -1, -12.5, 0); ctx.stroke();
  ellipse(ctx, -11, 10.5, 1.3, 1.8, '#ffffff99');

  if (ratio < 0.999) {
    ctx.strokeStyle = '#35241c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(4, -12); ctx.lineTo(1, -5); ctx.lineTo(6, -1); ctx.lineTo(0, 5); ctx.lineTo(4, 11);
    if (ratio < 0.7) {
      ctx.moveTo(0, 5); ctx.lineTo(-7, 3); ctx.lineTo(-11, 8);
      ctx.moveTo(4, 11); ctx.lineTo(1, 18);
    }
    ctx.stroke();
  }
  ctx.restore();

  box(ctx, -9, -16, 18, 5, pal.mid, 2);
  ctx.strokeStyle = '#54372a';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(-9, -16, 18, 5);
  ellipse(ctx, 0, -16.5, 10, 3.6, pal.light);
  ctx.beginPath(); ctx.ellipse(0, -16.5, 10, 3.6, 0, 0, Math.PI * 2); ctx.stroke();
  ellipse(ctx, 0, -16.6, 6.5, 1.8, '#493024');
  ctx.restore();
}

function paintWorkshop(ctx: Ctx) {
  const wall = ctx.createLinearGradient(0, 0, 0, SP_GROUND);
  wall.addColorStop(0, '#c9a078');
  wall.addColorStop(0.45, '#e5c49b');
  wall.addColorStop(1, '#c99e72');
  box(ctx, 0, 0, CW, CH, wall);

  // 暖色砖墙
  for (let row = 0; row < 15; row++) {
    for (let col = -1; col < 13; col++) {
      const x = col * 84 + (row % 2 ? 42 : 0);
      const y = row * 30;
      const n = seeded(row * 31 + col * 7);
      box(ctx, x + 1, y + 1, 81, 27, n > 0.5 ? '#fff0d012' : '#754a2510', 3);
      ctx.strokeStyle = '#8d603d22';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, 84, 30);
    }
  }

  const windowAt = (x: number, y: number, w: number, h: number) => {
    const arch = () => {
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y + w / 2);
      ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
    };
    ctx.save();
    ctx.translate(5, 7); arch(); ctx.fillStyle = '#6f482b44'; ctx.fill(); ctx.restore();
    arch(); ctx.fillStyle = '#765035'; ctx.fill();
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.scale((w - 18) / w, (h - 12) / h);
    ctx.translate(-(x + w / 2), -(y + h));
    arch();
    const sky = ctx.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#f8dfae');
    sky.addColorStop(1, '#fff3d2');
    ctx.fillStyle = sky; ctx.fill();
    ctx.clip();
    ellipse(ctx, x + w * 0.66, y + h * 0.3, 28, 28, '#fff8df');
    box(ctx, x, y + h * 0.72, w, h * 0.28, '#d9bd91');
    for (let i = 0; i < 4; i++) {
      const bx = x + i * w / 3 - 12;
      const bh = 38 + seeded(i + x) * 32;
      box(ctx, bx, y + h - bh, w / 3 + 5, bh, i % 2 ? '#d5b58b' : '#c9a77e');
      ctx.fillStyle = '#c19d75';
      ctx.beginPath();
      ctx.moveTo(bx - 5, y + h - bh); ctx.lineTo(bx + w / 6, y + h - bh - 24);
      ctx.lineTo(bx + w / 3 + 10, y + h - bh); ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = '#886044';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 5); ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x + 5, y + h * 0.43); ctx.lineTo(x + w - 5, y + h * 0.43);
    ctx.moveTo(x + 5, y + h * 0.72); ctx.lineTo(x + w - 5, y + h * 0.72);
    ctx.stroke();
    box(ctx, x - 12, y + h, w + 24, 12, '#8c5e3d', 2);
    box(ctx, x - 12, y + h, w + 24, 4, '#edc99a', 2);

    // 窗外射入的暖光
    ctx.fillStyle = '#fff4cf24';
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 45); ctx.lineTo(x + w - 10, y + 20);
    ctx.lineTo(x + w - 100, SP_GROUND); ctx.lineTo(x - 190, SP_GROUND);
    ctx.closePath(); ctx.fill();
  };

  windowAt(343, 102, 190, 258);
  windowAt(753, 143, 137, 217);

  // 下半部木护墙
  box(ctx, 0, 390, CW, 110, '#b88c61');
  for (let x = 0; x < CW; x += 60) {
    box(ctx, x + 5, 402, 49, 85, '#b4875b', 2);
    ctx.strokeStyle = '#8e63413d';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 5, 402, 49, 85);
    ctx.strokeStyle = '#d5ad7d66';
    ctx.beginPath(); ctx.moveTo(x + 8, 485); ctx.lineTo(x + 8, 405); ctx.lineTo(x + 51, 405); ctx.stroke();
  }
  box(ctx, 0, 384, CW, 10, '#8e5f3e');
  box(ctx, 0, 383, CW, 3, '#dfb98b');

  // 房梁
  for (const x of [0, 310, 560, 936]) {
    box(ctx, x, 0, 24, 500, '#9a6b45');
    box(ctx, x + 3, 0, 4, 500, '#b88557');
    box(ctx, x + 20, 0, 4, 500, '#805432');
  }
  box(ctx, 0, 0, CW, 24, '#805536');
  box(ctx, 0, 22, CW, 6, '#a8754c');

  // 左侧陶罐陈列架
  for (const [sx, sy, sw] of [[38, 174, 250], [38, 294, 250]]) {
    box(ctx, sx + 3, sy + 9, sw, 8, '#65402526');
    for (const bx of [sx + 24, sx + sw - 30]) {
      ctx.fillStyle = '#795132';
      ctx.beginPath(); ctx.moveTo(bx, sy + 8); ctx.lineTo(bx + 12, sy + 8); ctx.lineTo(bx, sy + 34); ctx.closePath(); ctx.fill();
    }
    ctx.save();
    ctx.globalAlpha = 0.72;
    drawPot(ctx, sx + 38, sy - 23, 23, sx + sy, 0);
    drawPot(ctx, sx + 99, sy - 17, 17, sx + sy + 1, 0);
    // 釉料瓶
    box(ctx, sx + 137, sy - 39, 25, 39, '#a76d48', 6);
    box(ctx, sx + 143, sy - 50, 13, 15, '#a76d48', 2);
    box(ctx, sx + 141, sy - 53, 17, 8, '#75502f', 2);
    box(ctx, sx + 141, sy - 28, 17, 14, '#ecd7b1', 1);
    // 叠碗
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = k % 2 ? '#c89b6c' : '#e1c29a';
      ctx.beginPath();
      ctx.ellipse(sx + 207, sy - 9 - k * 10, 25, 10, 0, 0, Math.PI);
      ctx.fill();
      ellipse(ctx, sx + 207, sy - 9 - k * 10, 25, 4, '#ecd4ae');
    }
    ctx.restore();
    box(ctx, sx, sy, sw, 10, '#805432', 2);
    box(ctx, sx, sy, sw, 3, '#d5aa76');
  }

  // 工具挂板
  box(ctx, 605, 177, 113, 155, '#9d704b', 5);
  box(ctx, 609, 181, 105, 147, '#c9a47b', 3);
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 5; col++) ellipse(ctx, 617 + col * 21, 190 + row * 21, 1.8, 1.8, '#8b604088');
  }
  ctx.save();
  ctx.lineCap = 'round';
  // 锤子
  ctx.strokeStyle = '#78502f'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(630, 211); ctx.lineTo(630, 272); ctx.stroke();
  box(ctx, 616, 202, 31, 15, '#6f6256', 2);
  // 锯子
  ctx.fillStyle = '#aaa08d';
  ctx.beginPath(); ctx.moveTo(657, 207); ctx.lineTo(699, 215); ctx.lineTo(691, 244);
  for (let k = 0; k < 6; k++) {
    ctx.lineTo(686 - k * 5, 237 - k * 1.5);
    ctx.lineTo(683 - k * 5, 243 - k * 1.5);
  }
  ctx.closePath(); ctx.fill();
  box(ctx, 690, 207, 17, 39, '#78502f', 4);
  // 画刷
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = '#805632'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(630 + k * 25, 317); ctx.lineTo(634 + k * 25, 285); ctx.stroke();
    box(ctx, 629 + k * 25, 273, 10, 15, '#76695a', 2);
  }
  ctx.restore();

  // 吊灯
  for (const lx of [335, 574]) {
    ctx.strokeStyle = '#65452e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, 25); ctx.lineTo(lx, 76); ctx.stroke();
    const glow = ctx.createRadialGradient(lx, 98, 4, lx, 98, 85);
    glow.addColorStop(0, '#fff4c780'); glow.addColorStop(1, '#fff4c700');
    ellipse(ctx, lx, 98, 85, 85, glow);
    ellipse(ctx, lx, 96, 10, 7, '#fff1bd');
    ctx.fillStyle = '#6d5039';
    ctx.beginPath();
    ctx.moveTo(lx - 8, 74); ctx.lineTo(lx + 8, 74);
    ctx.lineTo(lx + 25, 94); ctx.lineTo(lx - 25, 94); ctx.closePath(); ctx.fill();
    box(ctx, lx - 26, 92, 52, 4, '#b88b50', 2);
  }

  // 工作台：台面、厚边与抽屉
  box(ctx, 0, SP_GROUND - 2, CW, 42, '#8b5835');
  const top = ctx.createLinearGradient(0, SP_GROUND - 3, 0, SP_GROUND + 12);
  top.addColorStop(0, '#e2b77e'); top.addColorStop(1, '#bd8750');
  box(ctx, 0, SP_GROUND - 3, CW, 13, top);
  box(ctx, 0, SP_GROUND + 10, CW, 7, '#79502f');
  box(ctx, 0, SP_GROUND + 17, CW, 23, '#a46e43');
  for (let x = 0; x < CW; x += 160) {
    ctx.strokeStyle = '#75492c'; ctx.lineWidth = 2;
    ctx.strokeRect(x + 12, SP_GROUND + 20, 136, 17);
    box(ctx, x + 66, SP_GROUND + 25, 28, 4, '#d8b47d', 2);
  }
  ctx.strokeStyle = '#f0cc9955'; ctx.lineWidth = 1;
  for (let i = 0; i < 12; i++) {
    const x = seeded(i + 91) * CW;
    ctx.beginPath(); ctx.moveTo(x, SP_GROUND + 3 + (i % 3) * 2);
    ctx.lineTo(x + 70 + seeded(i) * 80, SP_GROUND + 3 + (i % 3) * 2); ctx.stroke();
  }
}

function drawCracks(ctx: Ctx, w: number, h: number, ratio: number, glass: boolean) {
  if (ratio >= 0.999) return;
  ctx.strokeStyle = glass ? '#ffffffed' : '#403126cc';
  ctx.lineWidth = glass ? 2.4 : 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const len = w > h ? 1 : 0.65;
  ctx.beginPath();
  ctx.moveTo(-w * 0.15, -h);
  ctx.lineTo(-w * 0.02, -h * 0.4);
  ctx.lineTo(-w * 0.23, -h * 0.05);
  ctx.lineTo(w * 0.05, h * 0.3);
  ctx.stroke();
  if (ratio < 0.75) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.23, -h * 0.05);
    ctx.lineTo(-w * 0.55 * len - 3, h * 0.18);
    ctx.lineTo(-w * 0.85, -h * 0.1);
    ctx.moveTo(w * 0.05, h * 0.3);
    ctx.lineTo(w * 0.28, h);
    ctx.stroke();
  }
  if (ratio < 0.45) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.02, -h * 0.4);
    ctx.lineTo(w * 0.4, -h * 0.55);
    ctx.lineTo(w * 0.7, -h * 0.1);
    ctx.lineTo(w, h * 0.15);
    ctx.moveTo(w * 0.05, h * 0.3);
    ctx.lineTo(-w * 0.45, h * 0.75);
    ctx.stroke();
  }
}

function bodyPalette(b: SpBody): string[] {
  if (b.isTarget) {
    const p = GLAZES[Math.abs(b.id) % GLAZES.length];
    return [p.light, p.mid, p.dark, p.deco];
  }
  if (b.material === 'glass') return ['#e6fbff', '#a5dce5', '#69b7c8', '#ffffff'];
  if (b.material === 'stone') return ['#aaa69b', '#77766f', '#555751', '#c6c0b1'];
  if (b.material === 'wood') return ['#d9a761', '#b47b40', '#815026', '#ecc184'];
  return ['#d8c1a0', '#bda17e'];
}

function drawBody(ctx: Ctx, b: SpBody, flash: number, highlighted: boolean) {
  if (b.isTarget) {
    drawPot(ctx, b.x, b.y, b.radius, b.id, b.angle, b.hp / b.maxHp);
  } else if (b.shape === 'circle') {
    drawAmmo(ctx, b.material, b.x, b.y, b.radius, b.angle);
  } else {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    const vertical = b.hh > b.hw;
    if (vertical) ctx.rotate(-Math.PI / 2);
    const w = vertical ? b.hh : b.hw;
    const h = vertical ? b.hw : b.hh;
    ctx.beginPath();
    ctx.roundRect(-w, -h, w * 2, h * 2, Math.min(3, h / 2));
    ctx.save();
    ctx.clip();

    if (b.material === 'wood') {
      const g = ctx.createLinearGradient(0, -h, 0, h);
      g.addColorStop(0, '#dfb276');
      g.addColorStop(0.25, '#c89452');
      g.addColorStop(0.75, '#b47d40');
      g.addColorStop(1, '#8e592c');
      box(ctx, -w, -h, w * 2, h * 2, g);
      ctx.strokeStyle = '#80502488';
      ctx.lineWidth = 1.3;
      for (let i = 0; i < 4; i++) {
        const y = -h + (i + 1) * h * 2 / 5;
        ctx.beginPath();
        ctx.moveTo(-w, y);
        ctx.bezierCurveTo(-w * 0.4, y - 4, w * 0.15, y + 4, w, y - 1);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(w * 0.28, 0, Math.min(13, w * 0.22), Math.max(2, h * 0.3), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#78502d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-w + 19, -h); ctx.lineTo(-w + 19, h);
      ctx.moveTo(w - 19, -h); ctx.lineTo(w - 19, h);
      ctx.stroke();
      for (const x of [-w + 9, w - 9]) {
        for (const y of h > 10 ? [-h * 0.48, h * 0.48] : [0]) {
          ellipse(ctx, x, y + 1, 3, 3, '#684321');
          ellipse(ctx, x - 0.4, y - 0.3, 2.4, 2.4, '#e4d5b5');
        }
      }
    } else if (b.material === 'glass') {
      const g = ctx.createLinearGradient(-w, -h, w, h);
      g.addColorStop(0, '#c9f2f580');
      g.addColorStop(0.5, '#78c6d56b');
      g.addColorStop(1, '#b4e8ed99');
      box(ctx, -w, -h, w * 2, h * 2, g);
      ctx.strokeStyle = '#ffffffb8';
      for (let x = -w - h * 2; x < w + h * 2; x += 44) {
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x - h, h); ctx.lineTo(x + h, -h); ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x - h + 10, h); ctx.lineTo(x + h + 10, -h); ctx.stroke();
      }
      ctx.strokeStyle = '#e8ffffcc';
      ctx.lineWidth = 3;
      ctx.strokeRect(-w + 3, -h + 3, w * 2 - 6, h * 2 - 6);
    } else if (b.material === 'stone') {
      box(ctx, -w, -h, w * 2, h * 2, '#66665f');
      const rows = Math.max(1, Math.round(h * 2 / 23));
      const rh = h * 2 / rows;
      for (let row = 0; row < rows; row++) {
        for (let col = -1; col < Math.ceil(w / 22) + 1; col++) {
          const x = -w + col * 44 + (row % 2 ? 22 : 0);
          const y = -h + row * rh;
          const n = seeded(row * 17 + col * 5 + b.id);
          const g = ctx.createLinearGradient(0, y, 0, y + rh);
          g.addColorStop(0, n > 0.5 ? '#b5b0a3' : '#aaa79d');
          g.addColorStop(1, n > 0.5 ? '#8d8c82' : '#83847c');
          box(ctx, x + 1, y + 1, 42, rh - 2, g, 3);
          for (let k = 0; k < 3; k++) {
            ellipse(ctx, x + 7 + seeded(k + col * 3 + row) * 29, y + 5 + seeded(k + row * 5) * Math.max(1, rh - 10), 1.8, 1.1, '#57595166');
          }
          ctx.fillStyle = '#d0cbbc88';
          ctx.fillRect(x + 4, y + 2, 34, 1.5);
        }
      }
    } else {
      box(ctx, -w, -h, w * 2, h * 2, '#bda17e');
    }
    drawCracks(ctx, w, h, b.hp / b.maxHp, b.material === 'glass');
    ctx.restore();
    ctx.lineWidth = 2;
    ctx.strokeStyle = b.material === 'glass' ? '#397f8e' : b.material === 'stone' ? '#55564f' : '#704820';
    ctx.stroke();

    if (b.hp < b.maxHp) {
      ctx.save();
      if (vertical) ctx.rotate(Math.PI / 2);
      const bw = Math.max(24, b.hw * 2);
      box(ctx, -bw / 2, -b.hh - 8, bw, 4, '#3d2b20b0', 2);
      box(ctx, -bw / 2, -b.hh - 8, bw * Math.max(0, b.hp / b.maxHp), 4, '#ffe7ad', 2);
      ctx.restore();
    }
    ctx.restore();
  }

  if (flash > 0 || highlighted) {
    ctx.save();
    const rx = b.shape === 'circle' ? b.radius : b.hw;
    const ry = b.shape === 'circle' ? b.radius : b.hh;
    if (flash > 0) {
      const glow = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, Math.max(rx, ry));
      glow.addColorStop(0, 'rgba(255,244,210,' + (flash * 2) + ')');
      glow.addColorStop(1, 'rgba(255,244,210,0)');
      ellipse(ctx, b.x, b.y, Math.max(rx, ry), Math.max(rx, ry), glow);
    }
    if (highlighted) {
      ctx.translate(b.x, b.y);
      ctx.rotate(b.angle);
      ctx.strokeStyle = '#fff4cc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (b.shape === 'circle') ctx.arc(0, 0, b.radius + 5, 0, Math.PI * 2);
      else ctx.roundRect(-b.hw - 3, -b.hh - 3, b.hw * 2 + 6, b.hh * 2 + 6, 4);
      ctx.stroke();
    }
    ctx.restore();
  }
}

const BACK_TIP = { x: SP_SLING.x - 32, y: SP_SLING.y - 52 };
const FRONT_TIP = { x: SP_SLING.x + 32, y: SP_SLING.y - 52 };

function woodBranch(ctx: Ctx, side: -1 | 1) {
  const x = SP_SLING.x, y = SP_SLING.y;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(x, y + 27);
    ctx.bezierCurveTo(x + side * 3, y + 2, x + side * 30, y - 18, x + side * 32, y - 53);
  };
  ctx.lineCap = 'round';
  path(); ctx.strokeStyle = '#4e301e'; ctx.lineWidth = 19; ctx.stroke();
  path(); ctx.strokeStyle = side < 0 ? '#925b30' : '#b77b40'; ctx.lineWidth = 14; ctx.stroke();
  path(); ctx.strokeStyle = side < 0 ? '#b9834b' : '#e0ae6c'; ctx.lineWidth = 3.5;
  ctx.save(); ctx.translate(-3, 0); ctx.stroke(); ctx.restore();
  // 叉头黄铜箍与缠绳
  const tx = x + side * 32, ty = y - 50;
  box(ctx, tx - 9, ty - 3, 18, 15, '#6f4b29', 3);
  box(ctx, tx - 8, ty - 2, 16, 5, '#e2bd78', 1);
  ctx.strokeStyle = '#e6c89a'; ctx.lineWidth = 2;
  for (let k = 0; k < 2; k++) {
    ctx.beginPath(); ctx.moveTo(tx - 8, ty + 6 + k * 4); ctx.lineTo(tx + 8, ty + 4 + k * 4); ctx.stroke();
  }
}

function drawBand(ctx: Ctx, tip: { x: number; y: number }, px: number, py: number, power: number, side: number) {
  ctx.save();
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y + 3);
    ctx.quadraticCurveTo((tip.x + px) / 2, (tip.y + py) / 2 + (1 - power) * 3, px, py + side * 6);
  };
  path(); ctx.strokeStyle = '#422e25'; ctx.lineWidth = 8 - power * 3; ctx.stroke();
  path(); ctx.strokeStyle = '#a84f35'; ctx.lineWidth = 5 - power * 2; ctx.stroke();
  path(); ctx.strokeStyle = '#e59b65'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.restore();
}

function drawSling(ctx: Ctx, m: SwMatch, pulling: boolean, pull: { x: number; y: number }, recoil: number, recoilDir: { x: number; y: number }, time: number) {
  const x = SP_SLING.x, y = SP_SLING.y;
  const shot = m.phase === 'aim' ? currentShot(m) : null;
  const dist = Math.hypot(pull.x, pull.y);
  const power = pulling ? Math.min(1, dist / SP_MAX_PULL) : 0;
  let px = x, py = y;
  if (pulling && dist > 0) {
    const d = Math.min(dist, SP_MAX_PULL);
    px += pull.x / dist * d;
    py += pull.y / dist * d;
  } else if (recoil > 0) {
    const wave = Math.sin((0.32 - recoil) * 48) * recoil / 0.32;
    px += recoilDir.x * wave * 12;
    py += recoilDir.y * wave * 12;
  }

  // 底座支架
  ellipse(ctx, x, SP_GROUND, 57, 6, '#4b2d1c55');
  for (const side of [-1, 1]) {
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + side * 40, SP_GROUND - 9);
    ctx.lineTo(x + side * 5, y + 30);
    ctx.strokeStyle = '#50321f'; ctx.lineWidth = 12; ctx.stroke();
    ctx.strokeStyle = '#a9703e'; ctx.lineWidth = 7; ctx.stroke();
  }
  const base = ctx.createLinearGradient(x - 48, 0, x + 48, 0);
  base.addColorStop(0, '#704526'); base.addColorStop(0.4, '#c18a4d'); base.addColorStop(1, '#79502d');
  box(ctx, x - 48, SP_GROUND - 12, 96, 12, base, 3);
  box(ctx, x - 43, SP_GROUND - 13, 86, 3, '#e2b77e', 1);
  for (const bx of [x - 36, x + 36]) ellipse(ctx, bx, SP_GROUND - 5, 2.5, 2.5, '#e8c98f');

  woodBranch(ctx, -1);
  if (shot) drawBand(ctx, BACK_TIP, px, py, power, -1);

  const trunk = ctx.createLinearGradient(x - 12, 0, x + 12, 0);
  trunk.addColorStop(0, '#693f23'); trunk.addColorStop(0.35, '#c68c4d');
  trunk.addColorStop(0.65, '#ad713b'); trunk.addColorStop(1, '#744623');
  box(ctx, x - 12, y + 18, 24, SP_GROUND - y - 27, trunk, 7);
  ctx.strokeStyle = '#50321f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - 12, y + 18, 24, SP_GROUND - y - 27, 7); ctx.stroke();
  box(ctx, x - 14, y + 43, 28, 10, '#80603a', 2);
  box(ctx, x - 14, y + 44, 28, 3, '#dfb976', 1);
  ellipse(ctx, x, y + 28, 5, 5, '#e0bb79');
  ctx.strokeStyle = '#6d4a2b'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x - 3, y + 28); ctx.lineTo(x + 3, y + 28); ctx.stroke();

  if (shot) {
    if (!pulling) {
      ctx.save();
      ctx.strokeStyle = '#fff1cb';
      ctx.globalAlpha = 0.45 + Math.sin(time * 3) * 0.15;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 6]);
      ctx.beginPath(); ctx.arc(x, y, 29, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ellipse(ctx, px - 2, py + 2, 18, 17, '#5c3826', -0.3);
    drawAmmo(ctx, shot, px, py, shotRadius(shot));
  } else {
    // 空皮兜连回两叉之间
    drawBand(ctx, BACK_TIP, px, py, 0, -1);
    ellipse(ctx, px, py + 1, 10, 8, '#5c3826');
  }
  woodBranch(ctx, 1);
  drawBand(ctx, FRONT_TIP, px, py, power, 1);
  if (shot) {
    ctx.strokeStyle = '#65402a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(px, py, shotRadius(shot) + 1, Math.PI * 0.55, Math.PI * 1.3); ctx.stroke();
    ctx.strokeStyle = '#c59560';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, py, shotRadius(shot) + 1, Math.PI * 0.65, Math.PI * 1.2); ctx.stroke();
  }
}

type Particle = {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string;
  rot: number; spin: number; dust: boolean;
};
type Label = { x: number; y: number; text: string; life: number; max: number };

function findTouch(m: SwMatch, x: number, y: number, r: number): SpBody | null {
  for (const b of m.world.bodies) {
    if (b.static || b.destroyed || b.isProjectile) continue;
    if (b.shape === 'circle') {
      if (Math.hypot(x - b.x, y - b.y) <= b.radius + r) return b;
    } else {
      const qx = Math.max(b.x - b.hw, Math.min(x, b.x + b.hw));
      const qy = Math.max(b.y - b.hh, Math.min(y, b.y + b.hh));
      if (Math.hypot(x - qx, y - qy) <= r) return b;
    }
  }
  return null;
}

function traceAim(m: SwMatch, px: number, py: number) {
  const v = launchVelocity(px, py);
  const shot = currentShot(m);
  const points: { x: number; y: number }[] = [{ x: SP_SLING.x, y: SP_SLING.y }];
  let hit: SpBody | null = null;
  if (!shot || v.power <= 0) return { points, hit, v };
  let x = SP_SLING.x, y = SP_SLING.y, vx = v.vx, vy = v.vy;
  const r = shotRadius(shot);
  for (let i = 1; i <= 300; i++) {
    x += vx * SP_DT;
    y += vy * SP_DT + 0.5 * SP_G * SP_DT * SP_DT;
    vy += SP_G * SP_DT;
    vx *= 1 - 0.04 * SP_DT;
    hit = findTouch(m, x, y, r);
    const end = !!hit || y >= SP_GROUND - r || x < -20 || x > CW + 20;
    if (i % 3 === 0 || end) points.push({ x, y: Math.min(y, SP_GROUND - r + 2) });
    if (end) break;
  }
  return { points, hit, v };
}

const CSS = `
.sw-stage { position:relative; width:100%; max-width:960px; margin:0 auto; border-radius:12px; overflow:hidden; background:#6f4930; box-shadow:0 5px 18px #3d281b30; container-type:inline-size; }
.sw-stage > canvas { width:100%; height:auto; display:block; touch-action:none; user-select:none; -webkit-user-select:none; cursor:grab; border-radius:12px; }
.sw-stage > canvas:active { cursor:grabbing; }
.sw-stage > canvas:focus-visible { outline:3px solid #f4d59e; outline-offset:-3px; }
.sw-immersive { width:100%; max-width:100%; max-height:100%; }
.sw-card { background:rgba(65,39,25,.86); color:#fff7e7; border:1px solid rgba(255,231,190,.4); border-radius:10px; box-shadow:0 3px 10px #38200f38; -webkit-backdrop-filter:blur(6px); backdrop-filter:blur(6px); }
.sw-hud { position:absolute; inset:10px 10px auto; display:grid; grid-template-columns:minmax(0,1.5fr) minmax(0,1fr); gap:8px; pointer-events:none; font-size:15px; line-height:1.35; }
.sw-hud > div { padding:9px 13px; min-width:0; }
.sw-level-title { display:block; font-size:19px; font-weight:750; margin-bottom:4px; overflow-wrap:anywhere; }
.sw-ammo-line { display:flex; flex-wrap:wrap; align-items:center; gap:3px 8px; }
.sw-dot { display:inline-block; width:11px; height:11px; border-radius:50%; border:1px solid #fff4db99; flex:none; }
.sw-stats { display:flex; flex-direction:column; justify-content:center; gap:5px; text-align:right; font-variant-numeric:tabular-nums; }
.sw-stats strong { color:#ffe5a8; font-weight:750; }
.sw-detail { margin-top:4px; color:#f6e6cc; }
.sw-power { position:absolute; left:10px; top:112px; pointer-events:none; padding:8px 12px; font-size:15px; line-height:1.35; width:230px; }
.sw-power-track { height:7px; margin:6px 0 4px; background:#ffffff30; border-radius:8px; overflow:hidden; }
.sw-power-fill { height:100%; background:linear-gradient(90deg,#f4d18a,#f3a64b); border-radius:8px; }
.sw-select { position:absolute; inset:0; padding:14px 18px; display:flex; flex-direction:column; justify-content:center; gap:12px; color:#fff7e7; background:#43291c80; }
.sw-select-head { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:10px 14px; }
.sw-select-head h2 { margin:0; font-size:30px; line-height:1.2; color:#fff7e7; letter-spacing:2px; }
.sw-select-head p { margin:5px 0 0; font-size:15px; color:#f7e6cb; }
.sw-total { white-space:nowrap; color:#ffe3a0; font-weight:700; }
.sw-grid { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
.sw-choice { appearance:none; min-width:0; min-height:82px; padding:10px; border:1px solid #f8e5c5; border-radius:11px; background:rgba(255,244,222,.96); color:#412b1d; text-align:left; cursor:pointer; display:flex; flex-direction:column; gap:8px; box-shadow:0 4px 0 #58371f88; transition:transform .12s,background .12s; }
.sw-choice:not(:disabled):hover { background:#fffdf4; transform:translateY(-2px); }
.sw-choice:focus-visible,.sw-action:focus-visible { outline:3px solid #f5c66d; outline-offset:2px; }
.sw-choice:disabled { background:rgba(91,65,46,.94); color:#f0dfc8; border-color:#b2947299; cursor:default; box-shadow:none; }
.sw-choice-top { display:flex; align-items:center; gap:6px; }
.sw-number { display:inline-flex; align-items:center; justify-content:center; flex:none; width:24px; height:24px; border-radius:50%; background:#a95f36; color:#fff8e9; font-weight:750; }
.sw-choice:disabled .sw-number { background:#634830; }
.sw-choice-name { font-size:15px; font-weight:750; overflow-wrap:anywhere; }
.sw-choice-status { font-size:14px; color:#85501f; }
.sw-choice:disabled .sw-choice-status { color:#f0dfc8; }
.sw-legend { display:flex; justify-content:center; flex-wrap:wrap; gap:8px 22px; padding:10px 14px; font-size:14px; }
.sw-dialog-wrap { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:#2d1c126e; z-index:3; padding:10px; }
.sw-dialog { width:min(100%,360px); padding:22px; text-align:center; background:rgba(255,245,224,.97); color:#432d1e; border:2px solid #c99d69; border-radius:14px; box-shadow:0 10px 30px #28170d66; }
.sw-dialog h2 { margin:0 0 10px; font-size:27px; color:inherit; }
.sw-dialog p { margin:8px 0; font-size:16px; line-height:1.5; }
.sw-dialog-stars { color:#b87221; font-size:30px!important; letter-spacing:5px; }
.sw-dialog-actions { display:flex; justify-content:center; flex-wrap:wrap; gap:8px; margin-top:16px; }
.sw-action { min-height:42px; padding:8px 14px; border:1px solid #a77b52; border-radius:8px; background:#fff8e9; color:#432d1e; font-size:15px; cursor:pointer; }
.sw-action.sw-primary { background:#96532e; border-color:#96532e; color:#fffaf0; }
@container (max-width:600px) {
 .sw-hud { inset:6px 6px auto; grid-template-columns:minmax(0,1.65fr) minmax(0,1fr); gap:5px; font-size:12px; line-height:1.3; }
 .sw-hud > div { padding:5px 7px; border-radius:8px; }
 .sw-level-title { font-size:14px; margin-bottom:2px; }
 .sw-ammo-line { gap:2px 4px; }
 .sw-dot { width:8px; height:8px; }
 .sw-stats { gap:2px; justify-content:center; }
 .sw-detail { margin-top:2px; font-size:12px; }
 .sw-power { top:auto; bottom:auto; left:6px; top:73px; width:174px; padding:4px 7px; font-size:12px; line-height:1.25; border-radius:7px; }
 .sw-power-track { height:4px; margin:3px 0; }
 .sw-select { padding:7px; gap:6px; }
 .sw-select-head { padding:4px 8px; gap:6px; border-radius:8px; }
 .sw-select-head h2 { font-size:17px; letter-spacing:0; }
 .sw-select-head p,.sw-legend { display:none; }
 .sw-total { font-size:12px; }
 .sw-grid { grid-template-columns:repeat(2,minmax(0,1fr)); gap:5px; }
 .sw-choice { min-height:36px; padding:4px 7px; gap:0; border-radius:7px; box-shadow:0 2px 0 #58371f66; }
 .sw-choice-top { gap:6px; }
 .sw-choice-name { font-size:13px; line-height:1.2; }
 .sw-number { width:22px; height:22px; font-size:12px; }
 .sw-choice-status { display:none; }
 .sw-dialog { padding:12px; }
 .sw-dialog h2 { font-size:21px; margin-bottom:4px; }
 .sw-dialog p { font-size:14px; margin:4px 0; }
 .sw-dialog-stars { font-size:23px!important; }
 .sw-dialog-actions { margin-top:10px; gap:6px; }
 .sw-action { min-height:38px; padding:6px 10px; font-size:14px; }
}

.sw-scene { position:relative; width:100%; }
.sw-scene > canvas { width:100%; height:auto; display:block; touch-action:none; user-select:none; -webkit-user-select:none; cursor:grab; border-radius:12px; }
.sw-scene > canvas:active { cursor:grabbing; }
.sw-scene > canvas:focus-visible { outline:3px solid #f4d59e; outline-offset:-3px; }
.sw-info { position:absolute; inset:10px 10px auto; z-index:2; pointer-events:none; display:flex; flex-direction:column; align-items:flex-start; gap:6px; }
.sw-info .sw-hud { position:static; width:100%; }
.sw-info .sw-power { position:static; max-width:80%; padding:5px 10px; }
body.is-immersive-play .imm-board .sw-immersive .sw-scene > canvas {
 width:100% !important; height:auto !important; aspect-ratio:16 / 9; max-width:100% !important;
}
.sw-stage:not(.sw-immersive).sw-selecting .sw-scene > canvas {
 position:absolute; inset:0; width:100%; height:100%; object-fit:cover;
}
.sw-stage:not(.sw-immersive).sw-selecting .sw-select { position:relative; inset:auto; aspect-ratio:16 / 9; }
@media (max-width:600px) {
 .sw-stage:not(.sw-selecting) { display:flex; flex-direction:column; background:linear-gradient(135deg,#a47750,#805736); }
 .sw-stage:not(.sw-selecting) > .sw-scene { order:0; }
 .sw-stage:not(.sw-selecting) > .sw-info { position:relative; inset:auto; order:1; padding:8px; gap:6px; align-items:stretch; z-index:1; }
 .sw-stage .sw-hud { grid-template-columns:minmax(0,1.65fr) minmax(0,1fr); gap:6px; font-size:13px; line-height:1.4; }
 .sw-stage .sw-hud > div { padding:7px 9px; background:rgba(65,39,25,.78); }
 .sw-stage .sw-level-title { font-size:16px; margin-bottom:3px; }
 .sw-stage .sw-detail { font-size:13px; }
 .sw-stage .sw-power { width:100%!important; max-width:100%; min-height:32px; padding:6px 9px; font-size:13px; display:flex; align-items:center; gap:8px; }
 .sw-stage .sw-power strong { white-space:nowrap; }
 .sw-stage .sw-power-track { flex:1; margin:0; height:6px; }
 .sw-selecting .sw-scene > canvas { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:center; }
 body.is-immersive-play .imm-board .sw-immersive.sw-selecting .sw-scene > canvas { position:absolute; inset:0; width:100% !important; height:100% !important; object-fit:cover; }
 .sw-stage .sw-select { position:relative; inset:auto; aspect-ratio:auto; padding:10px; gap:9px; background:#43291c66; }
 .sw-stage .sw-select-head { padding:10px 12px; }
 .sw-stage .sw-select-head h2 { font-size:22px; }
 .sw-stage .sw-select-head p { display:block; font-size:13px; margin-top:3px; }
 .sw-stage .sw-grid { gap:8px; }
 .sw-stage .sw-choice { min-height:61px; padding:8px 10px; gap:4px; border-radius:9px; }
 .sw-stage .sw-choice-name { font-size:15px; }
 .sw-stage .sw-choice-status { display:block; font-size:13px; padding-left:29px; }
 .sw-stage .sw-legend { display:flex; flex-direction:column; gap:4px; padding:8px 10px; font-size:13px; }
}

`;

export default function SlingWorkshop() {
  const theme = useGrokTheme();
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const { active: immersive } = useImmersivePlay();
  const fit = useStageFit(stageRef, CW, CH, immersive, true);
  const match = useRef<SwMatch | null>(null);
  const paused = useRef(false);
  const last = useRef(0);
  const screen = useRef<'select' | 'play'>('select');
  const pulling = useRef(false);
  const pull = useRef({ x: 0, y: 0 });
  const pointer = useRef<number | null>(null);
  const dragStart = useRef({ x: 0, y: 0 });
  const dragMode = useRef(false);
  const saved = useRef(false);
  const saveRef = useRef<LevelSave>(loadLevelSave(SW_SAVE_KEY, SW_LEVEL_COUNT));
  const [hud, setHud] = useState(() => ({
    screen: 'select' as 'select' | 'play',
    phase: '',
    message: '',
    shot: null as ShotKind | null,
    left: 0,
    targets: 0,
    stars: 0,
    score: 0,
    level: 1,
    levelName: '',
    paused: false,
    aiming: false,
    power: 0,
    showResult: false,
    save: saveRef.current,
  }));

  const fx = useRef({
    match: null as SwMatch | null,
    particles: [] as Particle[],
    labels: [] as Label[],
    previous: new Map<number, { body: SpBody; hp: number; x: number; y: number; vx: number; vy: number }>(),
    flashes: new Map<number, number>(),
    trail: [] as { x: number; y: number; life: number }[],
    time: 0,
    recoil: 0,
    recoilDir: { x: -1, y: 0 },
    endTime: 0,
    shots: 0,
    trailClock: 0,
    bounceCooldown: 0,
  });

  const resetFx = () => {
    const f = fx.current;
    f.match = match.current;
    f.particles = [];
    f.labels = [];
    f.previous.clear();
    f.flashes.clear();
    f.trail = [];
    f.recoil = 0;
    f.endTime = 0;
    f.shots = 0;
    f.trailClock = 0;
    f.bounceCooldown = 0;
    for (const b of match.current?.world.bodies ?? []) {
      f.previous.set(b.id, { body: b, hp: b.hp, x: b.x, y: b.y, vx: b.vx, vy: b.vy });
    }
  };

  const sync = () => {
    const m = match.current;
    const flying = m?.phase === 'fly';
    const shown = m ? (flying ? m.ammo[m.ammoIndex - 1] ?? null : m.phase === 'aim' ? currentShot(m) : null) : null;
    const next = {
      screen: screen.current,
      phase: m?.phase ?? '',
      message: m?.message ?? '',
      shot: shown,
      left: m ? ammoLeft(m) : 0,
      targets: m ? livingTargets(m.world).length : 0,
      stars: m?.stars ?? 0,
      score: m?.score ?? 0,
      level: m?.level.id ?? 1,
      levelName: m?.level.name ?? '',
      paused: paused.current,
      aiming: pulling.current,
      power: pulling.current ? launchVelocity(pull.current.x, pull.current.y).power : 0,
      showResult: !!m && (m.phase === 'won' || m.phase === 'lost') && fx.current.endTime >= 0.65,
      save: saveRef.current,
    };
    setHud((prev) => {
      const keys = Object.keys(next) as (keyof typeof next)[];
      return keys.every((k) => prev[k] === next[k]) ? prev : next;
    });
  };

  const cancelPull = () => {
    pulling.current = false;
    pull.current = { x: 0, y: 0 };
    const c = canvas.current;
    const id = pointer.current;
    pointer.current = null;
    if (c && id !== null) {
      try { if (c.hasPointerCapture(id)) c.releasePointerCapture(id); } catch { /* 已释放 */ }
    }
  };

  const burst = (x: number, y: number, colors: string[], count: number, strength = 1, dust = false) => {
    const f = fx.current;
    for (let i = 0; i < count; i++) {
      const a = -Math.PI * (0.05 + Math.random() * 0.9);
      const speed = (55 + Math.random() * 190) * strength;
      const max = 0.35 + Math.random() * 0.45;
      f.particles.push({
        x, y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed,
        life: max, max,
        size: dust ? 3 + Math.random() * 5 : 3 + Math.random() * 6,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 15,
        dust,
      });
    }
    if (f.particles.length > 220) f.particles.splice(0, f.particles.length - 220);
  };

  const label = (x: number, y: number, text: string) => {
    const f = fx.current;
    const same = f.labels.find((l) => l.text === text && Math.abs(l.x - x) < 120);
    if (same) { same.life = same.max; return; }
    if (text === '命中' || text === '弹起') {
      f.labels = f.labels.filter((l) => l.text !== '命中' && l.text !== '弹起');
    } else {
      f.labels = f.labels.filter((l) => !(l.text === '命中' && Math.abs(l.x - x) < 160));
    }
    let ly = Math.max(205, Math.min(SP_GROUND - 30, y - 36));
    for (let i = 0; i < 4; i++) {
      if (!f.labels.some((l) => Math.abs(l.x - x) < 150 && Math.abs(l.y - ly) < 38)) break;
      ly -= 40;
    }
    f.labels.push({
      x: Math.max(85, Math.min(CW - 85, x)),
      y: Math.max(100, ly),
      text, life: 1.05, max: 1.05,
    });
    if (f.labels.length > 3) f.labels.shift();
  };

  const launch = (px: number, py: number) => {
    const m = match.current;
    if (!m || paused.current || screen.current !== 'play') return false;
    const ok = fireSw(m, px, py);
    if (ok) {
      const f = fx.current;
      const d = Math.hypot(px, py) || 1;
      f.recoil = 0.32;
      f.recoilDir = { x: px / d, y: py / d };
      f.trail = [];
      f.shots = m.shotsUsed;
      burst(SP_SLING.x + 12, SP_SLING.y, ['#f4dfb8', '#d9bd94'], 5, 0.35, true);
    }
    return ok;
  };

  const openLevel = (id: number) => {
    if (id > saveRef.current.unlocked) return;
    cancelPull();
    match.current = createSwMatch(id);
    screen.current = 'play';
    paused.current = false;
    saved.current = false;
    last.current = 0;
    resetFx();
    sync();
    canvas.current?.focus({ preventScroll: true });
  };
  const retry = () => { if (match.current) openLevel(match.current.level.id); };
  const backToSelect = () => {
    cancelPull();
    screen.current = 'select';
    match.current = null;
    paused.current = false;
    resetFx();
    sync();
  };
  const nextLevel = () => {
    const m = match.current;
    if (!m) return;
    const n = Math.min(SW_LEVEL_COUNT, m.level.id + 1);
    if (n <= saveRef.current.unlocked) openLevel(n);
    else backToSelect();
  };
  const togglePause = () => {
    const m = match.current;
    if (!m || screen.current !== 'play' || m.phase === 'won' || m.phase === 'lost') return;
    paused.current = !paused.current;
    last.current = 0;
    cancelPull();
    sync();
  };

  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const background = document.createElement('canvas');
    background.width = CW;
    background.height = CH;
    const bg = background.getContext('2d');
    if (bg) paintWorkshop(bg);

    const logical = (e: PointerEvent) =>
      clientToLogical(c.getBoundingClientRect(), e.clientX, e.clientY, CW, CH, 'fill');

    const onDown = (e: PointerEvent) => {
      const m = match.current;
      if (e.button !== 0 || !m || screen.current !== 'play' || paused.current || m.phase !== 'aim') return;
      if (pulling.current) return;
      e.preventDefault();
      c.focus({ preventScroll: true });
      pointer.current = e.pointerId;
      try { c.setPointerCapture(e.pointerId); } catch { /* 无法捕获时继续监听 */ }
      const p = logical(e);
      pulling.current = true;
      dragStart.current = { x: e.clientX, y: e.clientY };
      // 从弹药附近开始时，皮兜跟随手指；从其他位置开始时，按拖动距离拉动。
      const near = Math.hypot(p.x - SP_SLING.x, p.y - SP_SLING.y) < 65;
      dragMode.current = near;
      pull.current = near ? { x: p.x - SP_SLING.x, y: p.y - SP_SLING.y } : { x: 0, y: 0 };
      sync();
    };

    const updatePull = (e: PointerEvent) => {
      if (dragMode.current) {
        const p = logical(e);
        pull.current = { x: p.x - SP_SLING.x, y: p.y - SP_SLING.y };
      } else {
        const rect = c.getBoundingClientRect();
        // 手机画面较小时适度放大拖动距离，便于拉满。
        const width = Math.max(1, rect.width);
        const gain = Math.min(CW / width, 1.8);
        pull.current = {
          x: (e.clientX - dragStart.current.x) * Math.max(1, gain),
          y: (e.clientY - dragStart.current.y) * Math.max(1, gain),
        };
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!pulling.current || pointer.current !== e.pointerId) return;
      e.preventDefault();
      updatePull(e);
      sync();
    };
    const onUp = (e: PointerEvent) => {
      if (!pulling.current || pointer.current !== e.pointerId) return;
      e.preventDefault();
      updatePull(e);
      const p = { ...pull.current };
      const moved = Math.hypot(e.clientX - dragStart.current.x, e.clientY - dragStart.current.y);
      cancelPull();
      const m = match.current;
      if (m && m.phase === 'aim' && !paused.current && moved >= 4) launch(p.x, p.y);
      sync();
    };
    const onCancel = (e: PointerEvent) => {
      if (pointer.current !== e.pointerId) return;
      cancelPull();
      sync();
    };
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (screen.current !== 'play') return;
      if (e.code === 'KeyP' && !e.repeat) { e.preventDefault(); togglePause(); return; }
      if (e.code === 'KeyR' && !e.repeat) { e.preventDefault(); retry(); return; }
      if (e.code === 'Escape' && pulling.current) {
        cancelPull(); sync(); e.stopImmediatePropagation(); return;
      }
      const m = match.current;
      if (!m || paused.current || m.phase !== 'aim' || pointer.current !== null) return;
      if (document.activeElement !== c) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
        if (!pulling.current) {
          pulling.current = true;
          pull.current = { x: -90, y: 35 };
        } else {
          const len = Math.hypot(pull.current.x, pull.current.y);
          let angle = Math.atan2(pull.current.y, pull.current.x);
          if (angle < 0) angle += Math.PI * 2;
          let power = len;
          if (e.code === 'ArrowLeft') angle -= Math.PI / 60;
          if (e.code === 'ArrowRight') angle += Math.PI / 60;
          if (e.code === 'ArrowUp') power += 5;
          if (e.code === 'ArrowDown') power -= 5;
          angle = Math.max(Math.PI * 0.55, Math.min(Math.PI * 1.4, angle));
          power = Math.max(15, Math.min(SP_MAX_PULL, power));
          pull.current = { x: Math.cos(angle) * power, y: Math.sin(angle) * power };
        }
        sync();
      } else if ((e.code === 'Space' || e.code === 'Enter') && pulling.current && !e.repeat) {
        e.preventDefault();
        const p = { ...pull.current };
        cancelPull();
        launch(p.x, p.y);
        sync();
      }
    };
    const hide = () => {
      const m = match.current;
      if (document.hidden && screen.current === 'play' && m && m.phase !== 'won' && m.phase !== 'lost') {
        paused.current = true;
        cancelPull();
        last.current = 0;
        sync();
      }
    };
    c.addEventListener('pointerdown', onDown);
    c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onCancel);
    c.addEventListener('lostpointercapture', onCancel);
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', hide);

    const observe = (m: SwMatch, dt: number) => {
      const f = fx.current;
      f.bounceCooldown = Math.max(0, f.bounceCooldown - dt);
      const live = new Set<number>();
      for (const b of m.world.bodies) {
        live.add(b.id);
        const old = f.previous.get(b.id);
        if (old && !b.isProjectile && b.hp < old.hp - 0.01) {
          f.flashes.set(b.id, 0.22);
          burst(b.x, b.y, bodyPalette(b), 7, 0.65);
          if (old.hp >= b.maxHp) label(b.x, b.y - (b.shape === 'circle' ? b.radius : b.hh), b.isTarget ? '陶罐出现裂纹' : '命中');
        }
        if (old && b.isProjectile && dt > 0) {
          const changeX = b.vx - old.vx * Math.pow(1 - 0.04 * SP_DT, dt / SP_DT);
          const changeY = b.vy - old.vy - SP_G * dt;
          if (Math.hypot(changeX, changeY) > 150 && f.bounceCooldown <= 0) {
            f.bounceCooldown = 0.12;
            burst(b.x, b.y, ['#f6e3bd', '#d6b58b', '#fff5dc'], 6, 0.5, true);
            if (b.material === 'rubber') label(b.x, b.y, '弹起');
          }
        }
      }
      for (const [id, old] of f.previous) {
        if (live.has(id)) continue;
        const b = old.body;
        if (b.static || b.isProjectile) continue;
        burst(b.x, b.y, bodyPalette(b), b.isTarget ? 22 : 16, 1.15);
        burst(b.x, b.y, ['#f5e5c8', '#d8bf9c'], 5, 0.45, true);
        const text = b.isTarget ? '陶罐碎裂' : b.material === 'glass' ? '玻璃碎裂' : b.material === 'wood' ? '木梁断裂' : '石块破碎';
        label(b.x, b.y, text);
      }
      f.previous.clear();
      for (const b of m.world.bodies) {
        f.previous.set(b.id, { body: b, hp: b.hp, x: b.x, y: b.y, vx: b.vx, vy: b.vy });
      }

      f.trailClock += dt;
      if (f.trailClock >= 0.035) {
        f.trailClock = 0;
        for (const b of m.world.bodies) {
          if (b.isProjectile && Math.hypot(b.vx, b.vy) > 100) f.trail.push({ x: b.x, y: b.y, life: 0.45 });
        }
      }
    };

    const updateFx = (dt: number) => {
      const f = fx.current;
      f.time += dt;
      f.recoil = Math.max(0, f.recoil - dt);
      for (const p of f.particles) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.dust ? -15 : 650) * dt;
        p.rot += p.spin * dt;
        if (!p.dust && p.y > SP_GROUND) {
          p.y = SP_GROUND;
          p.vy *= -0.3;
          p.vx *= 0.7;
        }
      }
      f.particles = f.particles.filter((p) => p.life > 0);
      for (const l of f.labels) { l.life -= dt; l.y -= 24 * dt; }
      f.labels = f.labels.filter((l) => l.life > 0);
      for (const t of f.trail) t.life -= dt;
      f.trail = f.trail.filter((t) => t.life > 0);
      for (const [id, flash] of f.flashes) {
        if (flash <= dt) f.flashes.delete(id);
        else f.flashes.set(id, flash - dt);
      }
    };

    const drawPlay = (m: SwMatch) => {
      const f = fx.current;
      ctx.drawImage(background, 0, 0);
      const shot = currentShot(m);

      // 备用弹药托盘
      const queue = m.phase === 'aim' ? m.ammo.slice(m.ammoIndex + 1) : m.ammo.slice(m.ammoIndex);
      const trayX = 232;
      box(ctx, trayX - 12, SP_GROUND - 9, 184, 9, '#704522', 3);
      box(ctx, trayX - 14, SP_GROUND - 11, 188, 4, '#e0b17a', 2);
      queue.forEach((kind, i) => {
        const r = shotRadius(kind);
        const x = trayX + 15 + i * 34;
        ellipse(ctx, x, SP_GROUND - 11, r, 3, '#4b2d1c55');
        drawAmmo(ctx, kind, x, SP_GROUND - 12 - r, r);
      });

      const aim = m.phase === 'aim' && pulling.current && !paused.current
        ? traceAim(m, pull.current.x, pull.current.y) : null;

      for (const t of f.trail) {
        ctx.globalAlpha = Math.max(0, t.life / 0.45) * 0.7;
        ellipse(ctx, t.x, t.y, 3 + t.life * 6, 3 + t.life * 6, '#fff4d7');
      }
      ctx.globalAlpha = 1;

      drawSling(ctx, m, !!aim, pull.current, f.recoil, f.recoilDir, f.time);

      if (aim && shot) {
        ctx.save();
        ctx.strokeStyle = '#fff0cb88';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.arc(SP_SLING.x, SP_SLING.y, SP_MAX_PULL, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
        ctx.setLineDash([]);
        if (aim.v.power >= 0.08 && aim.points.length > 1) {
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const path = () => {
            ctx.beginPath();
            aim.points.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
          };
          path();
          ctx.strokeStyle = '#4e3021bb';
          ctx.lineWidth = 7;
          ctx.setLineDash([12, 10]);
          ctx.lineDashOffset = -f.time * 35;
          ctx.stroke();
          path();
          ctx.strokeStyle = '#fff5cf';
          ctx.lineWidth = 3.5;
          ctx.stroke();
          ctx.setLineDash([]);
          const end = aim.points[aim.points.length - 1];
          ctx.strokeStyle = '#4e3021';
          ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(end.x, end.y, 11, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#fff5cf';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(end.x, end.y, 11, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      for (const b of m.world.bodies) {
        if (b.static && b.material === 'ground') continue;
        const bottom = b.y + (b.shape === 'circle' ? b.radius : b.hh);
        if (bottom >= SP_GROUND - 5) {
          ellipse(ctx, b.x, SP_GROUND + 1, b.shape === 'circle' ? b.radius * 0.9 : b.hw + 3, 3.5, '#43291555');
        }
      }
      for (const b of m.world.bodies) {
        if (b.static && b.material === 'ground') continue;
        drawBody(ctx, b, f.flashes.get(b.id) ?? 0, aim?.hit?.id === b.id);
      }

      for (const p of f.particles) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, Math.max(0, p.life / p.max) * 1.5) * (p.dust ? 0.55 : 1);
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (p.dust) ellipse(ctx, 0, 0, p.size * (1.6 - p.life / p.max * 0.6), p.size, p.color);
        else {
          ctx.fillStyle = p.color;
          ctx.strokeStyle = '#593c2b66';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(-p.size, -p.size * 0.5);
          ctx.lineTo(p.size * 0.8, -p.size * 0.7);
          ctx.lineTo(p.size * 0.3, p.size);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        ctx.restore();
      }

      const width = c.getBoundingClientRect().width || CW;
      const fontSize = Math.max(23, Math.min(34, 12 * CW / width));
      ctx.save();
      ctx.font = 'bold ' + fontSize + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      for (const l of f.labels) {
        ctx.globalAlpha = Math.min(1, Math.max(0, l.life / 0.35));
        ctx.strokeStyle = '#4a2e1e';
        ctx.lineWidth = 6;
        const half = ctx.measureText(l.text).width / 2 + 6;
        const lx = Math.max(half, Math.min(CW - half, l.x));
        ctx.strokeText(l.text, lx, l.y);
        ctx.fillStyle = '#fff4cf';
        ctx.fillText(l.text, lx, l.y);
      }
      ctx.restore();
    };

    const frame = (t: number) => {
      const dt = last.current ? Math.min(0.05, (t - last.current) / 1000) : 0;
      last.current = t;
      if (screen.current === 'select') {
        ctx.drawImage(background, 0, 0);
      } else if (match.current) {
        const m = match.current;
        if (fx.current.match !== m) resetFx();
        if (!paused.current) {
          const wasEnded = m.phase === 'won' || m.phase === 'lost';
          tickSw(m, dt);
          observe(m, dt);
          updateFx(dt);
          if (m.phase === 'won' || m.phase === 'lost') {
            fx.current.endTime += dt;
            if (!wasEnded && m.phase === 'won') {
              fx.current.labels = fx.current.labels.filter((l) => l.text !== '命中');
              label(SP_SLING.x + 220, 270, '剩余弹药奖励 +' + ammoLeft(m) * 200);
            }
          }
        }
        if (m.phase === 'won' && !saved.current) {
          saveRef.current = applyLevelClear(saveRef.current, m.level.id - 1, m.stars, m.score, SW_LEVEL_COUNT);
          writeLevelSave(SW_SAVE_KEY, saveRef.current);
          saved.current = true;
        }
        drawPlay(m);
        sync();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener('pointerdown', onDown);
      c.removeEventListener('pointermove', onMove);
      c.removeEventListener('pointerup', onUp);
      c.removeEventListener('pointercancel', onCancel);
      c.removeEventListener('lostpointercapture', onCancel);
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('visibilitychange', hide);
    };
  }, []);

  const playing = hud.screen === 'play';
  const ended = hud.phase === 'won' || hud.phase === 'lost';
  const current = match.current;
  const ammoInfo = hud.shot ? AMMO[hud.shot] : null;
  const phaseText = hud.paused ? '已暂停' : hud.phase === 'aim' ? '瞄准中' : hud.phase === 'fly' ? '飞行中' : hud.phase === 'won' ? '胜利' : hud.phase === 'lost' ? '失败' : '结束';
  const powerPct = Math.round(hud.power * 100);
  const ammoText = '剩余弹药 ' + hud.left + (ammoInfo ? ' · ' + ammoInfo.name : '');

  return (
    <Page title="弹射工坊" width="wide" lang="zh-Hans" summary="向后拉开弹弓，沿抛物线打落陶罐。玻璃、木头和石头耐打程度不同。">
      <style>{CSS}</style>
      <ImmersiveFrame
        layout="banded"
        stageRef={stageRef}
        focusRef={canvas}
        intro={<p style={{ margin: 0, color: theme.text.secondary }}>手机可点「全屏游玩」。在画面上按下并向后拖动，松开即发射；拖回起点可取消。</p>}
        hudStats={playing ? (<><span>{hud.levelName}</span><span>{phaseText}</span></>) : <span>选择关卡</span>}
        hudActions={playing ? (<><Button label={hud.paused ? '继续' : '暂停'} onClick={togglePause} disabled={ended} /><Button label="重试" onClick={retry} />{hud.phase === 'won' ? <Button label="下一关" variant="primary" onClick={nextLevel} /> : null}<Button label="选关" onClick={backToSelect} /></>) : null}
        side={
          <>
            {playing ? <div className="imm-default-only arcade-lvls" style={{ marginBottom: 12 }}>
              {SW_LEVELS.map((lv) => {
                const locked = lv.id > hud.save.unlocked;
                const stars = hud.save.stars[lv.id - 1] ?? 0;
                return (
                  <Button key={lv.id} label={lv.id + ' ' + lv.name + (stars ? ' ' + '★'.repeat(stars) : locked ? ' 锁定' : '')} disabled={locked} onClick={() => openLevel(lv.id)} />
                );
              })}
            </div> : null}
            {playing ? (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Button label={hud.paused ? '继续' : '暂停'} onClick={togglePause} disabled={ended} />
                <Button label="重新开始" onClick={retry} />
                {hud.phase === 'won' ? <Button label="下一关" variant="primary" onClick={nextLevel} /> : null}
                <Button label="返回选关" onClick={backToSelect} />
              </div>
            ) : <p style={{ color: theme.text.secondary, fontSize: 14 }}>拖动弹弓拉开，松开发射。剩余弹药越多星级越高。P 暂停，R 重试。</p>}
          </>
        }
        help={<p style={{ margin: 0, color: theme.text.secondary, textAlign: 'center' }}>按住画面向后拉，虚线是抛物线预览，松开发射，拖回起点不发射。木塞轻重适中，铁珠更沉适合打石头，橡皮弹更会弹跳。打掉支撑，上面的罐子会掉下来。聚焦游戏画面后可用方向键瞄准、空格键发射。P 暂停 · R 重试 · Esc 退出全屏。切到后台会自动暂停。</p>}
      >
        <div className={'sw-stage' + (immersive ? ' sw-immersive' : '') + (playing ? '' : ' sw-selecting')} style={immersive ? { width: fit.width, maxWidth: '100%' } : undefined}>
          {playing ? (
            <div className="sw-info">
              <div className="sw-hud" aria-label="关卡信息">
                <div className="sw-card">
                  <strong className="sw-level-title">第 {hud.level} 关 · {hud.levelName}</strong>
                  <div className="sw-ammo-line">
                    {ammoInfo ? <span className="sw-dot" style={{ background: ammoInfo.color }} /> : null}
                    <span>{ammoText}</span>
                  </div>
                  <div className="sw-detail">{ammoInfo ? (hud.phase === 'fly' ? '飞行中：' : '') + ammoInfo.hint : ended ? hud.message : '已无剩余弹药'}</div>
                </div>
                <div className="sw-card sw-stats">
                  <span>剩余陶罐 <strong>{hud.targets}</strong></span>
                  <span>得分 <strong>{hud.score}</strong></span>
                </div>
              </div>
              {hud.aiming && !paused.current && !ended ? (
                <div className="sw-power sw-card">
                  <strong>力度 {powerPct}%</strong>
                  <div className="sw-power-track"><div className="sw-power-fill" style={{ width: powerPct + '%' }} /></div>
                  <span>{hud.power < 0.08 ? '拖回起点，松开不发射' : '松开发射 · 拖回起点取消'}</span>
                </div>
              ) : hud.paused || ended ? null : (
                <div className="sw-power sw-card" style={{ width: 'auto', maxWidth: '65%' }}>
                  {hud.phase === 'aim' && current && current.shotsUsed === 0 ? current.level.hint : hud.message}
                </div>
              )}
            </div>
          ) : null}
          <div className="sw-scene">
          <canvas ref={canvas} width={CW} height={CH} tabIndex={0} aria-label="弹射工坊游戏区：拖动弹弓拉开放开射击，P 暂停，R 重试" style={immersive ? { width: fit.width, height: fit.height, maxWidth: 'none' } : undefined} />
          {!playing ? (
            <div className="sw-select" aria-label="弹射工坊选关">
              <div className="sw-select-head sw-card">
                <div>
                  <h2>弹射工坊</h2>
                  <p>对准陶罐，或打掉支撑让它落下。</p>
                </div>
                <span className="sw-total">已获星星 {hud.save.stars.reduce((a, b) => a + b, 0)} / {SW_LEVEL_COUNT * 3}</span>
              </div>
              <div className="sw-grid">
                {SW_LEVELS.map((lv, i) => {
                  const locked = lv.id > hud.save.unlocked;
                  const stars = hud.save.stars[i] ?? 0;
                  return (
                    <button key={lv.id} type="button" className="sw-choice" disabled={locked} onClick={() => openLevel(lv.id)} aria-label={'第 ' + lv.id + ' 关 ' + lv.name + (locked ? ' 未解锁' : '')}>
                      <span className="sw-choice-top">
                        <span className="sw-number">{lv.id}</span>
                        <span className="sw-choice-name">{lv.name}</span>
                      </span>
                      <span className="sw-choice-status">{locked ? '未解锁' : stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : '点击开始试射'}</span>
                    </button>
                  );
                })}
              </div>
              <div className="sw-legend sw-card">
                {(Object.keys(AMMO) as ShotKind[]).map((kind) => (
                  <span key={kind}><span className="sw-dot" style={{ background: AMMO[kind].color, marginRight: 6 }} />{AMMO[kind].name}：{AMMO[kind].hint}</span>
                ))}
              </div>
            </div>
          ) : null}
          {playing && hud.paused && !ended ? (
            <div className="sw-dialog-wrap">
              <div className="sw-dialog" role="dialog" aria-label="已暂停">
                <h2>已暂停</h2>
                <p>准备好后继续试射。</p>
                <div className="sw-dialog-actions">
                  <button type="button" className="sw-action sw-primary" onClick={togglePause}>继续</button>
                  <button type="button" className="sw-action" onClick={retry}>重新开始</button>
                  <button type="button" className="sw-action" onClick={backToSelect}>返回选关</button>
                </div>
              </div>
            </div>
          ) : null}
          {playing && hud.showResult ? (
            <div className="sw-dialog-wrap">
              <div className="sw-dialog" role="dialog" aria-label="本关结果">
                <h2>{hud.phase === 'won' ? '陶罐全部打落' : '弹药用尽了'}</h2>
                {hud.phase === 'won' ? <p className="sw-dialog-stars">{'★'.repeat(hud.stars)}{'☆'.repeat(3 - hud.stars)}</p> : null}
                <p>{hud.phase === 'won' ? '得分 ' + hud.score + ' · 剩余弹药 ' + hud.left : '还剩 ' + hud.targets + ' 只陶罐，再试一次吧。'}</p>
                <div className="sw-dialog-actions">
                  {hud.phase === 'won' && hud.level < SW_LEVEL_COUNT ? <button type="button" className="sw-action sw-primary" onClick={nextLevel}>下一关</button> : null}
                  <button type="button" className={'sw-action' + (hud.phase === 'lost' ? ' sw-primary' : '')} onClick={retry}>再试一次</button>
                  <button type="button" className="sw-action" onClick={backToSelect}>返回选关</button>
                </div>
              </div>
            </div>
          ) : null}
          </div>
        </div>
      </ImmersiveFrame>
    </Page>
  );
}
