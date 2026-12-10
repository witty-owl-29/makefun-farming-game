// World rendering for Sunmeadow Terraces: sky, terraced fields, crops at
// five growth stages, the farmer with swinging tools, animals, market
// buildings and weather effects — all drawn on one warm canvas scene.

import { CROPS, cropStageIndex } from './data-crops.js';
import { ANIMALS, NEIGHBOURS, seasonOf } from './data-world.js';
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

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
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
  const x = 36, y = 66;
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(x, y + 34, 150, 84);
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 38); ctx.lineTo(x + 75, y - 6); ctx.lineTo(x + 160, y + 38); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x + 62, y + 74, 28, 44);
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 16, y + 56, 24, 22);
  ctx.fillRect(x + 108, y + 56, 24, 22);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 16, y + 56, 24, 22);
  ctx.strokeRect(x + 108, y + 56, 24, 22);
  // chimney smoke, animated
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const sy = y - 18 - ((t * 14 + i * 16) % 44);
    ctx.beginPath(); ctx.arc(x + 126 + Math.sin(t + i) * 3, sy, 6 + i * 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(x + 118, y - 14, 16, 22);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('Farmhouse — sleep here', x + 6, y + 134);
}

export function drawCropStage(ctx, cropId, stage, cx, cy, t) {
  const crop = CROPS[cropId];
  if (!crop) return;
  const sway = Math.sin(t * 2 + cx * 0.05) * 1.5;
  if (stage === 0) {
    ctx.fillStyle = '#f5e6b8';
    for (const dx of [-8, 0, 8]) { ctx.beginPath(); ctx.arc(cx + dx, cy + 6, 2.4, 0, Math.PI * 2); ctx.fill(); }
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(cx, cy + 8); ctx.lineTo(cx + sway, cy - 4); ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 5 + sway, cy - 5, 5, 3, -0.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 5 + sway, cy - 5, 5, 3, 0.6, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // leafy bush base for stages 2-4
  ctx.fillStyle = crop.leaf;
  const bushR = stage === 2 ? 11 : 14;
  for (const [dx, dy, r] of [[-8, 2, bushR * 0.7], [8, 2, bushR * 0.7], [0, -3, bushR]]) {
    ctx.beginPath(); ctx.arc(cx + dx + sway * 0.4, cy + dy, r, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 2) return;
  if (stage === 3) {
    ctx.fillStyle = '#fff3f8';
    for (const [dx, dy] of [[-7, -6], [6, -8], [0, -12], [-2, 0]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  // ripe: fruit by kind, big saturated shapes that read at thumbnail size
  ctx.fillStyle = crop.ripe;
  if (crop.fruit === 'big') {
    ctx.beginPath(); ctx.arc(cx - 4, cy + 4, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 8, cy + 6, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(cx - 4, cy + 4, 5.5, 0, Math.PI * 2); ctx.stroke();
  } else if (crop.fruit === 'grain') {
    ctx.strokeStyle = crop.ripe; ctx.lineWidth = 2.6;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath(); ctx.moveTo(cx + dx, cy + 8); ctx.lineTo(cx + dx + sway, cy - 14); ctx.stroke();
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(cx + dx + sway, cy - 16, 3.4, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.fruit === 'flower') {
    ctx.fillStyle = crop.ripe;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 8, cy - 10 + Math.sin(a) * 8, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7a4a1e';
    ctx.beginPath(); ctx.arc(cx, cy - 10, 5.5, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'cluster') {
    for (const [dx, dy] of [[-4, -4], [4, -4], [0, 2], [-3, 6], [4, 6]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 4.2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.fruit === 'root') {
    ctx.beginPath(); ctx.moveTo(cx - 5, cy + 2); ctx.lineTo(cx + 5, cy + 2); ctx.lineTo(cx, cy + 13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 4, cy + 4); ctx.lineTo(cx + 12, cy + 4); ctx.lineTo(cx + 8, cy + 12); ctx.closePath(); ctx.fill();
  } else if (crop.fruit === 'cob') {
    ctx.beginPath(); ctx.ellipse(cx, cy - 2, 5, 11, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 9, cy + 2, 4.4, 9, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'head') {
    ctx.beginPath(); ctx.arc(cx, cy + 3, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,130,50,0.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(cx, cy + 3, 6.5, 0, Math.PI * 2); ctx.stroke();
  } else {
    for (const [dx, dy, r] of [[-7, -2, 5.4], [6, -4, 5.8], [0, 5, 5.2]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.arc(cx + 4, cy - 6, 1.8, 0, Math.PI * 2); ctx.fill();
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
        ctx.fillStyle = season.id === 'winter' ? '#eef4f7' : '#79b84e';
        ctx.fillRect(x + 1, y + 1, TILE_W - 2, TILE_H - 2);
        continue;
      }
      if (!p.tilled) {
        ctx.fillStyle = season.id === 'winter' ? '#f2f7f9' : '#86c957';
        ctx.fillRect(x + 1, y + 1, TILE_W - 2, TILE_H - 2);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (let i = 0; i < 3; i++) ctx.fillRect(x + 8 + i * 16, y + 26, 2, 6);
        continue;
      }
      ctx.fillStyle = p.watered ? '#6d4a2f' : '#8a5f3a';
      roundRect(ctx, x + 1, y + 1, TILE_W - 2, TILE_H - 2, 5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(60,38,18,0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 10 + i * 11);
        ctx.lineTo(x + TILE_W - 6, y + 10 + i * 11);
        ctx.stroke();
      }
      if (p.crop) {
        const stage = cropStageIndex(p.crop, p.age);
        drawCropStage(ctx, p.crop, stage, cx, cy + 4, t + col * 0.3);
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
    const signY = FIELD_Y + open * TILE_H + 10;
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, FIELD_X + 180, signY, 264, 24, 6); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText('🔒 Lower terrace — unlock for 320c (G)', FIELD_X + 192, signY + 16);
  }
  // flower border along the field
  const flowerColors = ['#ff8fab', '#ffd93c', '#ffffff', '#c39bd3'];
  for (let i = 0; i < 28; i++) {
    const fx = FIELD_X - 14 + i * 25;
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath(); ctx.arc(fx, FIELD_Y + GRID_ROWS * TILE_H + 12, 3.4, 0, Math.PI * 2); ctx.fill();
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
  // water droplets while the can swings
  if (f.tool === 'can' && f.swing > 0.15 && f.swing < 0.9) {
    ctx.fillStyle = 'rgba(90,170,240,0.85)';
    for (let i = 0; i < 7; i++) {
      const dx = 18 + i * 4 + Math.sin(t * 9 + i) * 2;
      const dy = 6 + ((t * 60 + i * 7) % 22);
      ctx.beginPath(); ctx.arc(handX + dx, y + dy, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawAnimals(ctx, state, t) {
  const penX = 952, penY = 392, penW = 284, penH = 148;
  ctx.fillStyle = '#a8d97e';
  roundRect(ctx, penX, penY, penW, penH, 10); ctx.fill();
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
  // chickens wandering
  for (let i = 0; i < ANIMALS.chicken.count; i++) {
    const cx = penX + 36 + i * 34 + Math.sin(t * 0.9 + i * 2.1) * 9;
    const cy = penY + 38 + (i % 2) * 22 + Math.cos(t * 1.3 + i) * 3;
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.ellipse(cx, cy, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 8, cy - 6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(cx + 8, cy - 11, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a03d';
    ctx.beginPath(); ctx.moveTo(cx + 12, cy - 6); ctx.lineTo(cx + 17, cy - 4); ctx.lineTo(cx + 12, cy - 3); ctx.fill();
  }
  // cow
  const cowX = penX + 180 + Math.sin(t * 0.5) * 5, cowY = penY + 52;
  ctx.fillStyle = '#f3e9dc';
  roundRect(ctx, cowX - 26, cowY - 14, 52, 28, 9); ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath(); ctx.arc(cowX - 10, cowY - 4, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 12, cowY + 4, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e9dc';
  ctx.beginPath(); ctx.arc(cowX + 32, cowY - 10, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a2b4';
  ctx.beginPath(); ctx.ellipse(cowX + 36, cowY - 4, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(cowX - 20, cowY + 12, 6, 12);
  ctx.fillRect(cowX + 14, cowY + 12, 6, 12);
  // goat
  const goatX = penX + 66 + Math.cos(t * 0.7) * 6, goatY = penY + 108;
  ctx.fillStyle = '#e8e0d0';
  roundRect(ctx, goatX - 17, goatY - 9, 34, 19, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(goatX + 21, goatY - 8, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8a88e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(goatX + 19, goatY - 14, 5, 3.4, 5.6); ctx.stroke();
  ctx.fillStyle = '#b8a88e';
  ctx.fillRect(goatX - 12, goatY + 8, 5, 10);
  ctx.fillRect(goatX + 8, goatY + 8, 5, 10);
  // beehives
  for (let i = 0; i < 2; i++) {
    const hx = penX + 196 + i * 44, hy = penY + 104;
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, hx - 13, hy - 16, 26, 26, 5); ctx.fill();
    ctx.strokeStyle = '#c98d1d'; ctx.lineWidth = 2;
    for (let s = 0; s < 3; s++) { ctx.beginPath(); ctx.moveTo(hx - 13, hy - 8 + s * 7); ctx.lineTo(hx + 13, hy - 8 + s * 7); ctx.stroke(); }
    ctx.fillStyle = '#5b3a1e';
    for (let b = 0; b < 3; b++) {
      ctx.beginPath(); ctx.arc(hx + Math.sin(t * 3 + b * 2 + i) * 14, hy - 22 + Math.cos(t * 4 + b) * 4, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // ready badges
  ctx.font = 'bold 12px system-ui, sans-serif';
  const badges = [['egg', penX + 30, penY + 22], ['milk', penX + 168, penY + 26], ['honey', penX + 196, penY + 76]];
  for (const [good, bx, by] of badges) {
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, bx - 4, by - 12, 52, 17, 8); ctx.fill();
    ctx.fillStyle = '#7a5410';
    ctx.fillText(`${good} ready`, bx + 1, by + 1);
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
  // neighbours behind the stall
  NEIGHBOURS.forEach((n, i) => {
    const nx = x + 52 + i * 88, ny = y + 66 + Math.sin(t * 2 + i * 1.7) * 1.6;
    ctx.fillStyle = n.color;
    roundRect(ctx, nx - 11, ny - 6, 22, 22, 6); ctx.fill();
    ctx.fillStyle = '#f2c48d';
    ctx.beginPath(); ctx.arc(nx, ny - 14, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.arc(nx, ny - 19, 8.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#4a2f16';
    const label = n.name.split(' ')[0];
    ctx.fillText(label, nx - ctx.measureText(label).width / 2, ny - 28);
  });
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
    ctx.fillStyle = '#4da33f';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + 24 + i * 34, y + 62, 11, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#e23b2e';
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + 24 + i * 34, y + 56, 4.4, 0, Math.PI * 2); ctx.fill(); }
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#2f6b4a';
    ctx.fillText('Greenhouse', x + 64, y + 20);
  } else {
    ctx.fillStyle = '#c9b18a';
    roundRect(ctx, x, y, 210, 84, 8); ctx.fill();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#6d4a2f';
    ctx.fillText('Greenhouse plot — 400 coins', x + 18, y + 46);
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
  // trees
  for (const [tx, ty, s] of [[724, 250, 1], [700, 470, 0.8], [1240, 560, 1.1]]) {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(tx - 4, ty, 8, 26 * s);
    ctx.fillStyle = seasonOf(state.day).season.id === 'autumn' ? '#e07b2e' : '#4da33f';
    ctx.beginPath(); ctx.arc(tx, ty - 12 * s, 24 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 16 * s, ty - 2, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 16 * s, ty - 2, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(tx - 12 + i * 8, ty - 14 + (i % 2) * 10, 3, 0, Math.PI * 2); ctx.fill(); }
  }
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
  drawFarmhouse(ctx, state, t);
  drawTerraces(ctx, state, t);
  drawScarecrowAndCrates(ctx, state, t);
  drawMarketStall(ctx, state, t);
  drawAnimals(ctx, state, t);
  drawGreenhouseAndWell(ctx, state, t);
  drawFarmer(ctx, state, t);
  drawWeatherFx(ctx, state, t);
}
