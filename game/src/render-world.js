// World rendering for Sunmeadow Terraces: sky, terraced fields, crops at
// five growth stages, the farmer with swinging tools, animals, market
// buildings and weather effects — all drawn on one warm canvas scene.

import { CROPS, cropStageIndex } from './data-crops.js';
import { ANIMALS, NEIGHBOURS, festivalOn, seasonOf } from './data-world.js';
import { GRID_COLS, GRID_ROWS, plotAt, unlockedRows } from './state.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FIELD_X = 44;
export const FIELD_Y = 196;
export const TILE_W = 56;
export const TILE_H = 42;

export function tileCenter(col, row) {
  return { x: FIELD_X + col * TILE_W + TILE_W / 2, y: FIELD_Y + row * TILE_H + TILE_H / 2 };
}

export function tileAtPoint(x, y) {
  const col = Math.floor((x - FIELD_X) / TILE_W);
  const row = Math.floor((y - FIELD_Y) / TILE_H);
  if (col < 0 || row < 0 || col >= GRID_COLS || row >= GRID_ROWS) return null;
  return { col, row };
}

// the tile the farmer's tool is aimed at: a bright pulsing outline with
// corner ticks and the tool's icon, so a swing visibly lands where aimed;
// while the can swings, droplets splash onto exactly this tile
export function drawTargetHighlight(ctx, state, t) {
  const target = state.target;
  if (!target) return;
  const x = FIELD_X + target.col * TILE_W;
  const y = FIELD_Y + target.row * TILE_H;
  const pulse = 0.65 + Math.sin(t * 6) * 0.25;
  ctx.strokeStyle = `rgba(255,217,60,${pulse})`;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(x + 2, y + 2, TILE_W - 4, TILE_H - 4);
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 2;
  const tick = 9;
  for (const [cx, cy, dx, dy] of [[x + 2, y + 2, 1, 1], [x + TILE_W - 2, y + 2, -1, 1], [x + 2, y + TILE_H - 2, 1, -1], [x + TILE_W - 2, y + TILE_H - 2, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * tick, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * tick);
    ctx.stroke();
  }
  const icons = { hoe: '⛏', seeds: '🌱', can: '💧', scythe: '🌾', feed: '🥕', spray: '🧴', basket: '🧺' };
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(icons[state.selectedTool] || '•', x + TILE_W - 19, y + 17);
  const f = state.farmer;
  if (f.tool === 'can' && f.swing > 0.15 && f.swing < 0.9) {
    const { x: cx, y: cy } = tileCenter(target.col, target.row);
    ctx.fillStyle = 'rgba(90,170,240,0.9)';
    for (let i = 0; i < 6; i++) {
      const dx = Math.sin(t * 11 + i * 1.7) * 13;
      const dy = ((t * 70 + i * 9) % 16) - 8;
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(90,170,240,0.55)';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(cx, cy + 9, 15 + Math.sin(t * 8) * 2, 4.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
}

// dusk lanterns: warm radial glows at the farmhouse door, the market
// stall and the animal pen, so the day visibly ends instead of dragging
export function drawLanternGlow(ctx, state, t) {
  if (state.timeOfDay < 0.6) return;
  // dusk wash over the world so evening reads as the day ending
  const dusk = Math.min(0.17, 0.07 + (state.timeOfDay - 0.6) * 0.4);
  ctx.fillStyle = `rgba(64,54,120,${dusk})`;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const spots = [[112, 168], [1090, 262], [1090, 458], [730, 560]];
  for (const [lx, ly] of spots) {
    const flicker = 52 + Math.sin(t * 7 + lx) * 4;
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, flicker);
    glow.addColorStop(0, 'rgba(255,214,120,0.55)');
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, flicker, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd678';
    ctx.beginPath(); ctx.arc(lx, ly, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.6;
    ctx.strokeRect(lx - 4.5, ly - 6, 9, 12);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// deterministic 0..1 hash so grass tufts and soil speckles sit in the
// same place every frame (no flicker, renders stay byte-stable)
function hash2(x, y) {
  let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

// one tuft of grass: five curved blades in layered greens, leaning
// with the wind — the texture unit that keeps grass from reading flat
function drawGrassTuft(ctx, x, y, s, t, winter) {
  const lean = Math.sin(t * 1.8 + x * 0.05) * 1.6;
  const blades = winter
    ? ['#cfe0ea', '#e8f2f7', '#b9d2e0', '#eef6fa', '#c4dcea']
    : ['#4da33f', '#6fbf4a', '#8fd45e', '#57a83e', '#79c957'];
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = x + (i - 2) * 2.6 * s;
    const h = (7 + hash2(x + i * 3, y) * 6) * s;
    ctx.strokeStyle = blades[i];
    ctx.lineWidth = 1.7 * s;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo(bx + (i - 2) * 1.2 * s + lean * 0.4, y - h * 0.6, bx + (i - 2) * 2.2 * s + lean, y - h);
    ctx.stroke();
  }
}

// scatter tufts over a grass region on a jittered deterministic grid
function drawGrassTexture(ctx, x0, y0, x1, y1, t, winter, density = 26) {
  for (let gy = y0; gy < y1; gy += density) {
    for (let gx = x0; gx < x1; gx += density) {
      const jx = gx + hash2(gx, gy) * density * 0.8;
      const jy = gy + hash2(gy, gx) * density * 0.8;
      if (hash2(jx * 1.7, jy) < 0.18) continue;
      drawGrassTuft(ctx, jx, jy, 0.85 + hash2(jy, jx) * 0.5, t, winter);
    }
  }
}

export function drawSkyAndHills(ctx, state, t) {
  const { season } = seasonOf(state.day);
  const grad = ctx.createLinearGradient(0, 0, 0, 220);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(1, '#fdf3d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sun with warm glow
  const sunX = 1130, sunY = 74;
  ctx.fillStyle = 'rgba(255,214,64,0.35)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  // drifting clouds
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 280 + t * 6) % (VIEW_W + 160)) - 80;
    const cy = 34 + (i % 3) * 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.arc(cx + 24, cy + 4, 17, 0, Math.PI * 2);
    ctx.arc(cx - 24, cy + 5, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  // rolling hills
  ctx.fillStyle = season.id === 'winter' ? '#dcebf3' : '#a5d66d';
  ctx.beginPath();
  ctx.moveTo(0, 190);
  ctx.quadraticCurveTo(300, 120, 620, 178);
  ctx.quadraticCurveTo(920, 228, VIEW_W, 160);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 250, VIEW_W, VIEW_H - 250);
  // layered grass texture over every meadow area — tufts of blades in
  // varied greens so no grass reads as a flat fill; the crop beds,
  // market, pen and pond are drawn over their own ground afterwards
  const winter = season.id === 'winter';
  drawGrassTexture(ctx, 2, 256, 42, 650, t, winter, 24);
  drawGrassTexture(ctx, 718, 256, 946, 420, t, winter, 24);
  drawGrassTexture(ctx, 1242, 256, 1278, 650, t, winter, 24);
  drawGrassTexture(ctx, 262, 544, 1278, 652, t, winter, 26);
  drawGrassTexture(ctx, 946, 342, 1278, 388, t, winter, 24);
  // dirt path from farmhouse to market
  ctx.fillStyle = '#d9b878';
  ctx.beginPath();
  ctx.moveTo(180, 560);
  ctx.quadraticCurveTo(620, 600, 980, 560);
  ctx.lineTo(980, 592);
  ctx.quadraticCurveTo(620, 632, 180, 592);
  ctx.closePath();
  ctx.fill();
}

export function drawFarmhouse(ctx, state, t) {
  // sits fully below the top HUD bar (panel ends at y=54): roof peak at
  // y=78 and smoke capped above it, so nothing is clipped by the bar
  const x = 36, y = 84;
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(x, y + 30, 150, 78);
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 34); ctx.lineTo(x + 75, y - 6); ctx.lineTo(x + 160, y + 34); ctx.closePath();
  ctx.fill();
  if (seasonOf(state.day).season.id === 'winter') {
    ctx.fillStyle = '#f4f9fc';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 34); ctx.lineTo(x + 75, y - 6); ctx.lineTo(x + 160, y + 34);
    ctx.lineTo(x + 150, y + 34); ctx.lineTo(x + 75, y + 4); ctx.lineTo(x, y + 34);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x + 62, y + 66, 28, 42);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 16, y + 50, 24, 22);
  ctx.fillRect(x + 108, y + 50, 24, 22);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 16, y + 50, 24, 22);
  ctx.strokeRect(x + 108, y + 50, 24, 22);
  // chimney smoke, animated, never rising into the HUD bar
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(x + 118, y - 12, 16, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const sy = y - 16 - ((t * 10 + i * 9) % 18);
    ctx.beginPath(); ctx.arc(x + 126 + Math.sin(t + i) * 3, sy, 5 + i * 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('Farmhouse — sleep', x + 8, y + 102);
}

// one veined leaf: pointed ellipse with a pale midrib, drawn from a
// base point at an angle — the building block of every canopy below
function drawLeaf(ctx, x, y, len, wid, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.45, -wid, len, 0);
  ctx.quadraticCurveTo(len * 0.45, wid, 0, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(1.5, 0); ctx.lineTo(len - 2, 0); ctx.stroke();
  ctx.restore();
}

// layered rosette: dark outer leaves, mid leaves, pale new growth on
// top — reads as a real plant canopy instead of a green blob
function drawCanopy(ctx, crop, cx, cy, scale, sway) {
  const dark = '#35702a';
  const mid = crop.leaf;
  const pale = '#9ccc65';
  // filled shadowed base so the rosette reads lush, not spidery
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(cx + sway * 0.3, cy + 2, 14.5 * scale, 9.5 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = mid;
  ctx.beginPath(); ctx.ellipse(cx + sway * 0.5, cy - 1.5, 11.5 * scale, 8 * scale, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    drawLeaf(ctx, cx + sway * 0.3, cy + 2, 16 * scale, 6.8 * scale, a, i % 2 ? dark : mid);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.95;
    drawLeaf(ctx, cx + sway * 0.5, cy - 1, 12.5 * scale, 5.6 * scale, a, mid);
  }
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i - 1.5) * 0.55;
    drawLeaf(ctx, cx + sway, cy - 3 * scale, 9 * scale, 4 * scale, a, pale);
  }
  // lit top leaves catching the sun
  ctx.fillStyle = 'rgba(220,245,180,0.5)';
  ctx.beginPath(); ctx.ellipse(cx - 3 + sway, cy - 5 * scale, 5.5 * scale, 2.6 * scale, -0.4, 0, Math.PI * 2); ctx.fill();
}

export function drawCropStage(ctx, cropId, stage, cx, cy, t) {
  const crop = CROPS[cropId];
  if (!crop) return;
  const sway = Math.sin(t * 2 + cx * 0.05) * 1.5;
  // soft ground shadow anchors the plant on its bed
  if (stage >= 1) {
    ctx.fillStyle = 'rgba(40,24,8,0.22)';
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 11, 13 + stage * 1.6, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 0) {
    // sown seed row: pale seeds pressed into the furrow
    ctx.fillStyle = '#f5e6b8';
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + 6, 2.8, 2, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(120,90,40,0.5)';
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + 7.4, 2.8, 1.1, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#f5e6b8';
    }
    return;
  }
  if (stage === 1) {
    // sprout: thin stem, two true leaves opening
    ctx.strokeStyle = '#5da347'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy + 9); ctx.quadraticCurveTo(cx + sway * 0.5, cy + 2, cx + sway, cy - 4); ctx.stroke();
    drawLeaf(ctx, cx + sway, cy - 4, 9, 3.4, Math.PI * 0.92, crop.leaf);
    drawLeaf(ctx, cx + sway, cy - 4, 9, 3.4, -Math.PI * 0.08, '#79c957');
    return;
  }
  if (stage === 2) {
    drawCanopy(ctx, crop, cx, cy, 0.82, sway);
    return;
  }
  if (stage === 3) {
    drawCanopy(ctx, crop, cx, cy, 1, sway);
    // blossom: five-petal flowers with golden centres over the canopy
    for (const [dx, dy] of [[-9, -8], [8, -10], [0, -15], [-3, -2], [10, -1]]) {
      ctx.fillStyle = '#fff3f8';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(cx + dx + Math.cos(a) * 2.6, cy + dy + Math.sin(a) * 2.6, 2.1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 1.7, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // ripe: full canopy first, then the fruit drawn over it below
  drawCanopy(ctx, crop, cx, cy, 1.05, sway);
  // ripe fruit over the canopy: one unmistakable silhouette per crop,
  // fruit at least 40% of the tile wide, shaded with a dark underside
  // and a lit highlight so it reads as round and real at thumbnail size
  ctx.fillStyle = crop.ripe;
  if (crop.fruit === 'big') {
    // pumpkin / melon: one huge ribbed fruit dominating the tile,
    // shaded underneath with a lit shoulder
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(120,50,5,0.28)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 9, 13.5, 6.5, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,10,0.45)'; ctx.lineWidth = 2;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * 0.4, cy + 4, 6 + Math.abs(dx) * 0.4, 11.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(cx - 6, cy - 2, 4.6, 2.8, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4da33f';
    ctx.fillRect(cx - 2.5, cy - 12, 5, 6);
  } else if (crop.fruit === 'grain') {
    // wheat / rice: golden heads with grain kernels on upright stalks
    for (const [dx, lift] of [[-10, 0], [-3.5, 3.4], [3.5, 1.6], [10, 4.4]]) {
      ctx.strokeStyle = '#c9a83c'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(cx + dx, cy + 9); ctx.lineTo(cx + dx + sway, cy - 10 - lift); ctx.stroke();
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(cx + dx + sway, cy - 13 - lift, 4.8, 6.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(150,110,20,0.65)';
      for (const ky of [-17, -13.5, -10]) {
        ctx.beginPath(); ctx.ellipse(cx + dx + sway - 1.6, cy + ky - lift, 1.7, 2.2, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(cx + dx + sway + 1.6, cy + ky + 1.4 - lift, 1.7, 2.2, -0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(201,168,60,0.8)'; ctx.lineWidth = 1.1;
      for (const awn of [-2.4, 0, 2.4]) {
        ctx.beginPath(); ctx.moveTo(cx + dx + sway, cy - 18 - lift); ctx.lineTo(cx + dx + sway + awn, cy - 22.5 - lift); ctx.stroke();
      }
    }
  } else if (crop.fruit === 'flower') {
    // sunflower: tall stem, big petal ring, dark seed disc
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx + sway, cy - 12); ctx.stroke();
    ctx.fillStyle = crop.ripe;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(cx + sway + Math.cos(a) * 10, cy - 18 + Math.sin(a) * 10, 5.4, 3.6, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a1e';
    ctx.beginPath(); ctx.arc(cx + sway, cy - 18, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-3, -2], [2, -3], [0, 2], [-2, 3], [3, 2]]) {
      ctx.beginPath(); ctx.arc(cx + sway + dx, cy - 18 + dy, 1.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.fruit === 'cluster') {
    // grape: trellis posts with two hanging purple bunches
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(cx - 13, cy + 9); ctx.lineTo(cx - 13, cy - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 13, cy + 9); ctx.lineTo(cx + 13, cy - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 13, cy - 13); ctx.lineTo(cx + 13, cy - 13); ctx.stroke();
    ctx.fillStyle = crop.ripe;
    for (const bx of [-7, 7]) {
      for (const [dx, dy, r] of [[0, -8, 4.6], [-4.4, -3, 4.4], [4.4, -3, 4.4], [-2.2, 2.4, 4.2], [2.2, 2.4, 4.2], [0, 7, 3.8]]) {
        ctx.beginPath(); ctx.arc(cx + bx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.beginPath(); ctx.arc(cx + bx - 2, cy - 9.5, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.ripe;
    }
  } else if (crop.fruit === 'root') {
    // carrot / potato: fat orange shoulders bursting from the soil
    for (const bx of [-9, 1, 10]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.moveTo(cx + bx - 5.5, cy + 1); ctx.lineTo(cx + bx + 5.5, cy + 1); ctx.lineTo(cx + bx, cy + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(cx + bx - 4, cy + 3, 8, 1.8);
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(cx + bx, cy + 1); ctx.lineTo(cx + bx - 3 + sway, cy - 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + bx, cy + 1); ctx.lineTo(cx + bx + 3 + sway, cy - 7); ctx.stroke();
    }
  } else if (crop.fruit === 'cob') {
    // corn: tall stalk, two big yellow cobs in green husks
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.lineTo(cx + sway, cy - 20); ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy - 4); ctx.quadraticCurveTo(cx - 14, cy - 8, cx - 16, cy - 18); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 10); ctx.quadraticCurveTo(cx + 14, cy - 14, cx + 16, cy - 24); ctx.stroke();
    for (const [bx, by, tilt] of [[-7, -6, 0.22], [8, -11, -0.22]]) {
      ctx.save();
      ctx.translate(cx + bx, cy + by);
      ctx.rotate(tilt);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(0, 0, 5.4, 11, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(180,130,10,0.55)';
      for (const [kx, ky] of [[-1.8, -6], [1.6, -3], [-1.6, 0], [1.8, 3], [0, 6]]) {
        ctx.beginPath(); ctx.arc(kx, ky, 1.25, 0, Math.PI * 2); ctx.fill();
      }
      // green husk wrapping the cob's base
      ctx.fillStyle = '#57a83e';
      ctx.beginPath();
      ctx.moveTo(-5.4, 3); ctx.quadraticCurveTo(0, 12.5, 5.4, 3);
      ctx.quadraticCurveTo(2.4, 7.5, 0, 7.5); ctx.quadraticCurveTo(-2.4, 7.5, -5.4, 3);
      ctx.fill();
      ctx.restore();
    }
  } else if (crop.fruit === 'head') {
    // cabbage: one big pale layered head
    ctx.beginPath(); ctx.arc(cx, cy + 3, 13, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,130,50,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy + 3, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + 3, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(cx - 4, cy - 2, 3, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'pod') {
    // pepper / chili: long glossy pods hanging from the bush
    for (const [bx, tilt] of [[-9, 0.3], [0, -0.15], [9, 0.2]]) {
      ctx.save();
      ctx.translate(cx + bx, cy - 2);
      ctx.rotate(tilt);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(0, 5, 4.6, 10.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.ellipse(-1.6, 1, 1.4, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4da33f';
      ctx.fillRect(-2.4, -7, 4.8, 3);
      ctx.restore();
    }
  } else if (crop.fruit === 'berry') {
    // strawberry: big red berries hanging at the canopy edge, seed
    // dots, leafy caps and a shaded underside
    for (const [bx, by] of [[-10, 0], [1, -5], [11, 2], [-3, 7]]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.moveTo(cx + bx - 6.4, cy + by - 3.4);
      ctx.quadraticCurveTo(cx + bx, cy + by + 10.5, cx + bx + 6.4, cy + by - 3.4);
      ctx.quadraticCurveTo(cx + bx, cy + by - 7.4, cx + bx - 6.4, cy + by - 3.4);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,10,40,0.3)';
      ctx.beginPath(); ctx.ellipse(cx + bx, cy + by + 5.4, 4.4, 2.6, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      for (const [dx, dy] of [[-2.8, -0.6], [2.2, 0.4], [-0.8, 2.8], [1.2, 4.6]]) {
        ctx.beginPath(); ctx.arc(cx + bx + dx, cy + by + dy, 1, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(cx + bx - 2.6, cy + by - 2.4, 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4da33f';
      ctx.beginPath(); ctx.ellipse(cx + bx, cy + by - 5.2, 5, 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // tomato: three large glossy rounds, shaded under, lit on top
    for (const [dx, dy, r] of [[-9, -2, 7.2], [7, -5, 7.6], [0, 6, 6.8]]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(110,10,5,0.3)';
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy + r * 0.45, r * 0.85, r * 0.5, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(cx + dx - 2.4, cy + dy - 2.6, 2.1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4da33f';
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy - r + 1, 3.4, 1.6, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawTerraces(ctx, state, t) {
  const open = unlockedRows(state);
  const { season } = seasonOf(state.day);
  for (let row = 0; row < GRID_ROWS; row++) {
    const y = FIELD_Y + row * TILE_H;
    // terrace stone edge every two rows
    if (row % 2 === 0) {
      ctx.fillStyle = '#b8a88e';
      ctx.fillRect(FIELD_X - 8, y - 5, GRID_COLS * TILE_W + 16, 5);
    }
    for (let col = 0; col < GRID_COLS; col++) {
      const p = plotAt(state, col, row);
      const x = FIELD_X + col * TILE_W;
      const { x: cx, y: cy } = tileCenter(col, row);
      if (row >= open) {
        // locked rows read as a tended orchard meadow, not empty grass:
        // saplings, flower drifts and snow in winter
        ctx.fillStyle = season.id === 'winter' ? '#eef4f7' : '#79b84e';
        ctx.fillRect(x + 1, y + 1, TILE_W - 2, TILE_H - 2);
        drawGrassTuft(ctx, x + 12 + hash2(col, row) * 8, y + 34, 0.9, t, season.id === 'winter');
        drawGrassTuft(ctx, x + 38 + hash2(row, col) * 8, y + 16, 0.8, t, season.id === 'winter');
        if ((col + row) % 2 === 0) {
          ctx.fillStyle = '#8a5a33';
          ctx.fillRect(cx - 2, cy + 2, 4, 10);
          ctx.fillStyle = season.id === 'winter' ? '#dfeef5' : season.id === 'autumn' ? '#e07b2e' : '#57a83e';
          ctx.beginPath(); ctx.arc(cx, cy - 4, 11, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx - 8, cy + 1, 7.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 8, cy + 1, 7.5, 0, Math.PI * 2); ctx.fill();
          if (season.id !== 'winter') {
            ctx.fillStyle = '#e23b2e';
            for (const [dx, dy] of [[-6, -6], [4, -9], [0, -1], [7, -3]]) {
              ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.2, 0, Math.PI * 2); ctx.fill();
            }
          }
        } else {
          const drift = ['#ff8fab', '#ffd93c', '#ffffff', '#c39bd3', '#ff7b54'];
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = season.id === 'winter' ? '#ffffff' : drift[(col + i) % drift.length];
            ctx.beginPath(); ctx.arc(x + 8 + i * 11, y + 14 + ((col * 7 + i * 13) % 18), 2.8, 0, Math.PI * 2); ctx.fill();
          }
        }
        continue;
      }
      if (!p.tilled) {
        // untilled plot stays grass: tufted, clearly not a crop bed
        ctx.fillStyle = season.id === 'winter' ? '#f2f7f9' : '#86c957';
        ctx.fillRect(x + 1, y + 1, TILE_W - 2, TILE_H - 2);
        drawGrassTuft(ctx, x + 13, y + 30, 1, t, season.id === 'winter');
        drawGrassTuft(ctx, x + 30, y + 18, 0.85, t, season.id === 'winter');
        drawGrassTuft(ctx, x + 44, y + 33, 0.95, t, season.id === 'winter');
        continue;
      }
      // tilled bed, separated from the grass by a hard soil edge: a
      // dark rim, then ridged furrows with light crests and shadowed
      // grooves, soil speckles, and a moist sheen when watered. The
      // 3px grass seam around every bed keeps crop soil and grass
      // visually apart at any size.
      const winter = season.id === 'winter';
      ctx.fillStyle = winter ? '#d7e6ef' : '#4a7a33';
      ctx.fillRect(x, y, TILE_W, TILE_H);
      const soilGrad = ctx.createLinearGradient(x, y, x, y + TILE_H);
      if (winter) {
        soilGrad.addColorStop(0, '#f4f9fc');
        soilGrad.addColorStop(1, '#ddeaf2');
      } else if (p.watered) {
        soilGrad.addColorStop(0, '#7a5636');
        soilGrad.addColorStop(1, '#5d3f24');
      } else {
        soilGrad.addColorStop(0, '#9a6f42');
        soilGrad.addColorStop(1, '#7d5730');
      }
      ctx.fillStyle = soilGrad;
      roundRect(ctx, x + 3, y + 3, TILE_W - 6, TILE_H - 6, 6);
      ctx.fill();
      ctx.strokeStyle = winter ? 'rgba(150,180,205,0.9)' : 'rgba(52,32,14,0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();
      // furrow ridges: dark groove with a lit crest above it
      for (let i = 0; i < 3; i++) {
        const fy = y + 11 + i * 11;
        ctx.strokeStyle = winter ? 'rgba(160,195,220,0.85)' : 'rgba(48,30,12,0.6)';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x + 7, fy); ctx.lineTo(x + TILE_W - 7, fy); ctx.stroke();
        ctx.strokeStyle = winter ? 'rgba(255,255,255,0.9)' : p.watered ? 'rgba(190,150,100,0.5)' : 'rgba(214,178,122,0.55)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(x + 7, fy - 2.6); ctx.lineTo(x + TILE_W - 7, fy - 2.6); ctx.stroke();
      }
      // soil speckles and small stones, seeded per tile
      for (let i = 0; i < 7; i++) {
        const sx = x + 7 + hash2(col * 13 + i, row * 7) * (TILE_W - 14);
        const sy = y + 7 + hash2(row * 11 + i, col * 5) * (TILE_H - 14);
        ctx.fillStyle = winter ? 'rgba(190,215,232,0.8)' : i % 3 ? 'rgba(60,38,18,0.35)' : 'rgba(220,190,140,0.4)';
        ctx.beginPath(); ctx.arc(sx, sy, 1.3 + hash2(i, col + row) * 1.2, 0, Math.PI * 2); ctx.fill();
      }
      if (p.watered && !winter) {
        ctx.fillStyle = 'rgba(120,180,235,0.16)';
        roundRect(ctx, x + 5, y + 5, TILE_W - 10, 10, 5); ctx.fill();
      }
      if (p.fertilized) {
        ctx.fillStyle = 'rgba(90,60,30,0.5)';
        for (let i = 0; i < 5; i++) {
          ctx.beginPath(); ctx.arc(x + 10 + i * 10, y + 30 + (i % 2) * 5, 1.8, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (p.crop) {
        const stage = cropStageIndex(p.crop, p.age);
        drawCropStage(ctx, p.crop, stage, cx, cy + 4, t + col * 0.3);
        if (season.id === 'winter' && stage >= 2) {
          // frost over the whole plant plus snow on the canopy, so a
          // winter field never reads as summer green
          ctx.fillStyle = 'rgba(235,245,250,0.34)';
          ctx.beginPath(); ctx.ellipse(cx, cy - 2, 17, 13, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.94)';
          ctx.beginPath(); ctx.ellipse(cx, cy - 12, 13, 5, 0, Math.PI, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx - 9, cy - 6, 7, 3.4, 0, Math.PI, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(cx + 9, cy - 6, 7, 3.4, 0, Math.PI, Math.PI * 2); ctx.fill();
        }
        if (stage === 4) {
          ctx.fillStyle = '#ffd93c';
          ctx.font = 'bold 13px system-ui, sans-serif';
          ctx.fillText('✦', cx + 14, cy - 12);
        }
        if (p.pest) {
          ctx.fillStyle = '#8e44ad';
          for (const [dx, dy] of [[-10, -8], [9, -4], [0, 8]]) {
            ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.6, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#e23b2e';
          ctx.font = 'bold 14px system-ui, sans-serif';
          ctx.fillText('!', cx + 16, cy - 10);
        }
      }
    }
  }
  // locked-terrace sign, drawn over the tiles
  if (open < GRID_ROWS) {
    const signY = FIELD_Y + open * TILE_H + 8;
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, FIELD_X + 180, signY, 264, 24, 6); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText('🔒 Orchard terrace — unlock 320c (G)', FIELD_X + 190, signY + 16);
  }
  // sprinkler upgrade made visible: heads along the top rows spraying
  // arcs of droplets over the crops they water every morning
  if (state.upgrades.sprinkler) {
    for (const col of [2, 5, 8]) {
      const { x: sx, y: sy } = tileCenter(col, 0);
      ctx.fillStyle = '#5b8fd6';
      ctx.fillRect(sx - 2.5, sy - 26, 5, 12);
      ctx.beginPath(); ctx.arc(sx, sy - 28, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(110,185,245,0.85)';
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI + Math.sin(t * 2.4 + col) * 0.12;
        const r = 18 + ((i * 7 + Math.floor(t * 9)) % 26);
        ctx.beginPath();
        ctx.arc(sx + Math.cos(a) * r * 1.8, sy - 26 - Math.sin(a) * r * 0.55 + r * 0.16, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  // flower border along the field, two staggered rows
  const flowerColors = ['#ff8fab', '#ffd93c', '#ffffff', '#c39bd3', '#ff7b54'];
  for (let i = 0; i < 34; i++) {
    const fx = FIELD_X - 14 + i * 21;
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath(); ctx.arc(fx, FIELD_Y + GRID_ROWS * TILE_H + 11, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flowerColors[(i + 2) % flowerColors.length];
    ctx.beginPath(); ctx.arc(fx + 10, FIELD_Y + GRID_ROWS * TILE_H + 19, 3, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawToolInHand(ctx, toolId, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  if (toolId === 'hoe') {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16, -12); ctx.stroke();
    ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(16, -12); ctx.lineTo(22, -4); ctx.stroke();
  } else if (toolId === 'can') {
    ctx.fillStyle = '#4a90d9';
    roundRect(ctx, 2, -8, 16, 13, 3); ctx.fill();
    ctx.strokeStyle = '#3570ad'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(18, -4); ctx.lineTo(27, -10); ctx.stroke();
  } else if (toolId === 'scythe') {
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(14, -14); ctx.stroke();
    ctx.strokeStyle = '#c7d0d8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(16, -14, 9, -0.4, 1.6); ctx.stroke();
  } else if (toolId === 'seeds') {
    ctx.fillStyle = '#b07d3c';
    roundRect(ctx, 2, -6, 15, 14, 4); ctx.fill();
    ctx.fillStyle = '#f5e6b8';
    ctx.beginPath(); ctx.arc(9, -2, 2, 0, Math.PI * 2); ctx.fill();
  } else if (toolId === 'spray') {
    ctx.fillStyle = '#7bc47f';
    roundRect(ctx, 3, -9, 11, 15, 3); ctx.fill();
    ctx.fillStyle = '#4a7a4f';
    ctx.fillRect(11, -13, 8, 4);
  } else if (toolId === 'feed') {
    ctx.fillStyle = '#d9a441';
    roundRect(ctx, 1, -7, 17, 15, 4); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.fillText('FEED', 3, 3);
  } else {
    ctx.strokeStyle = '#a5713d'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(10, 0, 9, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.fillStyle = '#c98d4b';
    roundRect(ctx, 1, -1, 18, 10, 3); ctx.fill();
  }
  ctx.restore();
}

export function drawFarmer(ctx, state, t) {
  const f = state.farmer;
  const bob = Math.sin(t * 6) * 1.2;
  ctx.save();
  ctx.translate(f.x, f.y + 26);
  ctx.scale(1.3, 1.3);
  ctx.translate(-f.x, -(f.y + 26));
  const x = f.x, y = f.y + bob * 0.4;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y + 26, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  // legs and boots
  ctx.fillStyle = '#5b6abf';
  ctx.fillRect(x - 9, y + 8, 7, 16);
  ctx.fillRect(x + 2, y + 8, 7, 16);
  ctx.fillStyle = '#6d4a2f';
  ctx.fillRect(x - 10, y + 22, 9, 5);
  ctx.fillRect(x + 1, y + 22, 9, 5);
  // shirt and overalls
  ctx.fillStyle = '#e8563f';
  roundRect(ctx, x - 12, y - 14, 24, 24, 6); ctx.fill();
  ctx.fillStyle = '#5b6abf';
  ctx.fillRect(x - 9, y - 2, 18, 12);
  // head and straw hat
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath(); ctx.arc(x, y - 22, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.ellipse(x, y - 28, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(x - 8, y - 36, 16, 8);
  ctx.fillStyle = '#c65b39';
  ctx.fillRect(x - 8, y - 30, 16, 3);
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(x - 3.5, y - 22, 1.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3.5, y - 22, 1.4, 0, Math.PI * 2); ctx.fill();
  // swinging arm with tool
  const swingAngle = -0.5 + Math.sin(f.swing * Math.PI) * 1.1;
  const handX = x + (f.dir === 'left' ? -14 : 14);
  ctx.strokeStyle = '#f2c48d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + (f.dir === 'left' ? -10 : 10), y - 8); ctx.lineTo(handX, y + 2); ctx.stroke();
  drawToolInHand(ctx, f.tool, handX, y + 2, f.dir === 'left' ? Math.PI - swingAngle : swingAngle);
  // water droplets while the can swings: they arc from the spout to the
  // targeted tile, so the water visibly lands where the tool is aimed
  if (f.tool === 'can' && f.swing > 0.15 && f.swing < 0.9) {
    ctx.fillStyle = 'rgba(90,170,240,0.85)';
    const aim = state.target ? tileCenter(state.target.col, state.target.row) : { x: handX + 30, y: y + 18 };
    for (let i = 0; i < 7; i++) {
      const k = ((t * 1.4 + i / 7) % 1);
      const dx = handX + 12 + (aim.x - handX - 12) * k + Math.sin(t * 9 + i) * 2;
      const dy = y + 8 + (aim.y - y - 8) * k * k;
      ctx.beginPath(); ctx.arc(dx, dy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawAnimals(ctx, state, t) {
  const penX = 952, penY = 392, penW = 284, penH = 148;
  ctx.fillStyle = seasonOf(state.day).season.id === 'winter' ? '#eef4f0' : '#a8d97e';
  roundRect(ctx, penX, penY, penW, penH, 10); ctx.fill();
  drawGrassTexture(ctx, penX + 8, penY + 10, penX + penW - 8, penY + penH - 6, t, seasonOf(state.day).season.id === 'winter', 30);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4;
  ctx.strokeRect(penX, penY, penW, penH);
  ctx.strokeStyle = 'rgba(138,90,51,0.6)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(penX + i * 47, penY); ctx.lineTo(penX + i * 47, penY + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(penX + i * 47, penY + penH - 10); ctx.lineTo(penX + i * 47, penY + penH); ctx.stroke();
  }
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('Animal Pen — feed daily, collect goods', penX + 10, penY - 8);
  // chickens wandering, big enough to read at thumbnail size, with a
  // nest of visible eggs beside them
  for (let i = 0; i < ANIMALS.chicken.count; i++) {
    const cx = penX + 40 + i * 40 + Math.sin(t * 0.9 + i * 2.1) * 8;
    const cy = penY + 44 + (i % 2) * 26 + Math.cos(t * 1.3 + i) * 3;
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 12, 15, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.ellipse(cx, cy, 15, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 12, cy - 9, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f3e3c2';
    ctx.beginPath(); ctx.ellipse(cx - 4, cy + 1, 9, 6.5, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(cx + 12, cy - 16.5, 3.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 8, cy - 15, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a03d';
    ctx.beginPath(); ctx.moveTo(cx + 18, cy - 9); ctx.lineTo(cx + 25, cy - 6.4); ctx.lineTo(cx + 18, cy - 4.4); ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath(); ctx.arc(cx + 13.5, cy - 10, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  // egg nest
  const nestX = penX + 24, nestY = penY + 118;
  ctx.fillStyle = '#c9a35f';
  ctx.beginPath(); ctx.ellipse(nestX, nestY, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6e8';
  for (const [dx, dy] of [[-9, -3], [1, -5], [10, -2]]) {
    ctx.beginPath(); ctx.ellipse(nestX + dx, nestY + dy, 5.4, 6.8, 0, 0, Math.PI * 2); ctx.fill();
  }
  // cow, half again as large, milk pail at her feet
  const cowX = penX + 196 + Math.sin(t * 0.5) * 5, cowY = penY + 58;
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.ellipse(cowX + 6, cowY + 30, 40, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e9dc';
  roundRect(ctx, cowX - 38, cowY - 20, 76, 40, 12); ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath(); ctx.arc(cowX - 14, cowY - 6, 12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 16, cowY + 6, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 2, cowY - 14, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e9dc';
  ctx.beginPath(); ctx.arc(cowX + 46, cowY - 14, 14.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a2b4';
  ctx.beginPath(); ctx.ellipse(cowX + 52, cowY - 6, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(cowX + 49, cowY - 7, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 56, cowY - 7, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 42, cowY - 17, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cowX + 34, cowY - 24); ctx.lineTo(cowX + 28, cowY - 31); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cowX + 54, cowY - 24); ctx.lineTo(cowX + 60, cowY - 31); ctx.stroke();
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(cowX - 28, cowY + 18, 8, 17);
  ctx.fillRect(cowX + 20, cowY + 18, 8, 17);
  ctx.fillStyle = '#c7d0d8';
  ctx.beginPath(); ctx.moveTo(cowX + 44, cowY + 22); ctx.lineTo(cowX + 62, cowY + 22); ctx.lineTo(cowX + 59, cowY + 36); ctx.lineTo(cowX + 47, cowY + 36); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(cowX + 53, cowY + 23, 8.4, 2.6, 0, 0, Math.PI * 2); ctx.fill();
  // goat, larger, with a cheese wheel on the hay bale beside it
  const goatX = penX + 84 + Math.cos(t * 0.7) * 6, goatY = penY + 112;
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.beginPath(); ctx.ellipse(goatX + 4, goatY + 18, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e0d0';
  roundRect(ctx, goatX - 25, goatY - 13, 50, 27, 9); ctx.fill();
  ctx.beginPath(); ctx.arc(goatX + 31, goatY - 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8a88e'; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(goatX + 28, goatY - 20, 7, 3.4, 5.6); ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(goatX + 33, goatY - 13, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8a88e';
  ctx.fillRect(goatX - 17, goatY + 12, 7, 14);
  ctx.fillRect(goatX + 12, goatY + 12, 7, 14);
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath(); ctx.arc(goatX + 52, goatY + 8, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98d1d';
  for (const [dx, dy] of [[-4, -3], [3, 2], [-1, 5]]) {
    ctx.beginPath(); ctx.arc(goatX + 52 + dx, goatY + 8 + dy, 2, 0, Math.PI * 2); ctx.fill();
  }
  // beehives, taller, with a honey dipper jar beside them
  for (let i = 0; i < 2; i++) {
    const hx = penX + 212 + i * 48, hy = penY + 110;
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, hx - 17, hy - 22, 34, 34, 6); ctx.fill();
    ctx.strokeStyle = '#c98d1d'; ctx.lineWidth = 2.4;
    for (let s = 0; s < 4; s++) { ctx.beginPath(); ctx.moveTo(hx - 17, hy - 13 + s * 8); ctx.lineTo(hx + 17, hy - 13 + s * 8); ctx.stroke(); }
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.arc(hx, hy + 6, 3.4, 0, Math.PI * 2); ctx.fill();
    for (let b = 0; b < 3; b++) {
      ctx.beginPath(); ctx.arc(hx + Math.sin(t * 3 + b * 2 + i) * 17, hy - 30 + Math.cos(t * 4 + b) * 5, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // ready badges with counts, spaced so none overlaps an animal
  ctx.font = 'bold 13px system-ui, sans-serif';
  const badges = [
    [`🥚 Egg ×${state.goodsReady.chicken}`, penX + 12, penY + 16],
    [`🥛 Milk ×${state.goodsReady.cow}`, penX + 196, penY + 14],
    [`🍯 Honey ×${state.goodsReady.bees}`, penX + 206, penY + 72],
  ];
  for (const [label, bx, by] of badges) {
    const w = ctx.measureText(label).width + 14;
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, bx, by - 13, w, 19, 9); ctx.fill();
    ctx.strokeStyle = '#c9a35f'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#7a5410';
    ctx.fillText(label, bx + 7, by + 1);
  }
}

export function drawMarketStall(ctx, state, t) {
  const x = 948, y = 196;
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(x + 8, y + 44, 268, 92);
  // striped awning
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#e8563f' : '#fff6e8';
    ctx.beginPath();
    ctx.moveTo(x + i * 40, y + 46);
    ctx.lineTo(x + i * 40 + 20, y + 12);
    ctx.lineTo(x + i * 40 + 40, y + 46);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x + 8, y + 96, 268, 10);
  // produce crates on the counter
  const crateColors = ['#e23b2e', '#f07f2e', '#e8b93c', '#7e4fa3', '#9ccc3c'];
  crateColors.forEach((color, i) => {
    ctx.fillStyle = '#b07d3c';
    ctx.fillRect(x + 20 + i * 52, y + 82, 42, 16);
    ctx.fillStyle = color;
    for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.arc(x + 30 + i * 52 + j * 11, y + 82, 5.4, 0, Math.PI * 2); ctx.fill(); }
  });
  // festival bunting strung under the awning on festival days
  const fest = festivalOn(state.day);
  if (fest) {
    const flagColors = ['#e8563f', '#ffd93c', '#57b24a', '#4a90d9', '#e86a92'];
    ctx.strokeStyle = 'rgba(91,58,30,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(x + 6, y + 48); ctx.quadraticCurveTo(x + 142, y + 62, x + 278, y + 48); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const fx = x + 16 + i * 30;
      const fy = y + 50 + Math.sin((i / 8) * Math.PI) * 7;
      ctx.fillStyle = flagColors[i % flagColors.length];
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 14, fy); ctx.lineTo(fx + 7, fy + 11); ctx.closePath(); ctx.fill();
    }
  }
  // neighbours behind the stall, larger, names readable; the first
  // neighbour calls out today's bonus in a speech bubble
  NEIGHBOURS.forEach((n, i) => {
    const nx = x + 52 + i * 88, ny = y + 70 + Math.sin(t * 2 + i * 1.7) * 1.6;
    ctx.fillStyle = n.color;
    roundRect(ctx, nx - 15, ny - 8, 30, 30, 8); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(nx - 15, ny + 8, 30, 4);
    ctx.fillStyle = '#f2c48d';
    ctx.beginPath(); ctx.arc(nx, ny - 19, 11.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.arc(nx, ny - 25, 11.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath(); ctx.arc(nx - 3.6, ny - 19, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(nx + 3.6, ny - 19, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    const label = n.name.split(' ')[0];
    ctx.fillText(label, nx - ctx.measureText(label).width / 2, ny + 36);
  });
  // Mira calls out today's bonus; hidden while another panel covers
  // the stall so the bubble is never sliced by a panel edge
  if (state.panel === 'none' || state.panel === 'market') {
    const mira = NEIGHBOURS[0];
    const bubbleText = `Wheat +${Math.round((mira.bonus - 1) * 100)}% today!`;
    ctx.font = 'bold 13px system-ui, sans-serif';
    const bw = ctx.measureText(bubbleText).width + 18;
    const bx = x + 40, by = y - 34;
    ctx.fillStyle = 'rgba(255,255,255,0.97)';
    roundRect(ctx, bx, by, bw, 24, 9); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + 24, by + 24); ctx.lineTo(bx + 32, by + 24); ctx.lineTo(bx + 27, by + 33); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillText(bubbleText, bx + 9, by + 16);
  }
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('Village Market — click to trade', x + 34, y + 130);
}

export function drawGreenhouseAndWell(ctx, state, t) {
  const x = 44, y = 574;
  if (state.upgrades.greenhouse) {
    ctx.fillStyle = 'rgba(190,235,220,0.85)';
    roundRect(ctx, x, y, 210, 84, 8); ctx.fill();
    ctx.strokeStyle = '#5f9e7a'; ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 210, 84);
    ctx.beginPath(); ctx.moveTo(x + 70, y); ctx.lineTo(x + 70, y + 84); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 140, y); ctx.lineTo(x + 140, y + 84); ctx.stroke();
    // two planted benches inside, tomatoes fruiting, snow on the roof
    ctx.fillStyle = '#8a5f3a';
    ctx.fillRect(x + 10, y + 44, 190, 7);
    ctx.fillRect(x + 10, y + 70, 190, 7);
    for (const benchY of [y + 38, y + 64]) {
      for (let i = 0; i < 6; i++) {
        const px2 = x + 24 + i * 34;
        ctx.fillStyle = '#4da33f';
        ctx.beginPath(); ctx.arc(px2, benchY, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e23b2e';
        ctx.beginPath(); ctx.arc(px2 - 3, benchY - 3, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px2 + 4, benchY + 2, 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (seasonOf(state.day).season.id === 'winter') {
      ctx.fillStyle = '#f4f9fc';
      ctx.beginPath(); ctx.ellipse(x + 105, y + 3, 100, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
    }
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#2f6b4a';
    ctx.fillText('Greenhouse', x + 64, y + 20);
  } else {
    // unbuilt greenhouse still reads as a tended plot: timber frame
    // raised, seedling rows inside, price sign on the frame
    ctx.fillStyle = '#a8d97e';
    roundRect(ctx, x, y, 210, 84, 8); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.4;
    ctx.strokeRect(x + 6, y + 10, 198, 68);
    ctx.beginPath(); ctx.moveTo(x + 72, y + 10); ctx.lineTo(x + 72, y + 78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 138, y + 10); ctx.lineTo(x + 138, y + 78); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 6, y + 44); ctx.lineTo(x + 204, y + 44); ctx.stroke();
    ctx.fillStyle = '#8a5f3a';
    ctx.fillRect(x + 12, y + 56, 186, 16);
    ctx.fillStyle = '#57b24a';
    for (let i = 0; i < 9; i++) {
      const sx = x + 22 + i * 21;
      ctx.beginPath(); ctx.ellipse(sx - 3.4, y + 56, 4, 2.6, -0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(sx + 3.4, y + 56, 4, 2.6, 0.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, x + 34, y + 16, 142, 22, 6); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText('Greenhouse — 400c (B)', x + 44, y + 31);
  }
  // well
  const wx = 742, wy = 592;
  ctx.fillStyle = '#9aa5b1';
  roundRect(ctx, wx - 24, wy, 48, 34, 5); ctx.fill();
  ctx.fillStyle = '#5b8fd6';
  ctx.beginPath(); ctx.ellipse(wx, wy + 6, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(wx - 26, wy - 26, 5, 28);
  ctx.fillRect(wx + 21, wy - 26, 5, 28);
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.moveTo(wx - 32, wy - 24); ctx.lineTo(wx, wy - 42); ctx.lineTo(wx + 32, wy - 24); ctx.closePath(); ctx.fill();
  // orchard trees, large and heavy with fruit; bare and snow-capped
  // in winter so the season reads everywhere, not only in the sky
  const seasonId = seasonOf(state.day).season.id;
  for (const [tx, ty, s] of [[724, 250, 1.25], [700, 470, 1], [1240, 560, 1.35], [330, 556, 0.95]]) {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(tx - 5, ty, 10, 30 * s);
    if (seasonId === 'winter') {
      ctx.strokeStyle = '#7a5a3d'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
      for (const [dx, dy] of [[-20, -26], [0, -34], [20, -26], [-12, -18], [12, -18]]) {
        ctx.beginPath(); ctx.moveTo(tx, ty - 6); ctx.lineTo(tx + dx * s, ty + dy * s); ctx.stroke();
      }
      ctx.fillStyle = '#f4f9fc';
      for (const [dx, dy] of [[-20, -27], [0, -35], [20, -27]]) {
        ctx.beginPath(); ctx.ellipse(tx + dx * s, ty + dy * s, 9 * s, 3.6 * s, 0, 0, Math.PI * 2); ctx.fill();
      }
      continue;
    }
    ctx.fillStyle = seasonId === 'autumn' ? '#e07b2e' : '#4da33f';
    ctx.beginPath(); ctx.arc(tx, ty - 14 * s, 27 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 18 * s, ty - 2, 18 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 18 * s, ty - 2, 18 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = seasonId === 'spring' ? '#ffb7d5' : '#e23b2e';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath(); ctx.arc(tx - 18 + (i % 4) * 12, ty - 22 + Math.floor(i / 4) * 14 + (i % 2) * 5, 3.6, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawPondAndQuestBoard(ctx, state, t) {
  // duck pond filling the meadow between field, market and pen
  const px = 838, py = 468;
  ctx.fillStyle = '#7ec8e8';
  ctx.beginPath(); ctx.ellipse(px, py, 96, 40, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a5dcf5';
  ctx.beginPath(); ctx.ellipse(px - 18, py - 8, 58, 22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5b9e4a'; ctx.lineWidth = 3;
  for (const [rx, ry] of [[px - 92, py - 6], [px - 84, py + 14], [px + 88, py - 10], [px + 80, py + 16]]) {
    ctx.beginPath(); ctx.moveTo(rx, ry + 12); ctx.quadraticCurveTo(rx + 3, ry - 6, rx + 7, ry - 14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx + 6, ry + 12); ctx.quadraticCurveTo(rx + 9, ry - 4, rx + 13, ry - 11); ctx.stroke();
  }
  ctx.fillStyle = '#f2c94c';
  for (const [rx, ry] of [[px - 85, py - 16], [px + 95, py - 12]]) {
    ctx.beginPath(); ctx.ellipse(rx, ry, 3.4, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 3; i++) {
    const dx = px - 44 + i * 42 + Math.sin(t * 0.8 + i * 2.2) * 7;
    const dy = py - 6 + (i % 2) * 14 + Math.cos(t * 1.6 + i) * 1.6;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(dx - 10, dy + 6, 12, 3.4, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.ellipse(dx, dy, 12, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(dx + 10, dy - 6, 5.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a03d';
    ctx.beginPath(); ctx.moveTo(dx + 14.6, dy - 6); ctx.lineTo(dx + 20, dy - 4.4); ctx.lineTo(dx + 14.6, dy - 3); ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath(); ctx.arc(dx + 11, dy - 7, 1.3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#2f6b8a';
  ctx.fillText('Duck pond', px + 14, py + 56);
  // village quest board on the path: today's quests readable in-world
  const qx = 716, qy = 516;
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(qx + 8, qy + 52, 7, 26);
  ctx.fillRect(qx + 96, qy + 52, 7, 26);
  ctx.fillStyle = '#fff6e0';
  roundRect(ctx, qx, qy, 112, 56, 6); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.moveTo(qx - 4, qy + 2); ctx.lineTo(qx + 56, qy - 12); ctx.lineTo(qx + 116, qy + 2); ctx.closePath(); ctx.fill();
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('📜 Quests', qx + 10, qy + 17);
  ctx.font = '10.5px system-ui, sans-serif';
  ctx.fillStyle = '#4a2f16';
  const questLines = ['Deliver 3 Wheat → 30c', 'Harvest 4 Tomato → 45c', 'Sell 2 Honey → 60c'];
  questLines.forEach((line, i) => ctx.fillText(line, qx + 9, qy + 32 + i * 11));
  // harvest cart heaped with produce, parked by the path
  const cx0 = 852, cy0 = 548;
  ctx.fillStyle = '#b07d3c';
  roundRect(ctx, cx0, cy0, 92, 30, 5); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#6d4a2f';
  ctx.beginPath(); ctx.arc(cx0 + 18, cy0 + 34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx0 + 74, cy0 + 34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9c9a8';
  ctx.beginPath(); ctx.arc(cx0 + 18, cy0 + 34, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx0 + 74, cy0 + 34, 4, 0, Math.PI * 2); ctx.fill();
  const heap = ['#ef8a1d', '#e23b2e', '#f5d13d', '#7e4fa3', '#9ccc3c'];
  heap.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx0 + 14 + i * 17, cy0 - 3 - (i % 2) * 6, 8.6, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx0 + 92, cy0 + 10); ctx.lineTo(cx0 + 112, cy0 + 2); ctx.stroke();
  // signpost at the path fork
  const sx = 620, sy = 548;
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(sx - 3, sy, 6, 44);
  ctx.fillStyle = '#fff3cd';
  roundRect(ctx, sx - 46, sy + 2, 92, 17, 5); ctx.fill();
  roundRect(ctx, sx - 40, sy + 22, 80, 17, 5); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.6;
  ctx.strokeRect(sx - 46, sy + 2, 92, 17);
  ctx.strokeRect(sx - 40, sy + 22, 80, 17);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('Market ▶', sx - 32, sy + 14);
  ctx.fillText('◀ Terraces', sx - 34, sy + 34);
}

export function drawWeatherFx(ctx, state, t) {
  if (state.weather === 'rain' || state.weather === 'storm') {
    ctx.strokeStyle = 'rgba(90,150,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const x = ((i * 97 + t * 260) % VIEW_W);
      const y = ((i * 61 + t * 420) % VIEW_H);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 13); ctx.stroke();
    }
    if (state.weather === 'storm') {
      ctx.fillStyle = 'rgba(60,70,100,0.16)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    }
  } else if (state.weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 70; i++) {
      const x = ((i * 89 + Math.sin(t + i) * 14 + VIEW_W) % VIEW_W);
      const y = ((i * 53 + t * 46) % VIEW_H);
      ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (state.weather === 'drought') {
    ctx.fillStyle = 'rgba(255,190,60,0.10)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  } else if (state.weather === 'pests') {
    ctx.fillStyle = 'rgba(142,68,173,0.7)';
    for (let i = 0; i < 24; i++) {
      const x = 120 + ((i * 113 + t * 40) % 560);
      const y = 240 + ((i * 47) % 260) + Math.sin(t * 5 + i) * 5;
      ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // dusk tint from time of day
  const dusk = Math.max(0, state.timeOfDay - 0.55) * 0.5;
  if (dusk > 0.02) {
    ctx.fillStyle = `rgba(70,50,120,${dusk.toFixed(3)})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function drawScarecrowAndCrates(ctx, state, t) {
  // scarecrow guarding the terraces
  const sx = 716, sy = 330;
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy - 34); ctx.lineTo(sx, sy + 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 20, sy - 18); ctx.lineTo(sx + 20, sy - 18); ctx.stroke();
  ctx.fillStyle = '#e8b93c';
  ctx.beginPath(); ctx.arc(sx, sy - 42, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.ellipse(sx, sy - 48, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a9e43';
  ctx.fillRect(sx - 11, sy - 34, 22, 24);
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(sx - 3, sy - 43, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(sx + 3, sy - 43, 1.3, 0, Math.PI * 2); ctx.fill();
  // harvest crates and barrels by the market path
  const crateAt = (x, y, color) => {
    ctx.fillStyle = '#b07d3c';
    ctx.fillRect(x, y, 34, 22);
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2;
    ctx.strokeRect(x, y, 34, 22);
    ctx.fillStyle = color;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 8 + i * 9, y + 2, 5, 0, Math.PI * 2); ctx.fill(); }
  };
  crateAt(884, 356, '#e23b2e');
  crateAt(922, 356, '#ef8a1d');
  crateAt(903, 332, '#7e4fa3');
  ctx.fillStyle = '#a5713d';
  roundRect(ctx, 852, 348, 24, 30, 5); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(852, 358); ctx.lineTo(876, 358); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(852, 368); ctx.lineTo(876, 368); ctx.stroke();
}

export function drawWorld(ctx, state, t) {
  drawSkyAndHills(ctx, state, t);
  drawTerraces(ctx, state, t);
  drawTargetHighlight(ctx, state, t);
  drawFarmhouse(ctx, state, t);
  drawScarecrowAndCrates(ctx, state, t);
  drawPondAndQuestBoard(ctx, state, t);
  drawMarketStall(ctx, state, t);
  drawAnimals(ctx, state, t);
  drawGreenhouseAndWell(ctx, state, t);
  drawFarmer(ctx, state, t);
  drawLanternGlow(ctx, state, t);
  drawWeatherFx(ctx, state, t);
}
