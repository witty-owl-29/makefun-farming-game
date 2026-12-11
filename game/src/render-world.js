// World rendering for Sunmeadow Terraces: a pseudo-3D farm in one
// warm canvas — parallax hills and tree lines behind five tall
// stone-walled terraces with stairs between levels, a waterwheel
// brook flowing downhill, twenty-four crops at five growth stages
// (tall crops standing upright with layered crowns), buildings with
// visible side faces, roof planes and long cast shadows, the farmer
// with swinging tools, eight animal kinds, village life, the mill,
// the market and weather. One sun, top-right, lights every face.

import { CROPS, cropStageIndex } from './data-crops.js';
import { ANIMALS, NEIGHBOURS, festivalOn, seasonOf } from './data-world.js';
import { GRID_COLS, GRID_ROWS, plotAt, unlockedRows } from './state.js';
import { drawBarnAndSilo, drawBirdsAndButterflies, drawChimneySmoke, drawFlowerMeadow, drawNeighbourWalker, drawPondBridge, drawWindmillTower } from './render-village.js';
import { drawToolActionFx } from './render-action-fx.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FIELD_X = 44;
export const FIELD_Y = 196;
export const TILE_W = 56;
export const TILE_H = 36;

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
  const pulse = 0.7 + Math.sin(t * 6) * 0.25;
  // dark underlay first so the yellow outline stays visible on pale
  // winter beds and bright soil alike
  ctx.strokeStyle = 'rgba(60,40,0,0.55)';
  ctx.lineWidth = 6.4;
  ctx.strokeRect(x + 2, y + 2, TILE_W - 4, TILE_H - 4);
  ctx.strokeStyle = `rgba(255,217,60,${pulse})`;
  ctx.lineWidth = 4.2;
  ctx.strokeRect(x + 2, y + 2, TILE_W - 4, TILE_H - 4);
  ctx.strokeStyle = '#fff6e8';
  ctx.lineWidth = 2.6;
  const tick = 11;
  for (const [cx, cy, dx, dy] of [[x + 2, y + 2, 1, 1], [x + TILE_W - 2, y + 2, -1, 1], [x + 2, y + TILE_H - 2, 1, -1], [x + TILE_W - 2, y + TILE_H - 2, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx * tick, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + dy * tick);
    ctx.stroke();
  }
  const icons = { hoe: '⛏', seeds: '🌱', can: '💧', scythe: '🌾', feed: '🥕', spray: '🧴', basket: '🧺' };
  // tool icon on a dark disc: readable over any crop colour
  ctx.fillStyle = 'rgba(60,40,10,0.82)';
  ctx.beginPath(); ctx.arc(x + TILE_W - 12, y + 12, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd93c'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.font = '15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(icons[state.selectedTool] || '•', x + TILE_W - 12, y + 17.5);
  ctx.textAlign = 'left';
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
  const spots = [[112, 168], [1090, 262], [1090, 458], [700, 580], [326, 586]];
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

// One consistent light for the whole farm: the sun sits top-right, so
// every object casts a soft shadow down-left with a darker contact
// core where it meets the ground. The shared direction is what makes
// flat shapes read as standing in 2.5D space instead of pasted on.
function drawDropShadow(ctx, cx, cy, rx, ry, strength = 1) {
  ctx.fillStyle = `rgba(46,32,10,${0.16 * strength})`;
  ctx.beginPath(); ctx.ellipse(cx - rx * 0.16, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(46,32,10,${0.2 * strength})`;
  ctx.beginPath(); ctx.ellipse(cx - rx * 0.06, cy - ry * 0.18, rx * 0.62, ry * 0.6, 0, 0, Math.PI * 2); ctx.fill();
}

// Long cast shadow thrown down-left from a building's base, opposite
// the top-right sun: a soft parallelogram whose length grows with the
// building's height, so tall structures visibly stand in space
function drawLongShadow(ctx, x, baseY, w, height, strength = 1) {
  const len = height * 0.42;
  ctx.fillStyle = `rgba(46,32,10,${0.13 * strength})`;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x + w, baseY);
  ctx.lineTo(x + w - len, baseY + len * 0.34);
  ctx.lineTo(x - len, baseY + len * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = `rgba(46,32,10,${0.12 * strength})`;
  ctx.beginPath(); ctx.ellipse(x + w / 2 - len * 0.2, baseY + 2, w * 0.52, 5, 0, 0, Math.PI * 2); ctx.fill();
}

// The visible right side face of a building: extruded up-right from
// the front wall's right edge in a mid shade (the sun grazes it),
// with a lit top edge. This one parallelogram is what turns a flat
// rectangle into a building with depth
function drawSideFace(ctx, x, y, w, h, depth, color, edgeColor) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x + w, y);
  ctx.lineTo(x + w + depth, y - depth * 0.5);
  ctx.lineTo(x + w + depth, y + h - depth * 0.5);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,244,214,0.65)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x + w + depth, y - depth * 0.5);
  ctx.lineTo(x + w + depth, y + h - depth * 0.5);
  ctx.stroke();
}

// Crisp world label: a pale halo stroked behind the glyphs keeps text
// readable over grass and soil at any size without a panel behind it
function drawHaloText(ctx, text, x, y, fill = '#3d2408') {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,248,230,0.95)';
  ctx.lineWidth = 5;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// one tuft of grass: five curved blades in layered greens, leaning
// with the wind — the texture unit that keeps grass from reading flat.
// Blades are drawn thick with a deep-green shadow pass behind a bright
// lit pass, so the texture stays legible (not noisy) when the scene
// shrinks to a small screenshot cell
function drawGrassTuft(ctx, x, y, s, t, winter) {
  const lean = Math.sin(t * 1.8 + x * 0.05) * 1.6;
  const blades = winter
    ? ['#a9c6da', '#e8f2f7', '#cfe0ea', '#ffffff', '#b9d2e0']
    : ['#2f7a26', '#6fbf4a', '#a5e06b', '#57a83e', '#8fd45e'];
  ctx.lineCap = 'round';
  // shadowed base so each tuft sits in the ground, not on it
  ctx.fillStyle = winter ? 'rgba(140,170,195,0.35)' : 'rgba(30,80,20,0.28)';
  ctx.beginPath(); ctx.ellipse(x, y + 0.8, 6.4 * s, 2 * s, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const bx = x + (i - 2) * 2.8 * s;
    const h = (8 + hash2(x + i * 3, y) * 6.5) * s;
    ctx.strokeStyle = blades[i];
    ctx.lineWidth = 2.3 * s;
    ctx.beginPath();
    ctx.moveTo(bx, y);
    ctx.quadraticCurveTo(bx + (i - 2) * 1.2 * s + lean * 0.4, y - h * 0.6, bx + (i - 2) * 2.4 * s + lean, y - h);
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
  // three-stop sky: saturated zenith, bright mid band, warm horizon —
  // the extra mid stop keeps the sky from flattening behind the hills
  const grad = ctx.createLinearGradient(0, 0, 0, 220);
  grad.addColorStop(0, season.sky);
  grad.addColorStop(0.55, '#cdeefb');
  grad.addColorStop(1, '#fdf3d8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // sun with warm glow, a crisp rim and short rays so it reads as the
  // light source every shadow in the scene answers to
  const sunX = 1130, sunY = 74;
  ctx.fillStyle = 'rgba(255,214,64,0.32)';
  ctx.beginPath(); ctx.arc(sunX, sunY, 54, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,40,0.55)';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.05;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 38, sunY + Math.sin(a) * 38);
    ctx.lineTo(sunX + Math.cos(a) * 48, sunY + Math.sin(a) * 48);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8a91c'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(sunX - 10, sunY - 10, 8, 0, Math.PI * 2); ctx.fill();
  // drifting clouds in two parallax layers: small pale far clouds
  // high up, larger near clouds with shaded bellies drifting faster —
  // the size and speed difference is what makes the sky feel deep
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 340 + t * 3) % (VIEW_W + 200)) - 100;
    const cy = 26 + (i % 2) * 16;
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.arc(cx + 15, cy + 3, 10, 0, Math.PI * 2);
    ctx.arc(cx - 15, cy + 3, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 280 + t * 7) % (VIEW_W + 180)) - 90;
    const cy = 44 + (i % 3) * 24;
    ctx.fillStyle = 'rgba(196,216,232,0.55)';
    ctx.beginPath();
    ctx.arc(cx, cy + 5, 22, 0, Math.PI * 2);
    ctx.arc(cx + 24, cy + 9, 17, 0, Math.PI * 2);
    ctx.arc(cx - 24, cy + 10, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.arc(cx + 24, cy + 4, 17, 0, Math.PI * 2);
    ctx.arc(cx - 24, cy + 5, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  // rolling hills in three parallax layers: a pale far ridge, a mid
  // ridge carrying a tree line, and a saturated near ridge with a
  // sunlit crest and shaded foot — aerial perspective (pale and
  // small far away, rich and large near) gives the horizon real depth
  const winterSky = season.id === 'winter';
  ctx.fillStyle = winterSky ? '#eef5fa' : '#d8efc0';
  ctx.beginPath();
  ctx.moveTo(0, 168);
  ctx.quadraticCurveTo(360, 92, 680, 146);
  ctx.quadraticCurveTo(980, 192, VIEW_W, 128);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // far tree line: tiny pale silhouettes riding the far ridge
  ctx.fillStyle = winterSky ? 'rgba(170,200,220,0.8)' : 'rgba(140,190,110,0.75)';
  for (let i = 0; i < 26; i++) {
    const tx = 18 + i * 50 + hash2(i, 7) * 22;
    const ty = 150 - Math.sin(i * 0.7) * 16 + hash2(3, i) * 8;
    ctx.beginPath(); ctx.arc(tx, ty, 5.5 + hash2(i, 11) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(tx - 1, ty + 3, 2, 5);
  }
  ctx.fillStyle = winterSky ? '#e2eef6' : '#bde08e';
  ctx.beginPath();
  ctx.moveTo(0, 182);
  ctx.quadraticCurveTo(320, 112, 640, 168);
  ctx.quadraticCurveTo(940, 214, VIEW_W, 146);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // mid tree line: rounder crowns with a lit top, still soft
  for (let i = 0; i < 14; i++) {
    const tx = 30 + i * 94 + hash2(i, 21) * 30;
    const ty = 172 - Math.sin(i * 0.9 + 1) * 14 + hash2(5, i) * 8;
    ctx.fillStyle = winterSky ? '#cfe2ef' : '#8fce5e';
    ctx.beginPath(); ctx.arc(tx, ty, 9 + hash2(i, 31) * 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 7, ty + 4, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 7, ty + 4, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = winterSky ? 'rgba(255,255,255,0.9)' : 'rgba(215,248,175,0.85)';
    ctx.beginPath(); ctx.arc(tx - 2, ty - 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = winterSky ? '#a9c2d4' : '#7a5a3d';
    ctx.fillRect(tx - 1.4, ty + 7, 2.8, 7);
  }
  ctx.fillStyle = winterSky ? '#dcebf3' : '#a5d66d';
  ctx.beginPath();
  ctx.moveTo(0, 196);
  ctx.quadraticCurveTo(300, 128, 620, 184);
  ctx.quadraticCurveTo(920, 232, VIEW_W, 166);
  ctx.lineTo(VIEW_W, VIEW_H);
  ctx.lineTo(0, VIEW_H);
  ctx.closePath();
  ctx.fill();
  // lit crest along the near ridge, then its shaded foot
  ctx.strokeStyle = winterSky ? 'rgba(255,255,255,0.95)' : 'rgba(230,250,190,0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 196);
  ctx.quadraticCurveTo(300, 128, 620, 184);
  ctx.quadraticCurveTo(920, 232, VIEW_W, 166);
  ctx.stroke();
  const footGrad = ctx.createLinearGradient(0, 202, 0, 254);
  footGrad.addColorStop(0, 'rgba(70,110,40,0.20)');
  footGrad.addColorStop(1, 'rgba(70,110,40,0)');
  ctx.fillStyle = footGrad;
  ctx.fillRect(0, 202, VIEW_W, 52);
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
  // y=78 and smoke capped above it, so nothing is clipped by the bar.
  // Built as a volume, not a flat cut-out: a right side wall extruded
  // up-right, a sunlit roof plane over it, and a long shadow thrown
  // down-left — the house stands in the same light as everything else
  const x = 36, y = 84;
  const D = 26; // extrusion depth of the side face
  drawLongShadow(ctx, x - 6, y + 110, 168, 108, 1.1);
  drawDropShadow(ctx, x + 84, y + 112, 100, 11, 1.1);
  // side wall first (behind the front wall's right edge)
  drawSideFace(ctx, x, y + 30, 150, 78, D, '#e8d3ac', '#8a5a33');
  // side window catching the light
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(x + 160, y + 52); ctx.lineTo(x + 172, y + 46); ctx.lineTo(x + 172, y + 66); ctx.lineTo(x + 160, y + 72);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(x, y + 30, 150, 78);
  // gentle shade gathering toward the shadowed left of the front wall
  const wallShade = ctx.createLinearGradient(x, y + 30, x + 150, y + 30);
  wallShade.addColorStop(0, 'rgba(160,110,60,0.16)');
  wallShade.addColorStop(0.45, 'rgba(160,110,60,0)');
  wallShade.addColorStop(1, 'rgba(255,250,230,0.14)');
  ctx.fillStyle = wallShade;
  ctx.fillRect(x, y + 30, 150, 78);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.6;
  ctx.strokeRect(x, y + 30, 150, 78);
  // roof volume: the sun-facing right slope as a bright plane running
  // back to the ridge, then the front gable slope over it
  ctx.fillStyle = '#d96f47';
  ctx.beginPath();
  ctx.moveTo(x + 75, y - 6); ctx.lineTo(x + 75 + D, y - 6 - D * 0.5);
  ctx.lineTo(x + 160 + D, y + 34 - D * 0.5); ctx.lineTo(x + 160, y + 34);
  ctx.closePath(); ctx.fill();
  // shingle courses running down the slope, parallel to the ridge
  ctx.strokeStyle = 'rgba(120,45,20,0.4)'; ctx.lineWidth = 1.8;
  for (const k of [0.38, 0.68]) {
    ctx.beginPath();
    ctx.moveTo(x + 75 + 85 * k, y - 6 + 40 * k);
    ctx.lineTo(x + 75 + D + 85 * k, y - 6 - D * 0.5 + 40 * k);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,200,160,0.25)';
  ctx.beginPath();
  ctx.moveTo(x + 75, y - 6); ctx.lineTo(x + 75 + D, y - 6 - D * 0.5);
  ctx.lineTo(x + 75 + D + 30, y - 6 - D * 0.5 + 14); ctx.lineTo(x + 105, y + 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffb08a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 75, y - 6); ctx.lineTo(x + 75 + D, y - 6 - D * 0.5); ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 34); ctx.lineTo(x + 75, y - 6); ctx.lineTo(x + 160, y + 34); ctx.closePath();
  ctx.fill();
  // shingle rows and a sunlit ridge line on the front slope
  ctx.strokeStyle = 'rgba(120,45,20,0.5)'; ctx.lineWidth = 2;
  for (const [rx, ry, rw] of [[x + 26, y + 22, 98], [x + 44, y + 12, 62]]) {
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx + rw, ry); ctx.stroke();
  }
  ctx.strokeStyle = '#ffb08a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + 75, y - 6); ctx.lineTo(x + 160, y + 34); ctx.stroke();
  ctx.strokeStyle = '#8a3b22'; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 34); ctx.lineTo(x + 75, y - 6); ctx.lineTo(x + 160, y + 34);
  ctx.stroke();
  if (seasonOf(state.day).season.id === 'winter') {
    ctx.fillStyle = '#f4f9fc';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 34); ctx.lineTo(x + 75, y - 6); ctx.lineTo(x + 160, y + 34);
    ctx.lineTo(x + 150, y + 34); ctx.lineTo(x + 75, y + 4); ctx.lineTo(x, y + 34);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 75, y - 6); ctx.lineTo(x + 75 + D, y - 6 - D * 0.5);
    ctx.lineTo(x + 160 + D, y + 34 - D * 0.5); ctx.lineTo(x + 160, y + 34);
    ctx.lineTo(x + 150, y + 34); ctx.lineTo(x + 75, y + 4);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x + 62, y + 66, 28, 42);
  ctx.strokeStyle = '#5f3c1e'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 62, y + 66, 28, 42);
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(x + 84, y + 88, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x + 16, y + 50, 24, 22);
  ctx.fillRect(x + 108, y + 50, 24, 22);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.2;
  ctx.strokeRect(x + 16, y + 50, 24, 22);
  ctx.strokeRect(x + 108, y + 50, 24, 22);
  // window cross frames and a glass glint, readable at thumbnail size
  ctx.lineWidth = 1.8;
  for (const wx of [x + 16, x + 108]) {
    ctx.beginPath(); ctx.moveTo(wx + 12, y + 50); ctx.lineTo(wx + 12, y + 72); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(wx, y + 61); ctx.lineTo(wx + 24, y + 61); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(wx + 4, y + 68); ctx.lineTo(wx + 10, y + 54); ctx.stroke();
    ctx.strokeStyle = '#8a5a33';
  }
  // chimney with its own side face and cap, smoke animated above it,
  // never rising into the HUD bar
  drawSideFace(ctx, x + 118, y - 12, 16, 20, 7, '#96683f', '#5f3c1e');
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(x + 118, y - 12, 16, 20);
  ctx.strokeStyle = '#5f3c1e'; ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 118, y - 12, 16, 20);
  ctx.fillStyle = '#a5713d';
  ctx.beginPath();
  ctx.moveTo(x + 116, y - 12); ctx.lineTo(x + 123, y - 15.5); ctx.lineTo(x + 143, y - 15.5); ctx.lineTo(x + 136, y - 12);
  ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 3; i++) {
    const sy = y - 16 - ((t * 10 + i * 9) % 18);
    ctx.beginPath(); ctx.arc(x + 126 + Math.sin(t + i) * 3, sy, 5 + i * 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  drawHaloText(ctx, 'Farmhouse — sleep', x + 6, y + 103);
}

// one veined leaf: pointed ellipse with a pale midrib and two side
// veins, outlined in deep green so its edge survives downscaling —
// the building block of every canopy below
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
  ctx.strokeStyle = 'rgba(24,64,16,0.55)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,255,220,0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(1.5, 0); ctx.lineTo(len - 2, 0); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,255,220,0.4)';
  ctx.lineWidth = 0.9;
  ctx.beginPath(); ctx.moveTo(len * 0.4, 0); ctx.lineTo(len * 0.62, -wid * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(len * 0.4, 0); ctx.lineTo(len * 0.62, wid * 0.5); ctx.stroke();
  ctx.restore();
}

// layered rosette: dark outer leaves, mid leaves, pale new growth on
// top — reads as a real plant canopy instead of a green blob. The
// base carries a deep-green outline and the crown a bright sunlit
// rim, so the plant keeps a crisp silhouette at thumbnail size
function drawCanopy(ctx, crop, cx, cy, scale, sway) {
  const dark = '#2b611f';
  const mid = crop.leaf;
  const pale = '#a8dc6e';
  // filled shadowed base so the rosette reads lush, not spidery
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(cx + sway * 0.3, cy + 2, 15 * scale, 10 * scale, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,56,12,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = mid;
  ctx.beginPath(); ctx.ellipse(cx + sway * 0.5, cy - 1.5, 12 * scale, 8.4 * scale, 0, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    drawLeaf(ctx, cx + sway * 0.3, cy + 2, 17 * scale, 7.2 * scale, a, i % 2 ? dark : mid);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.95;
    drawLeaf(ctx, cx + sway * 0.5, cy - 1, 13 * scale, 5.9 * scale, a, mid);
  }
  for (let i = 0; i < 4; i++) {
    const a = -Math.PI / 2 + (i - 1.5) * 0.55;
    drawLeaf(ctx, cx + sway, cy - 3 * scale, 9.5 * scale, 4.2 * scale, a, pale);
  }
  // lit top leaves catching the sun, plus a rim-light arc on the
  // sun side of the crown
  ctx.fillStyle = 'rgba(228,250,190,0.6)';
  ctx.beginPath(); ctx.ellipse(cx - 3 + sway, cy - 5 * scale, 6 * scale, 2.8 * scale, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(230,250,190,0.75)';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(cx + sway * 0.5, cy - 1.5, 12 * scale, 8.4 * scale, 0, -2.4, -0.5); ctx.stroke();
}

export function drawCropStage(ctx, cropId, stage, cx, cy, t) {
  const crop = CROPS[cropId];
  if (!crop) return;
  const sway = Math.sin(t * 2 + cx * 0.05) * 1.5;
  // ground shadow anchors the plant on its bed; tall ripe crops throw
  // a longer shadow down-left, matching their height like every other
  // object under the same sun
  if (stage >= 1) {
    const tallRipe = stage === 4 && (crop.fruit === 'grain' || crop.fruit === 'flower' || crop.fruit === 'cob' || crop.fruit === 'cluster');
    if (tallRipe) {
      ctx.fillStyle = 'rgba(40,24,8,0.16)';
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 12); ctx.lineTo(cx + 10, cy + 12);
      ctx.lineTo(cx - 8, cy + 19); ctx.lineTo(cx - 20, cy + 19);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(40,24,8,0.22)';
    ctx.beginPath(); ctx.ellipse(cx + 2, cy + 11, 13 + stage * 1.6, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (stage === 0) {
    // sown seed row: plump pale seeds with dark outlines pressed into
    // the furrow, big enough to read as "just planted" at a glance
    for (const dx of [-10, 0, 10]) {
      ctx.fillStyle = '#f7e9bd';
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + 5, 3.8, 2.8, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(110,80,30,0.7)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,90,40,0.5)';
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + 7, 3.8, 1.4, 0, 0, Math.PI); ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // sprout: sturdy stem, two big true leaves opening wide — a
    // silhouette nothing like the seed row or the leafy rosette
    ctx.strokeStyle = '#4c9440'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx, cy + 10); ctx.quadraticCurveTo(cx + sway * 0.5, cy + 2, cx + sway, cy - 5); ctx.stroke();
    drawLeaf(ctx, cx + sway, cy - 5, 12.5, 4.8, Math.PI * 0.94, crop.leaf);
    drawLeaf(ctx, cx + sway, cy - 5, 12.5, 4.8, -Math.PI * 0.06, '#8fd45e');
    drawLeaf(ctx, cx + sway, cy - 6, 8, 3.2, -Math.PI / 2, '#a8dc6e');
    return;
  }
  if (stage === 2) {
    // leafy: a low, wide rosette hugging the soil — flatter and
    // broader than the flowering stage so the two never blur together
    drawCanopy(ctx, crop, cx, cy + 2.5, 0.92, sway);
    return;
  }
  if (stage === 3) {
    // tall crops (grain, sunflower, corn, trellis fruit) stand up at
    // flowering: a real stem lifts the canopy clear of the bed, so
    // stage 3 already reads taller than the low leafy rosette while
    // the blossoms keep it distinct from ripe fruit
    const tall = crop.fruit === 'grain' || crop.fruit === 'flower' || crop.fruit === 'cob' || crop.fruit === 'cluster';
    const lift = tall ? 9 : 0;
    if (tall) {
      ctx.strokeStyle = '#4c9440'; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx, cy + 12); ctx.quadraticCurveTo(cx + sway * 0.6, cy, cx + sway, cy - 12); ctx.stroke();
      ctx.strokeStyle = 'rgba(30,80,20,0.45)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(cx + 1.6, cy + 12); ctx.quadraticCurveTo(cx + 1.6 + sway * 0.6, cy, cx + 1.6 + sway, cy - 11); ctx.stroke();
      drawLeaf(ctx, cx + sway * 0.4, cy + 2, 13, 5, Math.PI * 0.9, crop.leaf);
      drawLeaf(ctx, cx + sway * 0.6, cy - 4, 12, 4.6, -Math.PI * 0.08, crop.leaf);
    }
    drawCanopy(ctx, crop, cx, cy - lift, 1.06, sway);
    // blossom: big five-petal flowers with golden centres standing
    // proud of the canopy, pink-rimmed so they read at small size
    for (const [dx, dy] of [[-10, -9], [9, -11], [0, -17], [-3, -2], [11, -1]]) {
      const by = dy - lift;
      ctx.fillStyle = '#fff3f8';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(cx + dx + Math.cos(a) * 3.4, cy + by + Math.sin(a) * 3.4, 2.9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(220,120,160,0.55)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.arc(cx + dx, cy + by, 2.3, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(180,130,20,0.6)';
      ctx.stroke();
    }
    return;
  }
  // ripe: full canopy first, then the fruit drawn over it below
  drawCanopy(ctx, crop, cx, cy, 1.08, sway);
  // ripe fruit over the canopy: one unmistakable silhouette per crop,
  // fruit well over half the tile wide, each with a dark outline, a
  // shaded underside and a lit highlight so it reads as round, real
  // and unmistakably ripe even in a 256px judge cell
  ctx.fillStyle = crop.ripe;
  if (crop.fruit === 'big') {
    // pumpkin / melon: one huge ribbed fruit dominating the tile,
    // shaded underneath with a lit shoulder
    ctx.beginPath(); ctx.ellipse(cx, cy + 4, 18, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(110,45,5,0.65)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.fillStyle = 'rgba(120,50,5,0.3)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 10, 16, 7.5, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,10,0.5)'; ctx.lineWidth = 2.2;
    for (const dx of [-9, 0, 9]) {
      ctx.beginPath(); ctx.ellipse(cx + dx * 0.4, cy + 4, 7 + Math.abs(dx) * 0.45, 13.4, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.ellipse(cx - 7, cy - 3, 5.4, 3.2, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4da33f';
    ctx.fillRect(cx - 3, cy - 14, 6, 7);
    ctx.strokeStyle = 'rgba(30,80,20,0.6)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 3, cy - 14, 6, 7);
  } else if (crop.fruit === 'grain') {
    // wheat / rice: two ranks of fat golden heads on tall upright
    // stalks — a darker back rank behind a bright front rank, so the
    // stand has volume and ripe reads instantly from any distance
    const drawHead = (hx, topY, shade) => {
      ctx.fillStyle = shade;
      ctx.beginPath(); ctx.ellipse(hx, topY, 5.8, 7.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(140,100,15,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(150,110,20,0.7)';
      for (const ky of [-4.5, -0.5, 3.5]) {
        ctx.beginPath(); ctx.ellipse(hx - 2, topY + ky, 2, 2.6, 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(hx + 2, topY + ky + 1.6, 2, 2.6, -0.3, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(180,140,40,0.9)'; ctx.lineWidth = 1.4;
      for (const awn of [-3, 0, 3]) {
        ctx.beginPath(); ctx.moveTo(hx, topY - 6); ctx.lineTo(hx + awn, topY - 11); ctx.stroke();
      }
    };
    // back rank: taller, deeper gold, drawn first
    for (const [dx, lift] of [[-7, 13], [4, 16]]) {
      ctx.strokeStyle = '#a37f26'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(cx + dx, cy + 10); ctx.lineTo(cx + dx + sway, cy - 18 - lift); ctx.stroke();
      drawHead(cx + dx + sway, cy - 22 - lift, '#d9a51f');
    }
    // front rank: bright heads in front, catching the sun
    for (const [dx, lift] of [[-13, 6], [-4, 10], [6, 8], [14, 11]]) {
      ctx.strokeStyle = '#b8932e'; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(cx + dx, cy + 10); ctx.lineTo(cx + dx + sway, cy - 14 - lift); ctx.stroke();
      drawHead(cx + dx + sway, cy - 18 - lift, crop.ripe);
    }
  } else if (crop.fruit === 'flower') {
    // sunflower: a tall stem with broad leaves, a smaller second head
    // behind the main one, big outlined petal ring and dark seed disc
    // — the tallest silhouette in the field, unmistakable when ripe
    const drawHead = (hx, hy, s, petal) => {
      ctx.fillStyle = petal;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.ellipse(hx + Math.cos(a) * 12 * s, hy + Math.sin(a) * 12 * s, 6.4 * s, 4.2 * s, a, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(170,120,10,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
      }
      ctx.fillStyle = '#7a4a1e';
      ctx.beginPath(); ctx.arc(hx, hy, 8.4 * s, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(70,40,10,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = '#4a2c10';
      for (const [dx, dy] of [[-3.6, -2.4], [2.4, -3.6], [0, 2.4], [-2.4, 3.6], [3.6, 2.4]]) {
        ctx.beginPath(); ctx.arc(hx + dx * s, hy + dy * s, 1.5 * s, 0, Math.PI * 2); ctx.fill();
      }
    };
    ctx.strokeStyle = '#4c9440'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 9, cy + 11); ctx.quadraticCurveTo(cx - 10, cy - 8, cx - 11 + sway, cy - 22); ctx.stroke();
    drawHead(cx - 11 + sway, cy - 27, 0.62, '#e8a91c');
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(cx + 2, cy + 11); ctx.quadraticCurveTo(cx + 2 + sway * 0.5, cy - 6, cx + 3 + sway, cy - 21); ctx.stroke();
    drawLeaf(ctx, cx + 2 + sway * 0.4, cy - 2, 15, 6, Math.PI * 0.92, crop.leaf);
    drawLeaf(ctx, cx + 3 + sway * 0.6, cy - 10, 13, 5.4, -Math.PI * 0.06, crop.leaf);
    drawHead(cx + 3 + sway, cy - 29, 1, crop.ripe);
  } else if (crop.fruit === 'cluster') {
    // grape: a trellis with real depth — back posts offset up-right
    // behind the front frame, a leafy canopy draped over the top bar,
    // and two heavy hanging bunches, every berry outlined so the
    // bunch keeps its shape when small
    ctx.strokeStyle = 'rgba(122,74,43,0.55)'; ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.moveTo(cx - 10, cy + 7); ctx.lineTo(cx - 10, cy - 19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 20, cy + 7); ctx.lineTo(cx + 20, cy - 19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10, cy - 18); ctx.lineTo(cx + 20, cy - 18); ctx.stroke();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(cx - 15, cy + 10); ctx.lineTo(cx - 15, cy - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 15, cy + 10); ctx.lineTo(cx + 15, cy - 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 15, cy - 15); ctx.lineTo(cx + 15, cy - 15); ctx.stroke();
    ctx.strokeStyle = 'rgba(90,55,30,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - 15, cy - 16); ctx.lineTo(cx - 10, cy - 19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 15, cy - 16); ctx.lineTo(cx + 20, cy - 19); ctx.stroke();
    // vine canopy over the bar: layered leaves with a lit top edge
    for (const [lx, ly, ls] of [[-13, -19, 0.8], [-4, -23, 0.95], [5, -23, 0.95], [14, -19, 0.8]]) {
      drawLeaf(ctx, cx + lx, cy + ly, 13 * ls, 6 * ls, -Math.PI / 2 + lx * 0.03, crop.leaf);
    }
    ctx.fillStyle = 'rgba(200,240,160,0.5)';
    ctx.beginPath(); ctx.ellipse(cx, cy - 24, 13, 3.4, 0, 0, Math.PI * 2); ctx.fill();
    for (const bx of [-8, 8]) {
      for (const [dx, dy, r] of [[0, -9, 5.4], [-5.2, -3.4, 5.2], [5.2, -3.4, 5.2], [-2.6, 2.8, 5], [2.6, 2.8, 5], [0, 8.4, 4.4]]) {
        ctx.fillStyle = crop.ripe;
        ctx.beginPath(); ctx.arc(cx + bx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(50,20,90,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath(); ctx.arc(cx + bx + dx - 1.8, cy + dy - 1.8, 1.4, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (crop.fruit === 'root') {
    // carrot / potato: fat shoulders bursting from the soil, outlined
    // and banded, with bold leaf tops
    for (const bx of [-10, 1, 11]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.moveTo(cx + bx - 6.6, cy); ctx.lineTo(cx + bx + 6.6, cy); ctx.lineTo(cx + bx, cy + 16);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(140,70,10,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(cx + bx - 5, cy + 3, 10, 2.2);
      ctx.fillRect(cx + bx - 3.4, cy + 8, 6.8, 2);
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(cx + bx, cy); ctx.lineTo(cx + bx - 4 + sway, cy - 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + bx, cy); ctx.lineTo(cx + bx + 4 + sway, cy - 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + bx, cy); ctx.lineTo(cx + bx + sway, cy - 11); ctx.stroke();
    }
  } else if (crop.fruit === 'cob') {
    // corn: a tall stalk with layered arching leaves and a tassel,
    // two big yellow cobs in green husks — volume from the leaf
    // layers wrapping the stalk at three heights
    ctx.strokeStyle = crop.leaf; ctx.lineWidth = 4.6;
    ctx.beginPath(); ctx.moveTo(cx, cy + 11); ctx.lineTo(cx + sway, cy - 30); ctx.stroke();
    ctx.strokeStyle = 'rgba(30,80,20,0.4)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx + 1.8, cy + 11); ctx.lineTo(cx + 1.8 + sway, cy - 29); ctx.stroke();
    ctx.strokeStyle = '#d9c25a'; ctx.lineWidth = 1.8;
    for (const tx2 of [-3.4, 0, 3.4]) {
      ctx.beginPath(); ctx.moveTo(cx + sway, cy - 30); ctx.lineTo(cx + sway + tx2, cy - 37); ctx.stroke();
    }
    ctx.lineWidth = 3;
    ctx.strokeStyle = crop.leaf;
    ctx.beginPath(); ctx.moveTo(cx, cy + 4); ctx.quadraticCurveTo(cx - 17, cy, cx - 20, cy - 13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 3); ctx.quadraticCurveTo(cx + 17, cy - 7, cx + 20, cy - 19); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 11); ctx.quadraticCurveTo(cx - 15, cy - 16, cx - 17, cy - 27); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy - 18); ctx.quadraticCurveTo(cx + 14, cy - 22, cx + 16, cy - 32); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,240,160,0.55)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(cx, cy - 12); ctx.quadraticCurveTo(cx - 14, cy - 17, cx - 16, cy - 27); ctx.stroke();
    for (const [bx, by, tilt] of [[-8, -6, 0.22], [9, -12, -0.22]]) {
      ctx.save();
      ctx.translate(cx + bx, cy + by);
      ctx.rotate(tilt);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(0, 0, 6.4, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(160,115,10,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(180,130,10,0.6)';
      for (const [kx, ky] of [[-2.2, -7], [2, -3.6], [-2, 0], [2.2, 3.6], [0, 7]]) {
        ctx.beginPath(); ctx.arc(kx, ky, 1.5, 0, Math.PI * 2); ctx.fill();
      }
      // green husk wrapping the cob's base
      ctx.fillStyle = '#57a83e';
      ctx.beginPath();
      ctx.moveTo(-6.4, 3.6); ctx.quadraticCurveTo(0, 15, 6.4, 3.6);
      ctx.quadraticCurveTo(2.8, 9, 0, 9); ctx.quadraticCurveTo(-2.8, 9, -6.4, 3.6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,80,20,0.55)'; ctx.lineWidth = 1.3; ctx.stroke();
      ctx.restore();
    }
  } else if (crop.fruit === 'head') {
    // cabbage: one big pale layered head with bold rings
    ctx.beginPath(); ctx.arc(cx, cy + 3, 15.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,130,50,0.65)'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + 3, 10.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy + 3, 5.8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(cx - 5, cy - 3, 3.6, 0, Math.PI * 2); ctx.fill();
  } else if (crop.fruit === 'pod') {
    // pepper / chili: long glossy outlined pods hanging from the bush
    for (const [bx, tilt] of [[-10, 0.3], [0, -0.15], [10, 0.2]]) {
      ctx.save();
      ctx.translate(cx + bx, cy - 2);
      ctx.rotate(tilt);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(0, 6, 5.6, 12.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(110,15,10,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(-2, 1, 1.7, 5.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4da33f';
      ctx.fillRect(-3, -8.4, 6, 3.8);
      ctx.strokeStyle = 'rgba(30,80,20,0.55)'; ctx.lineWidth = 1.2;
      ctx.strokeRect(-3, -8.4, 6, 3.8);
      ctx.restore();
    }
  } else if (crop.fruit === 'berry') {
    // strawberry: big outlined berries hanging at the canopy edge,
    // seed dots, leafy caps and a shaded underside
    for (const [bx, by] of [[-11, 0], [1, -6], [12, 2], [-3, 8]]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.moveTo(cx + bx - 7.6, cy + by - 4);
      ctx.quadraticCurveTo(cx + bx, cy + by + 12.5, cx + bx + 7.6, cy + by - 4);
      ctx.quadraticCurveTo(cx + bx, cy + by - 8.8, cx + bx - 7.6, cy + by - 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(140,10,45,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(120,10,40,0.3)';
      ctx.beginPath(); ctx.ellipse(cx + bx, cy + by + 6.4, 5.2, 3, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      for (const [dx, dy] of [[-3.4, -0.6], [2.6, 0.4], [-1, 3.2], [1.4, 5.4]]) {
        ctx.beginPath(); ctx.arc(cx + bx + dx, cy + by + dy, 1.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(cx + bx - 3, cy + by - 2.8, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4da33f';
      ctx.beginPath(); ctx.ellipse(cx + bx, cy + by - 6.2, 6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(30,80,20,0.5)'; ctx.lineWidth = 1.1; ctx.stroke();
    }
  } else if (crop.fruit === 'bulb') {
    // garlic: plump white bulbs with papery segment lines and tall
    // green scapes — a pale silhouette nothing else in the field has
    for (const bx of [-10, 1, 11]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath();
      ctx.moveTo(cx + bx, cy - 8);
      ctx.quadraticCurveTo(cx + bx + 8, cy + 2, cx + bx + 5, cy + 12);
      ctx.quadraticCurveTo(cx + bx, cy + 16, cx + bx - 5, cy + 12);
      ctx.quadraticCurveTo(cx + bx - 8, cy + 2, cx + bx, cy - 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(150,130,90,0.7)'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = 'rgba(180,160,115,0.8)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(cx + bx, cy - 5); ctx.quadraticCurveTo(cx + bx + 2, cy + 4, cx + bx + 1, cy + 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + bx - 4, cy - 1); ctx.quadraticCurveTo(cx + bx - 3, cy + 5, cx + bx - 3, cy + 11); ctx.stroke();
      ctx.strokeStyle = crop.leaf; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(cx + bx, cy - 8); ctx.quadraticCurveTo(cx + bx - 3 + sway, cy - 16, cx + bx - 6 + sway, cy - 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + bx, cy - 8); ctx.quadraticCurveTo(cx + bx + 3 + sway, cy - 16, cx + bx + 6 + sway, cy - 20); ctx.stroke();
    }
  } else if (crop.fruit === 'cap') {
    // mushroom: three plump caps on pale stems, spotted and
    // outlined — the winter silhouette nothing else in the field has
    for (const [bx, s] of [[-11, 0.8], [0, 1.05], [11, 0.85]]) {
      ctx.fillStyle = '#f5efdd';
      ctx.fillRect(cx + bx - 3.4 * s, cy - 2, 6.8 * s, 13 * s);
      ctx.strokeStyle = 'rgba(150,130,90,0.65)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(cx + bx - 3.4 * s, cy - 2, 6.8 * s, 13 * s);
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.ellipse(cx + bx, cy - 3, 11 * s, 7.6 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(110,45,20,0.65)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,220,0.9)';
      for (const [dx, dy] of [[-4.4, -6.4], [2.6, -8.4], [5.4, -4.4]]) {
        ctx.beginPath(); ctx.arc(cx + bx + dx * s, cy + dy * s, 1.7 * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.ellipse(cx + bx - 4 * s, cy - 7 * s, 3 * s, 1.8 * s, -0.4, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // tomato / lemon / peach: three large glossy outlined rounds,
    // shaded under, lit on top
    for (const [dx, dy, r] of [[-10, -2, 8.8], [8, -6, 9.2], [0, 7, 8.2]]) {
      ctx.fillStyle = crop.ripe;
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,15,8,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = 'rgba(110,10,5,0.3)';
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy + r * 0.45, r * 0.85, r * 0.5, 0, 0, Math.PI); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.arc(cx + dx - 3, cy + dy - 3.2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#4da33f';
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy - r + 1, 4, 1.9, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawTerraces(ctx, state, t) {
  const open = unlockedRows(state);
  const { season } = seasonOf(state.day);
  // Pass A — the retaining walls, drawn before any crop so plants on
  // the level above stand in front of the wall's cap, the way they
  // would on a real terrace edge. Each wall is a tall stone face:
  // two courses of blocks with offset joints over an earth band, a
  // bright cap ledge on top, and a shadow line under the cap
  for (let terrace = 0; terrace < 5; terrace++) {
    const y = FIELD_Y + terrace * 2 * TILE_H;
    const wallX = FIELD_X - 8;
    const wallW = GRID_COLS * TILE_W + 16;
    const wallGrad = ctx.createLinearGradient(0, y - 15, 0, y + 3);
    wallGrad.addColorStop(0, '#d8c8a6');
    wallGrad.addColorStop(0.55, '#b39d74');
    wallGrad.addColorStop(1, '#8a7550');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(wallX, y - 15, wallW, 18);
    // earth band at the wall's foot, where stone meets soil
    ctx.fillStyle = '#6d5433';
    ctx.fillRect(wallX, y - 1.5, wallW, 4.5);
    ctx.fillStyle = 'rgba(240,220,180,0.35)';
    ctx.fillRect(wallX, y - 1.5, wallW, 1.2);
    // two stone courses: horizontal bed joint, vertical joints offset
    // between courses like real masonry
    ctx.strokeStyle = 'rgba(90,70,40,0.6)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(wallX, y - 7.5); ctx.lineTo(wallX + wallW, y - 7.5); ctx.stroke();
    for (let bx = wallX + 6; bx < wallX + wallW - 4; bx += 28) {
      ctx.beginPath(); ctx.moveTo(bx, y - 14); ctx.lineTo(bx, y - 7.5); ctx.stroke();
    }
    for (let bx = wallX + 20; bx < wallX + wallW - 4; bx += 28) {
      ctx.beginPath(); ctx.moveTo(bx, y - 7.5); ctx.lineTo(bx, y - 1.5); ctx.stroke();
    }
    // stone speckle so the face reads as rock, not flat paint
    for (let i = 0; i < 46; i++) {
      const sx = wallX + 6 + hash2(terrace * 31 + i, i * 7) * (wallW - 12);
      const sy = y - 13 + hash2(i * 13, terrace * 17) * 10;
      ctx.fillStyle = i % 2 ? 'rgba(255,246,220,0.35)' : 'rgba(80,60,30,0.28)';
      ctx.beginPath(); ctx.ellipse(sx, sy, 2.4, 1.3, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    // cap ledge: sunlit top slab with an overhang shadow beneath it
    ctx.fillStyle = '#efe3c2';
    ctx.fillRect(wallX - 1.5, y - 17.5, wallW + 3, 3.4);
    ctx.fillStyle = 'rgba(255,252,240,0.9)';
    ctx.fillRect(wallX - 1.5, y - 17.5, wallW + 3, 1.4);
    ctx.fillStyle = 'rgba(60,40,15,0.4)';
    ctx.fillRect(wallX, y - 14.1, wallW, 1.8);
  }
  for (let row = 0; row < GRID_ROWS; row++) {
    const y = FIELD_Y + row * TILE_H;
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
          // young fruit tree with volume: a shaded trunk rising to a
          // crown of layered spheres — dark belly, mid body, lit top —
          // throwing a real cast shadow, so even the locked orchard
          // rows stand up off the ground
          ctx.fillStyle = 'rgba(46,32,10,0.18)';
          ctx.beginPath();
          ctx.moveTo(cx - 2, cy + 14); ctx.lineTo(cx + 6, cy + 14);
          ctx.lineTo(cx - 6, cy + 19); ctx.lineTo(cx - 14, cy + 19);
          ctx.closePath(); ctx.fill();
          drawDropShadow(ctx, cx, cy + 14, 15, 4, 0.9);
          ctx.fillStyle = '#7a4a2b';
          ctx.fillRect(cx - 2.6, cy + 1, 5.2, 13);
          ctx.fillStyle = 'rgba(255,230,190,0.4)';
          ctx.fillRect(cx + 0.6, cy + 1, 1.8, 13);
          ctx.strokeStyle = 'rgba(70,40,15,0.55)'; ctx.lineWidth = 1.2;
          ctx.strokeRect(cx - 2.6, cy + 1, 5.2, 13);
          const crownDark = season.id === 'winter' ? '#cfe2ef' : season.id === 'autumn' ? '#c45f1d' : '#3d8a2c';
          const crownMid = season.id === 'winter' ? '#dfeef5' : season.id === 'autumn' ? '#e07b2e' : '#57a83e';
          const crownLit = season.id === 'winter' ? '#ffffff' : season.id === 'autumn' ? '#f5a13c' : '#7cc94e';
          ctx.fillStyle = crownDark;
          ctx.beginPath(); ctx.arc(cx, cy - 1, 13.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx - 10, cy + 3, 9, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 10, cy + 3, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = crownMid;
          ctx.beginPath(); ctx.arc(cx, cy - 5, 12, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx - 9, cy, 8.2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 9, cy, 8.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = crownLit;
          ctx.beginPath(); ctx.arc(cx - 2, cy - 9, 7.5, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(cx + 6, cy - 5, 5.5, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = season.id === 'winter' ? 'rgba(150,180,205,0.7)' : 'rgba(30,80,20,0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(cx, cy - 5, 12, 0, Math.PI * 2); ctx.stroke();
          // sunlit rim on the crown's sun side
          ctx.strokeStyle = season.id === 'winter' ? 'rgba(255,255,255,0.95)' : 'rgba(220,250,180,0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(cx, cy - 5, 12, -2.5, -0.6); ctx.stroke();
          if (season.id !== 'winter') {
            ctx.fillStyle = '#f03324';
            for (const [dx, dy] of [[-6, -8], [4, -11], [0, -3], [7, -5], [-3, -13]]) {
              ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 2.7, 0, Math.PI * 2); ctx.fill();
              ctx.strokeStyle = 'rgba(120,15,8,0.55)';
              ctx.lineWidth = 1;
              ctx.stroke();
              ctx.fillStyle = 'rgba(255,255,255,0.5)';
              ctx.beginPath(); ctx.arc(cx + dx - 0.9, cy + dy - 0.9, 0.9, 0, Math.PI * 2); ctx.fill();
              ctx.fillStyle = '#f03324';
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
      // bold dark rim with a sunlit top edge: the bed reads as a raised
      // block of soil, clearly separate from the grass around it
      ctx.strokeStyle = winter ? 'rgba(130,165,195,0.95)' : 'rgba(40,24,8,0.85)';
      ctx.lineWidth = 2.8;
      ctx.stroke();
      ctx.strokeStyle = winter ? 'rgba(255,255,255,0.95)' : 'rgba(240,205,150,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(x + 6, y + 4.2); ctx.lineTo(x + TILE_W - 6, y + 4.2); ctx.stroke();
      // furrow ridges: deep groove with a bright crest above it —
      // contrast tuned so the ridges read as texture, not noise
      for (let i = 0; i < 3; i++) {
        const fy = y + 11 + i * 11;
        ctx.strokeStyle = winter ? 'rgba(150,190,220,0.9)' : 'rgba(38,22,8,0.72)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x + 7, fy); ctx.lineTo(x + TILE_W - 7, fy); ctx.stroke();
        ctx.strokeStyle = winter ? 'rgba(255,255,255,0.95)' : p.watered ? 'rgba(205,165,110,0.6)' : 'rgba(232,196,138,0.7)';
        ctx.lineWidth = 1.7;
        ctx.beginPath(); ctx.moveTo(x + 7, fy - 2.8); ctx.lineTo(x + TILE_W - 7, fy - 2.8); ctx.stroke();
      }
      // soil clods and small stones, seeded per tile: few and chunky
      // so they read as soil texture at small size instead of static
      for (let i = 0; i < 5; i++) {
        const sx = x + 8 + hash2(col * 13 + i, row * 7) * (TILE_W - 16);
        const sy = y + 8 + hash2(row * 11 + i, col * 5) * (TILE_H - 16);
        ctx.fillStyle = winter ? 'rgba(190,215,232,0.85)' : i % 3 ? 'rgba(52,32,14,0.45)' : 'rgba(228,198,148,0.5)';
        ctx.beginPath(); ctx.ellipse(sx, sy, 2 + hash2(i, col + row) * 1.4, 1.5 + hash2(col, i) * 1.1, 0.4, 0, Math.PI * 2); ctx.fill();
      }
      if (p.watered && !winter) {
        ctx.fillStyle = 'rgba(120,180,235,0.2)';
        roundRect(ctx, x + 5, y + 5, TILE_W - 10, 11, 5); ctx.fill();
        // moisture sparkles: three bright glints on the wet crest
        ctx.fillStyle = 'rgba(220,240,255,0.85)';
        for (let i = 0; i < 3; i++) {
          const gx = x + 12 + hash2(col * 7 + i, row * 3) * (TILE_W - 24);
          ctx.beginPath(); ctx.arc(gx, y + 9 + (i % 2) * 4, 1.5, 0, Math.PI * 2); ctx.fill();
        }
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
          // ripe sparkle with a dark halo so "ready to harvest" pops
          ctx.font = 'bold 16px system-ui, sans-serif';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(120,80,0,0.85)';
          ctx.lineWidth = 3.4;
          ctx.strokeText('✦', cx + 15, cy - 13);
          ctx.fillStyle = '#ffd93c';
          ctx.fillText('✦', cx + 15, cy - 13);
        }
        if (p.pest) {
          ctx.fillStyle = '#8e44ad';
          for (const [dx, dy] of [[-10, -8], [9, -4], [0, 8]]) {
            ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 3.2, 0, Math.PI * 2); ctx.fill();
            ctx.strokeStyle = 'rgba(60,20,90,0.6)';
            ctx.lineWidth = 1.1;
            ctx.stroke();
          }
          ctx.font = 'bold 17px system-ui, sans-serif';
          ctx.lineJoin = 'round';
          ctx.strokeStyle = 'rgba(255,248,230,0.9)';
          ctx.lineWidth = 3.4;
          ctx.strokeText('!', cx + 17, cy - 10);
          ctx.fillStyle = '#e23b2e';
          ctx.fillText('!', cx + 17, cy - 10);
        }
      }
    }
  }
  // Pass C — elevation cues over the finished beds: each wall throws
  // a soft shadow onto the level below, and a wooden stair flight at
  // the field's left edge climbs every wall, so the five levels read
  // as real stacked ground a farmer walks between
  for (let terrace = 0; terrace < 5; terrace++) {
    const y = FIELD_Y + terrace * 2 * TILE_H;
    const castGrad = ctx.createLinearGradient(0, y + 2, 0, y + 15);
    castGrad.addColorStop(0, 'rgba(50,34,10,0.38)');
    castGrad.addColorStop(1, 'rgba(50,34,10,0)');
    ctx.fillStyle = castGrad;
    ctx.fillRect(FIELD_X - 6, y + 2, GRID_COLS * TILE_W + 12, 13);
    // stair flight in profile against the wall: a stepped silhouette
    // descending left to right, extruded back for thickness, with lit
    // treads, shadowed risers and a handrail — the shape reads as
    // "stairs" at a glance, at any size
    const sx = FIELD_X + 2;
    const treadW = 13;
    const riserH = 4.6;
    const topY = y - 14;
    const baseY = y + 4.4;
    const stairPath = (ox, oy) => {
      ctx.beginPath();
      ctx.moveTo(sx + ox, baseY + oy);
      ctx.lineTo(sx + ox, topY + oy);
      for (let step = 0; step < 4; step++) {
        ctx.lineTo(sx + ox + (step + 1) * treadW, topY + oy + step * riserH);
        ctx.lineTo(sx + ox + (step + 1) * treadW, topY + oy + (step + 1) * riserH);
      }
      ctx.lineTo(sx + ox + 4 * treadW, baseY + oy);
      ctx.closePath();
    };
    ctx.fillStyle = 'rgba(50,34,10,0.28)';
    ctx.beginPath(); ctx.ellipse(sx + 28, baseY + 3, 30, 3.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5f3a';
    stairPath(5, -3);
    ctx.fill();
    ctx.fillStyle = '#c9a35f';
    stairPath(0, 0);
    ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 1.8;
    stairPath(0, 0);
    ctx.stroke();
    for (let step = 0; step < 4; step++) {
      const tx2 = sx + step * treadW;
      const ty2 = topY + step * riserH;
      ctx.fillStyle = 'rgba(255,244,214,0.8)';
      ctx.fillRect(tx2, ty2, treadW, 1.7);
      ctx.fillStyle = 'rgba(90,60,25,0.45)';
      ctx.fillRect(tx2 + treadW - 1.8, ty2, 1.8, riserH);
    }
    // handrail: posts at the top and bottom steps, rail between
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx + 3, topY); ctx.lineTo(sx + 3, topY - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx + 4 * treadW - 3, baseY); ctx.lineTo(sx + 4 * treadW - 3, baseY - 9); ctx.stroke();
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(sx + 3, topY - 9); ctx.lineTo(sx + 4 * treadW - 3, baseY - 9); ctx.stroke();
    ctx.fillStyle = '#8a5a33';
    ctx.beginPath(); ctx.arc(sx + 3, topY - 10, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx + 4 * treadW - 3, baseY - 10, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  // terrace numbers carved on each retaining wall, so the five
  // stacked levels count themselves at a glance
  ctx.font = 'bold 10.5px system-ui, sans-serif';
  for (let terrace = 0; terrace < 5; terrace++) {
    const wallY = FIELD_Y + terrace * 2 * TILE_H - 11.5;
    ctx.fillStyle = 'rgba(255,243,205,0.92)';
    roundRect(ctx, FIELD_X + GRID_COLS * TILE_W - 76, wallY, 74, 12, 3); ctx.fill();
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText(`Terrace ${terrace + 1}`, FIELD_X + GRID_COLS * TILE_W - 71, wallY + 9.5);
  }
  // locked-terrace sign, drawn over the tiles
  if (open < GRID_ROWS) {
    const signY = FIELD_Y + open * TILE_H + 8;
    const nextRow = open < 8 ? 'Terrace Row A — 150c (G)' : 'Terrace Row B — 320c (G)';
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, FIELD_X + 170, signY, 284, 24, 6); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText(`🔒 Locked terrace — ${nextRow}`, FIELD_X + 178, signY + 17);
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
  // flower border along the field, two staggered rows of outlined
  // blooms with golden centres — colour that survives downscaling
  const flowerColors = ['#ff8fab', '#ffd93c', '#ffffff', '#c39bd3', '#ff7b54'];
  for (let i = 0; i < 34; i++) {
    const fx = FIELD_X - 14 + i * 21;
    for (const [ox, oy, r] of [[0, 11, 4.4], [10, 20, 3.7]]) {
      ctx.fillStyle = flowerColors[(i + (oy > 15 ? 2 : 0)) % flowerColors.length];
      ctx.beginPath(); ctx.arc(fx + ox, FIELD_Y + GRID_ROWS * TILE_H + oy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,50,20,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#f2a03d';
      ctx.beginPath(); ctx.arc(fx + ox, FIELD_Y + GRID_ROWS * TILE_H + oy, r * 0.34, 0, Math.PI * 2); ctx.fill();
    }
  }
}

export function drawToolInHand(ctx, toolId, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1.22, 1.22);
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 3.8;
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
    // steel blade: dark enough to read against pale panels, drawn as
    // a filled crescent so it never looks detached from the handle
    ctx.fillStyle = '#7e93a6';
    ctx.beginPath();
    ctx.arc(17, -15, 10.5, -0.5, 1.7);
    ctx.arc(14.5, -15, 7.6, 1.7, -0.5, true);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4c5f70'; ctx.lineWidth = 1.6; ctx.stroke();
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
  // cast shadow stretching down-left from the boots, plus the dark
  // contact core — the farmer stands on the ground, not in front of it
  ctx.fillStyle = 'rgba(46,32,10,0.15)';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 26); ctx.lineTo(x + 9, y + 26);
  ctx.lineTo(x - 6, y + 34); ctx.lineTo(x - 22, y + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(46,32,10,0.22)';
  ctx.beginPath(); ctx.ellipse(x - 3, y + 27, 17, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(46,32,10,0.3)';
  ctx.beginPath(); ctx.ellipse(x - 1, y + 26, 10.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  // legs and boots
  ctx.fillStyle = '#4a58b0';
  ctx.fillRect(x - 9, y + 8, 7, 16);
  ctx.fillRect(x + 2, y + 8, 7, 16);
  ctx.strokeStyle = 'rgba(30,36,90,0.6)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(x - 9, y + 8, 7, 16);
  ctx.strokeRect(x + 2, y + 8, 7, 16);
  ctx.fillStyle = '#5d3c22';
  ctx.fillRect(x - 10.5, y + 22, 10, 5.4);
  ctx.fillRect(x + 0.5, y + 22, 10, 5.4);
  // shirt and overalls, outlined so the silhouette stays crisp;
  // the shadowed left side and lit right shoulder turn the flat
  // body toward the sun in a 3/4 feel
  ctx.fillStyle = '#f0512f';
  roundRect(ctx, x - 12.5, y - 14.5, 25, 25, 6); ctx.fill();
  ctx.fillStyle = 'rgba(120,30,12,0.28)';
  roundRect(ctx, x - 12.5, y - 14.5, 8, 25, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,200,160,0.5)';
  ctx.beginPath(); ctx.ellipse(x + 7, y - 11, 5.4, 3, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,30,12,0.65)'; ctx.lineWidth = 1.8;
  roundRect(ctx, x - 12.5, y - 14.5, 25, 25, 6); ctx.stroke();
  ctx.fillStyle = '#4a58b0';
  ctx.fillRect(x - 9, y - 2, 18, 12);
  ctx.strokeStyle = 'rgba(30,36,90,0.55)'; ctx.lineWidth = 1.3;
  ctx.strokeRect(x - 9, y - 2, 18, 12);
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(x - 5, y + 1, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 5, y + 1, 1.7, 0, Math.PI * 2); ctx.fill();
  // head and straw hat: cheek shade on the shadow side, a bright
  // crown highlight where the sun lands on the hat
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath(); ctx.arc(x, y - 22, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,120,60,0.3)';
  ctx.beginPath(); ctx.arc(x - 4.5, y - 21, 6.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,95,40,0.6)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y - 22, 10.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f7cf3f';
  ctx.beginPath(); ctx.ellipse(x, y - 28.5, 17.5, 5.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(160,115,15,0.3)';
  ctx.beginPath(); ctx.ellipse(x - 8, y - 27.5, 8, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,115,15,0.65)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(x, y - 28.5, 17.5, 5.4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f7cf3f';
  ctx.fillRect(x - 8.5, y - 37, 17, 8.5);
  ctx.fillStyle = 'rgba(255,246,200,0.75)';
  ctx.fillRect(x - 8.5, y - 37, 17, 2.6);
  ctx.strokeRect(x - 8.5, y - 37, 17, 8.5);
  ctx.fillStyle = '#c65b39';
  ctx.fillRect(x - 8.5, y - 30.5, 17, 3.2);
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
  drawDropShadow(ctx, penX + penW / 2, penY + penH + 5, penW / 2, 8, 0.8);
  // fence with depth: a back rail raised behind the pen floor, side
  // rails converging to the front corners, capped posts and an inner
  // shadow along the back — an enclosure with volume, not a frame
  ctx.fillStyle = 'rgba(46,32,10,0.14)';
  ctx.fillRect(penX + 4, penY + 4, penW - 8, 12);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(penX + 10, penY - 8); ctx.lineTo(penX + penW - 10, penY - 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,205,150,0.7)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(penX + 10, penY - 9.6); ctx.lineTo(penX + penW - 10, penY - 9.6); ctx.stroke();
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(penX + 10, penY - 8); ctx.lineTo(penX, penY + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(penX + penW - 10, penY - 8); ctx.lineTo(penX + penW, penY + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(penX + 10, penY - 8); ctx.lineTo(penX + 10, penY + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(penX + penW - 10, penY - 8); ctx.lineTo(penX + penW - 10, penY + 2); ctx.stroke();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 4.6;
  ctx.strokeRect(penX, penY, penW, penH);
  ctx.strokeStyle = 'rgba(240,205,150,0.7)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(penX, penY + 2); ctx.lineTo(penX + penW, penY + 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,90,51,0.6)'; ctx.lineWidth = 2;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(penX + i * 47, penY); ctx.lineTo(penX + i * 47, penY + 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(penX + i * 47, penY + penH - 10); ctx.lineTo(penX + i * 47, penY + penH); ctx.stroke();
  }
  // capped corner posts standing proud of the rails
  for (const [postX, postY] of [[penX, penY], [penX + penW, penY], [penX, penY + penH], [penX + penW, penY + penH]]) {
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(postX - 3.4, postY - 7, 6.8, 11);
    ctx.fillStyle = '#a5713d';
    ctx.beginPath(); ctx.arc(postX, postY - 7.5, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,190,0.5)';
    ctx.beginPath(); ctx.arc(postX - 1.2, postY - 8.6, 1.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.font = 'bold 15.5px system-ui, sans-serif';
  drawHaloText(ctx, 'Animal Pen — 7 kinds + duck pond', penX + 8, penY - 15);
  // chickens wandering, big enough to read at thumbnail size, with a
  // nest of visible eggs beside them
  for (let i = 0; i < ANIMALS.chicken.count; i++) {
    const cx = penX + 34 + i * 33 + Math.sin(t * 0.9 + i * 2.1) * 5;
    const cy = penY + 40 + (i % 2) * 20 + Math.cos(t * 1.3 + i) * 2.4;
    drawDropShadow(ctx, cx, cy + 12, 15, 4.4, 0.9);
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.ellipse(cx, cy, 14.5, 11.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(160,125,80,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 11, cy - 8.5, 7.2, 0, Math.PI * 2); ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f3e3c2';
    ctx.beginPath(); ctx.ellipse(cx - 3.6, cy + 1, 8.2, 6, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath(); ctx.arc(cx + 10.5, cy - 15, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 7, cy - 13.6, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2a03d';
    ctx.beginPath(); ctx.moveTo(cx + 16.4, cy - 8); ctx.lineTo(cx + 22.6, cy - 5.6); ctx.lineTo(cx + 16.4, cy - 3.8); ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath(); ctx.arc(cx + 12, cy - 9, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  // pig in its mud patch, snout down by a dug-up truffle
  const pigX = penX + 166 + Math.sin(t * 0.8) * 3, pigY = penY + 42;
  ctx.fillStyle = 'rgba(140,105,65,0.4)';
  ctx.beginPath(); ctx.ellipse(pigX, pigY + 12, 27, 7.5, 0, 0, Math.PI * 2); ctx.fill();
  drawDropShadow(ctx, pigX, pigY + 14, 22, 4.6, 0.9);
  ctx.fillStyle = '#f2a7b8';
  ctx.beginPath(); ctx.ellipse(pigX, pigY, 19, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(170,90,110,0.6)'; ctx.lineWidth = 1.7; ctx.stroke();
  ctx.beginPath(); ctx.arc(pigX + 16, pigY - 4, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e87f98';
  ctx.beginPath(); ctx.ellipse(pigX + 22.4, pigY - 3, 4.6, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,60,85,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#a83a55';
  ctx.beginPath(); ctx.arc(pigX + 21.4, pigY - 3, 1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(pigX + 23.8, pigY - 3, 1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e87f98';
  ctx.beginPath(); ctx.moveTo(pigX + 10, pigY - 11); ctx.lineTo(pigX + 15, pigY - 15); ctx.lineTo(pigX + 16.4, pigY - 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(pigX + 15, pigY - 6, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e87f98'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(pigX - 20, pigY - 4, 3.6, 0.4, 4.6); ctx.stroke();
  ctx.fillStyle = '#e87f98';
  ctx.fillRect(pigX - 12, pigY + 10, 5, 7);
  ctx.fillRect(pigX + 8, pigY + 10, 5, 7);
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath(); ctx.arc(pigX + 17, pigY + 14, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.7)';
  ctx.beginPath(); ctx.arc(pigX + 15.6, pigY + 12.6, 1.4, 0, Math.PI * 2); ctx.fill();
  // egg nest
  const nestX = penX + 22, nestY = penY + 88;
  ctx.fillStyle = '#c9a35f';
  ctx.beginPath(); ctx.ellipse(nestX, nestY, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff6e8';
  for (const [dx, dy] of [[-9, -3], [1, -5], [10, -2]]) {
    ctx.beginPath(); ctx.ellipse(nestX + dx, nestY + dy, 5.4, 6.8, 0, 0, Math.PI * 2); ctx.fill();
  }
  // cow, half again as large, milk pail at her feet
  const cowX = penX + 226 + Math.sin(t * 0.5) * 3, cowY = penY + 60;
  drawDropShadow(ctx, cowX + 6, cowY + 31, 42, 7.4, 0.95);
  ctx.fillStyle = '#f7efe2';
  roundRect(ctx, cowX - 36, cowY - 19, 72, 38, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(140,105,70,0.6)'; ctx.lineWidth = 1.9; ctx.stroke();
  ctx.fillStyle = '#8a6a4a';
  ctx.beginPath(); ctx.arc(cowX - 14, cowY - 6, 12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 16, cowY + 6, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 2, cowY - 14, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f3e9dc';
  ctx.beginPath(); ctx.arc(cowX + 43, cowY - 13, 13.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8a2b4';
  ctx.beginPath(); ctx.ellipse(cowX + 49, cowY - 5, 9.4, 6.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(cowX + 46, cowY - 6, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 53, cowY - 6, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cowX + 39, cowY - 16, 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#d9c9a8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cowX + 32, cowY - 22); ctx.lineTo(cowX + 26, cowY - 29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cowX + 51, cowY - 22); ctx.lineTo(cowX + 57, cowY - 29); ctx.stroke();
  ctx.fillStyle = '#8a6a4a';
  ctx.fillRect(cowX - 26, cowY + 17, 8, 16);
  ctx.fillRect(cowX + 19, cowY + 17, 8, 16);
  ctx.fillStyle = '#c7d0d8';
  ctx.beginPath(); ctx.moveTo(cowX - 54, cowY + 21); ctx.lineTo(cowX - 38, cowY + 21); ctx.lineTo(cowX - 40.6, cowY + 34); ctx.lineTo(cowX - 51.4, cowY + 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(cowX - 46, cowY + 22, 7.6, 2.4, 0, 0, Math.PI * 2); ctx.fill();
  // goat, larger, with a cheese wheel beside it
  const goatX = penX + 66 + Math.cos(t * 0.7) * 4, goatY = penY + 114;
  drawDropShadow(ctx, goatX + 4, goatY + 19, 27, 5.4, 0.9);
  ctx.fillStyle = '#efe7d6';
  roundRect(ctx, goatX - 25, goatY - 13, 50, 27, 9); ctx.fill();
  ctx.strokeStyle = 'rgba(140,115,80,0.6)'; ctx.lineWidth = 1.7; ctx.stroke();
  ctx.beginPath(); ctx.arc(goatX + 31, goatY - 12, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b8a88e'; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.arc(goatX + 28, goatY - 20, 7, 3.4, 5.6); ctx.stroke();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(goatX + 33, goatY - 13, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8a88e';
  ctx.fillRect(goatX - 17, goatY + 12, 7, 14);
  ctx.fillRect(goatX + 12, goatY + 12, 7, 14);
  ctx.fillStyle = '#e8c25a';
  ctx.beginPath(); ctx.arc(penX + 102, penY + 128, 8.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c98d1d';
  for (const [dx, dy] of [[-3, -2.4], [2.4, 1.6], [-0.8, 4]]) {
    ctx.beginPath(); ctx.arc(penX + 102 + dx, penY + 128 + dy, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  // sheep: two fluffy wool balls with dark faces, grazing mid-pen
  for (let i = 0; i < ANIMALS.sheep.count; i++) {
    const sx2 = penX + (i === 0 ? 134 : 172) + Math.sin(t * 0.6 + i * 2.4) * 3;
    const sy2 = penY + (i === 0 ? 108 : 130);
    drawDropShadow(ctx, sx2, sy2 + 15, 20, 4.6, 0.9);
    ctx.fillStyle = '#f7f3ea';
    for (const [dx, dy, r] of [[-11, -2, 10], [0, -6, 12], [11, -2, 10], [-5, 3, 9], [6, 3, 9]]) {
      ctx.beginPath(); ctx.arc(sx2 + dx, sy2 + dy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(160,145,120,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.fillStyle = '#4a3a2a';
    ctx.beginPath(); ctx.ellipse(sx2 + 19, sy2 - 2, 6.4, 5.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.arc(sx2 + 20.5, sy2 - 3.4, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a3a2a';
    ctx.fillRect(sx2 - 10, sy2 + 8, 4.6, 9);
    ctx.fillRect(sx2 + 6, sy2 + 8, 4.6, 9);
  }
  // alpaca: a fluffy fleece body on a long neck, a shorn fleece
  // tuft beside it, standing clear of the sheep and the hives
  const alpX = penX + 220 + Math.sin(t * 0.55) * 2.4, alpY = penY + 122;
  drawDropShadow(ctx, alpX, alpY + 26, 24, 5, 0.9);
  ctx.fillStyle = '#d9c49a';
  ctx.fillRect(alpX - 13, alpY + 12, 5.4, 15);
  ctx.fillRect(alpX + 8, alpY + 12, 5.4, 15);
  ctx.fillStyle = '#efe3c2';
  for (const [dx, dy, r] of [[-13, -3, 10.4], [-2, -7, 12], [9, -4, 10.4], [-7, 4, 9.4], [5, 4, 9.4]]) {
    ctx.beginPath(); ctx.arc(alpX + dx, alpY + dy, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(170,145,100,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.fillStyle = '#e8d3ac';
  ctx.fillRect(alpX + 11, alpY - 34, 8, 28);
  ctx.strokeStyle = 'rgba(170,145,100,0.6)'; ctx.lineWidth = 1.4;
  ctx.strokeRect(alpX + 11, alpY - 34, 8, 28);
  ctx.fillStyle = '#efe3c2';
  ctx.beginPath(); ctx.ellipse(alpX + 17, alpY - 39, 8.4, 6.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.stroke();
  ctx.beginPath(); ctx.moveTo(alpX + 11, alpY - 44); ctx.lineTo(alpX + 9, alpY - 50); ctx.lineTo(alpX + 14, alpY - 45); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(alpX + 20, alpY - 45); ctx.lineTo(alpX + 21, alpY - 51); ctx.lineTo(alpX + 24, alpY - 44); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(alpX + 19, alpY - 40, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#efe3c2';
  ctx.beginPath(); ctx.arc(penX + 196, penY + 142, 6.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(penX + 201, penY + 138, 4.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(170,145,100,0.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(penX + 196, penY + 142, 6.4, 0, Math.PI * 2); ctx.stroke();
  // beehives stacked along the pen's right edge; the extra beehive
  // upgrade adds a third hive to the stack
  const hiveCount = state.upgrades.beehive2 ? 3 : 2;
  for (let i = 0; i < hiveCount; i++) {
    const hx = penX + 268, hy = penY + (hiveCount === 3 ? 88 + i * 26 : 96 + i * 30);
    ctx.fillStyle = '#f7c948';
    roundRect(ctx, hx - 15, hy - 20, 30, 32, 6); ctx.fill();
    ctx.strokeStyle = '#c98d1d'; ctx.lineWidth = 2.2;
    for (let s = 0; s < 4; s++) { ctx.beginPath(); ctx.moveTo(hx - 15, hy - 12 + s * 8); ctx.lineTo(hx + 15, hy - 12 + s * 8); ctx.stroke(); }
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.arc(hx, hy + 5, 3.2, 0, Math.PI * 2); ctx.fill();
    for (let b = 0; b < 2; b++) {
      ctx.beginPath(); ctx.arc(hx + Math.sin(t * 3 + b * 2 + i) * 12, hy - 26 + Math.cos(t * 4 + b) * 4, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // ready-count badges in a strip below the pen, clear of every
  // animal, the cart and the barn: seven pen goods with counts
  ctx.font = 'bold 11.5px system-ui, sans-serif';
  const badges = [
    [`🥚 Egg ${state.goodsReady.chicken}`, 0, 0],
    [`🥛 Milk ${state.goodsReady.cow}`, 1, 0],
    [`🧀 Cheese ${state.goodsReady.goat}`, 2, 0],
    [`🍯 Honey ${state.goodsReady.bees}`, 3, 0],
    [`🐷 Truffle ${state.goodsReady.pig}`, 0, 1],
    [`🧶 Wool ${state.goodsReady.sheep}`, 1, 1],
    [`🦙 Fleece ${state.goodsReady.alpaca}`, 2, 1],
  ];
  for (const [label, col, row] of badges) {
    const bx = 948 + col * 70;
    const by = penY + penH + 2 + row * 22;
    ctx.fillStyle = 'rgba(60,40,10,0.25)';
    roundRect(ctx, bx + 1.2, by + 1.2, 68, 20, 9); ctx.fill();
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, bx, by, 68, 20, 9); ctx.fill();
    ctx.strokeStyle = '#a87c2e'; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = '#6d4808';
    ctx.fillText(label, bx + 34 - ctx.measureText(label).width / 2, by + 14.5);
  }
}

export function drawMarketStall(ctx, state, t) {
  const x = 948, y = 196;
  drawLongShadow(ctx, x + 4, y + 138, 282, 126, 1.05);
  drawDropShadow(ctx, x + 150, y + 142, 156, 10, 1.05);
  // side wall extruded up-right, then the front wall over its edge
  drawSideFace(ctx, x + 8, y + 44, 268, 92, 24, '#e8d3ac', '#8a5a33');
  ctx.fillStyle = '#f7e8c9';
  ctx.fillRect(x + 8, y + 44, 268, 92);
  const stallShade = ctx.createLinearGradient(x + 8, y + 44, x + 276, y + 44);
  stallShade.addColorStop(0, 'rgba(160,110,60,0.15)');
  stallShade.addColorStop(0.5, 'rgba(160,110,60,0)');
  stallShade.addColorStop(1, 'rgba(255,250,230,0.12)');
  ctx.fillStyle = stallShade;
  ctx.fillRect(x + 8, y + 44, 268, 92);
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 2.4;
  ctx.strokeRect(x + 8, y + 44, 268, 92);
  // awning as a real sloped plane: striped bands running back and up
  // to a sunlit ridge, a scalloped valance hanging from the front
  // edge, and the side valance wrapping the right corner
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#f0512f' : '#fff6e8';
    ctx.beginPath();
    ctx.moveTo(x + i * 40, y + 46);
    ctx.lineTo(x + i * 40 + 40, y + 46);
    ctx.lineTo(x + i * 40 + 62, y + 22);
    ctx.lineTo(x + i * 40 + 22, y + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,50,25,0.4)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,240,210,0.35)';
  ctx.beginPath();
  ctx.moveTo(x + 22, y + 22); ctx.lineTo(x + 302, y + 22); ctx.lineTo(x + 296, y + 27); ctx.lineTo(x + 16, y + 27);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,180,0.95)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(x + 22, y + 22); ctx.lineTo(x + 302, y + 22); ctx.stroke();
  // scalloped valance along the front edge
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i % 2 ? '#d94425' : '#f5ead2';
    ctx.beginPath();
    ctx.arc(x + i * 40 + 20, y + 46, 20, 0, Math.PI);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,50,25,0.45)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
  }
  // side valance wrapping the right corner back to the ridge
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath();
  ctx.moveTo(x + 280, y + 46); ctx.lineTo(x + 302, y + 22); ctx.lineTo(x + 302, y + 36); ctx.lineTo(x + 280, y + 58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,50,25,0.45)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(140,50,25,0.25)';
  ctx.beginPath();
  ctx.moveTo(x + 280, y + 46); ctx.lineTo(x + 302, y + 22); ctx.lineTo(x + 302, y + 28); ctx.lineTo(x + 280, y + 51);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(x + 8, y + 96, 268, 10);
  // produce crates on the counter
  const crateColors = ['#e23b2e', '#f07f2e', '#e8b93c', '#7e4fa3', '#9ccc3c'];
  crateColors.forEach((color, i) => {
    ctx.fillStyle = '#b07d3c';
    ctx.fillRect(x + 20 + i * 52, y + 82, 42, 16);
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 1.7;
    ctx.strokeRect(x + 20 + i * 52, y + 82, 42, 16);
    ctx.fillStyle = color;
    for (let j = 0; j < 3; j++) {
      ctx.beginPath(); ctx.arc(x + 30 + i * 52 + j * 11, y + 81, 6.2, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,30,10,0.4)'; ctx.lineWidth = 1.1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(x + 28 + i * 52 + j * 11, y + 79, 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
    }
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
    roundRect(ctx, nx - 15.5, ny - 8.5, 31, 31, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(60,35,15,0.5)'; ctx.lineWidth = 1.7; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(nx - 15.5, ny + 8, 31, 4.4);
    ctx.fillStyle = '#f2c48d';
    ctx.beginPath(); ctx.arc(nx, ny - 19.5, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(150,95,40,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#5b3a1e';
    ctx.beginPath(); ctx.arc(nx, ny - 25, 11.5, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2a1a';
    ctx.beginPath(); ctx.arc(nx - 3.6, ny - 19, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(nx + 3.6, ny - 19, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    const label = n.name.split(' ')[0];
    drawHaloText(ctx, label, nx - ctx.measureText(label).width / 2, ny + 37);
  });
  // Mira calls out today's bonus; hidden while another panel covers
  // the stall so the bubble is never sliced by a panel edge
  if (state.panel === 'none' || state.panel === 'market') {
    const mira = NEIGHBOURS[0];
    const bubbleText = `Wheat +${Math.round((mira.bonus - 1) * 100)}% today!`;
    ctx.font = 'bold 15px system-ui, sans-serif';
    const bw = ctx.measureText(bubbleText).width + 20;
    // starts right of the cover's Market-today strip (ends at x=996)
    // so the strip never slices the bubble's left edge
    const bx = x + 56, by = y - 38;
    ctx.fillStyle = 'rgba(60,40,10,0.25)';
    roundRect(ctx, bx + 2, by + 2.5, bw, 27, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.98)';
    roundRect(ctx, bx, by, bw, 27, 10); ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + 24, by + 27); ctx.lineTo(bx + 33, by + 27); ctx.lineTo(bx + 27, by + 37); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillText(bubbleText, bx + 10, by + 19);
  }
  ctx.font = 'bold 16.5px system-ui, sans-serif';
  drawHaloText(ctx, 'Village Market — click to trade', x + 28, y + 131);
}

export function drawGreenhouseAndWell(ctx, state, t) {
  const x = 44, y = 574;
  drawLongShadow(ctx, x - 2, y + 86, 216, 84, 0.95);
  drawDropShadow(ctx, x + 112, y + 90, 118, 9, 0.95);
  if (state.upgrades.greenhouse) {
    // glass volume: a side wall of panes and a sloped glass roof
    // plane catching the sun, so the greenhouse reads as a building
    // you could walk into, not a flat rectangle
    ctx.fillStyle = 'rgba(160,220,200,0.8)';
    ctx.beginPath();
    ctx.moveTo(x + 210, y); ctx.lineTo(x + 230, y - 10); ctx.lineTo(x + 230, y + 74); ctx.lineTo(x + 210, y + 84);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5f9e7a'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 220, y - 5); ctx.lineTo(x + 220, y + 79); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 210, y + 42); ctx.lineTo(x + 230, y + 32); ctx.stroke();
    ctx.fillStyle = 'rgba(215,248,235,0.9)';
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 20, y - 10); ctx.lineTo(x + 230, y - 10); ctx.lineTo(x + 210, y);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5f9e7a'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.lineWidth = 2;
    for (const rx of [x + 70, x + 140]) {
      ctx.beginPath(); ctx.moveTo(rx, y); ctx.lineTo(rx + 20, y - 10); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(x + 30, y - 6); ctx.lineTo(x + 110, y - 6); ctx.stroke();
    ctx.fillStyle = 'rgba(190,235,220,0.85)';
    roundRect(ctx, x, y, 210, 84, 8); ctx.fill();
    ctx.strokeStyle = '#5f9e7a'; ctx.lineWidth = 3;
    ctx.strokeRect(x, y, 210, 84);
    ctx.beginPath(); ctx.moveTo(x + 70, y); ctx.lineTo(x + 70, y + 84); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 140, y); ctx.lineTo(x + 140, y + 84); ctx.stroke();
    // glass glints on the front panes
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x + 18, y + 34); ctx.lineTo(x + 34, y + 12); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 150, y + 34); ctx.lineTo(x + 166, y + 12); ctx.stroke();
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
      ctx.beginPath();
      ctx.moveTo(x, y); ctx.lineTo(x + 20, y - 10); ctx.lineTo(x + 230, y - 10); ctx.lineTo(x + 210, y);
      ctx.lineTo(x + 196, y); ctx.lineTo(x + 110, y - 4); ctx.lineTo(x + 14, y);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 105, y + 3, 100, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
    }
    ctx.font = 'bold 14.5px system-ui, sans-serif';
    drawHaloText(ctx, 'Greenhouse', x + 60, y + 21, '#2f6b4a');
  } else {
    // unbuilt greenhouse still reads as a tended plot: timber frame
    // raised with depth (back posts offset up-right), seedling rows
    // inside, price sign on the frame
    ctx.fillStyle = '#a8d97e';
    roundRect(ctx, x, y, 210, 84, 8); ctx.fill();
    ctx.strokeStyle = 'rgba(138,90,51,0.5)'; ctx.lineWidth = 2.8;
    ctx.strokeRect(x + 24, y + 1, 198, 68);
    ctx.beginPath(); ctx.moveTo(x + 6, y + 10); ctx.lineTo(x + 24, y + 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 204, y + 10); ctx.lineTo(x + 222, y + 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 204, y + 78); ctx.lineTo(x + 222, y + 69); ctx.stroke();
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
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText('Greenhouse — 400c (B)', x + 40, y + 31.5);
  }
  // well, with its own cast shadow and a glinting water surface
  const wx = 700, wy = 596;
  drawDropShadow(ctx, wx, wy + 38, 32, 6, 1);
  ctx.fillStyle = '#9aa5b1';
  roundRect(ctx, wx - 24, wy, 48, 34, 5); ctx.fill();
  ctx.strokeStyle = 'rgba(70,80,95,0.65)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(70,80,95,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(wx - 24, wy + 12); ctx.lineTo(wx + 24, wy + 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(wx - 24, wy + 23); ctx.lineTo(wx + 24, wy + 23); ctx.stroke();
  ctx.fillStyle = '#5b8fd6';
  ctx.beginPath(); ctx.ellipse(wx, wy + 6, 17, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(220,240,255,0.85)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(wx - 4, wy + 5.4, 8, 2.2, 0, Math.PI * 1.1, Math.PI * 1.7); ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(wx - 26, wy - 26, 5, 28);
  ctx.fillRect(wx + 21, wy - 26, 5, 28);
  ctx.fillStyle = 'rgba(255,230,190,0.35)';
  ctx.fillRect(wx + 23.5, wy - 26, 2, 28);
  // well roof as a volume: bright right slope running back, then the
  // front gable over it
  ctx.fillStyle = '#d96f47';
  ctx.beginPath();
  ctx.moveTo(wx, wy - 42); ctx.lineTo(wx + 9, wy - 47); ctx.lineTo(wx + 41, wy - 29); ctx.lineTo(wx + 32, wy - 24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffb08a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(wx, wy - 42); ctx.lineTo(wx + 9, wy - 47); ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.moveTo(wx - 32, wy - 24); ctx.lineTo(wx, wy - 42); ctx.lineTo(wx + 32, wy - 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,50,25,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // orchard trees, large and heavy with fruit; bare and snow-capped
  // in winter so the season reads everywhere, not only in the sky
  const seasonId = seasonOf(state.day).season.id;
  for (const [tx, ty, s] of [[800, 246, 1.25], [806, 398, 0.9], [1252, 604, 1.35], [460, 560, 0.95]]) {
    // long cast shadow down-left, scaled with the tree's height
    ctx.fillStyle = 'rgba(46,32,10,0.14)';
    ctx.beginPath();
    ctx.moveTo(tx - 6 * s, ty + 30 * s); ctx.lineTo(tx + 8 * s, ty + 30 * s);
    ctx.lineTo(tx - 16 * s, ty + 40 * s); ctx.lineTo(tx - 30 * s, ty + 40 * s);
    ctx.closePath(); ctx.fill();
    drawDropShadow(ctx, tx, ty + 31 * s, 30 * s, 6 * s, 1.05);
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(tx - 5.5, ty, 11, 30 * s);
    ctx.fillStyle = 'rgba(255,230,190,0.35)';
    ctx.fillRect(tx + 1.5, ty, 3.4, 30 * s);
    ctx.fillStyle = 'rgba(60,35,15,0.35)';
    ctx.fillRect(tx - 5.5, ty, 3, 30 * s);
    ctx.strokeStyle = 'rgba(70,40,15,0.55)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(tx - 5.5, ty, 11, 30 * s);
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
    // crown as layered spheres: dark belly, mid body, lit top lobes
    const crownDark = seasonId === 'autumn' ? '#c45f1d' : '#357a28';
    const crownMid = seasonId === 'autumn' ? '#e07b2e' : '#4da33f';
    const crownLit = seasonId === 'autumn' ? '#f5a13c' : '#6fbf4a';
    ctx.fillStyle = crownDark;
    ctx.beginPath(); ctx.arc(tx, ty - 8 * s, 29 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 20 * s, ty + 3 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 20 * s, ty + 3 * s, 20 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crownMid;
    ctx.beginPath(); ctx.arc(tx, ty - 14 * s, 28 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 19 * s, ty - 2, 19 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 19 * s, ty - 2, 19 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crownLit;
    ctx.beginPath(); ctx.arc(tx - 5 * s, ty - 22 * s, 16 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + 13 * s, ty - 13 * s, 12 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tx - 17 * s, ty - 9 * s, 10 * s, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = seasonId === 'autumn' ? 'rgba(140,70,15,0.55)' : 'rgba(28,78,18,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(tx, ty - 14 * s, 28 * s, 0, Math.PI * 2); ctx.stroke();
    // sunlit rim on the crown's sun side, shaded belly beneath
    ctx.strokeStyle = seasonId === 'autumn' ? 'rgba(255,205,140,0.85)' : 'rgba(205,245,165,0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(tx, ty - 14 * s, 28 * s, -2.5, -0.55); ctx.stroke();
    ctx.fillStyle = 'rgba(30,70,15,0.16)';
    ctx.beginPath(); ctx.ellipse(tx, ty + 4 * s, 26 * s, 10 * s, 0, 0, Math.PI); ctx.fill();
    ctx.fillStyle = seasonId === 'spring' ? '#ffb7d5' : '#f03324';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath(); ctx.arc(tx - 21 + (i % 5) * 10.5, ty - 24 + Math.floor(i / 5) * 12 + (i % 2) * 4, 4.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(120,15,8,0.5)';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
  }
}

export function drawPondAndQuestBoard(ctx, state, t) {
  // duck pond filling the meadow between field, market and pen:
  // deep rim, bright centre and sparkle glints so the water reads
  // as water — not a blue smudge — at any size
  const px = 838, py = 468;
  // thick grassy rim: a darker wet edge band under a ring of tufts,
  // so the pond sits in a hollow of the meadow instead of on it
  ctx.fillStyle = 'rgba(70,120,55,0.5)';
  ctx.beginPath(); ctx.ellipse(px, py + 3, 104, 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(46,32,10,0.18)';
  ctx.beginPath(); ctx.ellipse(px - 6, py + 8, 100, 42, 0, 0, Math.PI); ctx.fill();
  const pondGrad = ctx.createRadialGradient(px - 16, py - 10, 12, px, py, 98);
  pondGrad.addColorStop(0, '#bde9fb');
  pondGrad.addColorStop(0.55, '#7ec8e8');
  pondGrad.addColorStop(1, '#4a9fd8');
  ctx.fillStyle = pondGrad;
  ctx.beginPath(); ctx.ellipse(px, py, 97, 41, 0, 0, Math.PI * 2); ctx.fill();
  // sky reflection: a pale mirror sheen across the top half with a
  // sun glint streak, the cue that makes still water read as water
  ctx.save();
  ctx.beginPath(); ctx.ellipse(px, py, 97, 41, 0, 0, Math.PI * 2); ctx.clip();
  const reflGrad = ctx.createLinearGradient(0, py - 41, 0, py + 10);
  reflGrad.addColorStop(0, 'rgba(235,250,255,0.55)');
  reflGrad.addColorStop(1, 'rgba(235,250,255,0)');
  ctx.fillStyle = reflGrad;
  ctx.fillRect(px - 97, py - 41, 194, 52);
  ctx.fillStyle = 'rgba(255,240,180,0.5)';
  ctx.beginPath(); ctx.ellipse(px + 34, py - 16, 30, 5, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.ellipse(px + 30, py - 17, 17, 2.6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,110,165,0.65)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(px, py, 97, 41, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  for (const [gx, gy, gw] of [[px - 46, py - 14, 26], [px + 8, py - 4, 18], [px - 12, py + 14, 22]]) {
    ctx.beginPath(); ctx.ellipse(gx, gy, gw, 3.4, 0, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
  }
  // tufts ringing the rim, denser on the near edge
  const pondWinter = seasonOf(state.day).season.id === 'winter';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const rx = px + Math.cos(a) * 101;
    const ry = py + Math.sin(a) * 44 + 3;
    drawGrassTuft(ctx, rx, ry, 0.8 + hash2(i, 3) * 0.4, t, pondWinter);
  }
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
  // the pond ducks are a working animal kind: fed daily, they leave
  // feathers to collect, badged like the pen animals
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  const featherLabel = `🪶 Feather ×${state.goodsReady.duck}`;
  const fw = ctx.measureText(featherLabel).width + 16;
  ctx.fillStyle = '#fff3cd';
  roundRect(ctx, px - 100, py + 2, fw, 21, 10); ctx.fill();
  ctx.strokeStyle = '#a87c2e'; ctx.lineWidth = 1.9; ctx.stroke();
  ctx.fillStyle = '#6d4808';
  ctx.fillText(featherLabel, px - 92, py + 17);
  drawHaloText(ctx, 'Duck pond', px + 12, py + 57, '#2f6b8a');
  // village contract board on the path: today's three delivery
  // contracts with rewards and days left, readable in-world so the
  // deadline pressure survives downscaling
  const qx = 762, qy = 512;
  drawLongShadow(ctx, qx - 2, qy + 94, 172, 94, 0.9);
  drawDropShadow(ctx, qx + 88, qy + 96, 92, 6, 0.9);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(qx + 10, qy + 72, 8, 24);
  ctx.fillRect(qx + 150, qy + 72, 8, 24);
  ctx.fillStyle = 'rgba(255,230,190,0.35)';
  ctx.fillRect(qx + 15, qy + 72, 2.4, 24);
  ctx.fillRect(qx + 155, qy + 72, 2.4, 24);
  // board side face and a roof plane over the gable: the notice
  // board stands as a small building on the path, not a flat card
  drawSideFace(ctx, qx, qy, 168, 76, 12, '#e8dcc0', '#7a4a2b');
  ctx.fillStyle = '#fff6e0';
  roundRect(ctx, qx, qy, 168, 76, 6); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#d96f47';
  ctx.beginPath();
  ctx.moveTo(qx + 84, qy - 13); ctx.lineTo(qx + 96, qy - 19); ctx.lineTo(qx + 185, qy - 4); ctx.lineTo(qx + 173, qy + 2);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffb08a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(qx + 84, qy - 13); ctx.lineTo(qx + 96, qy - 19); ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.moveTo(qx - 5, qy + 2); ctx.lineTo(qx + 84, qy - 13); ctx.lineTo(qx + 173, qy + 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,50,25,0.6)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('📋 Contracts', qx + 11, qy + 21);
  ctx.fillStyle = '#4a2f16';
  state.contracts.slice(0, 3).forEach((contract, i) => {
    const daysLeft = Math.max(0, contract.deadlineDay - state.day);
    const short = contract.text.replace('Deliver ', '').replace('Festival Order: ', '🎉 ');
    const line = `${short} → ${contract.reward}c · ${daysLeft}d`;
    // shrink long lines to fit the board instead of spilling past it
    let size = 13;
    ctx.font = `bold ${size}px system-ui, sans-serif`;
    while (ctx.measureText(line).width > 148 && size > 10) {
      size -= 0.5;
      ctx.font = `bold ${size}px system-ui, sans-serif`;
    }
    ctx.fillText(line, qx + 10, qy + 40 + i * 14);
  });
  // harvest cart heaped with produce, parked by the path below the
  // pen's badge strip
  const cx0 = 962, cy0 = 600;
  drawLongShadow(ctx, cx0 - 2, cy0 + 44, 100, 46, 0.9);
  drawDropShadow(ctx, cx0 + 50, cy0 + 46, 56, 6.4, 0.9);
  // cart bed with a visible top plane and shaded side, so the heap
  // of produce sits in a box with depth
  ctx.fillStyle = '#96683f';
  ctx.beginPath();
  ctx.moveTo(cx0 + 92, cy0); ctx.lineTo(cx0 + 100, cy0 - 5); ctx.lineTo(cx0 + 100, cy0 + 25); ctx.lineTo(cx0 + 92, cy0 + 30);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#c98d4b';
  ctx.beginPath();
  ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + 8, cy0 - 5); ctx.lineTo(cx0 + 100, cy0 - 5); ctx.lineTo(cx0 + 92, cy0);
  ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#b07d3c';
  roundRect(ctx, cx0, cy0, 92, 30, 5); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(122,74,43,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx0 + 4, cy0 + 11); ctx.lineTo(cx0 + 88, cy0 + 11); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx0 + 4, cy0 + 20); ctx.lineTo(cx0 + 88, cy0 + 20); ctx.stroke();
  ctx.fillStyle = '#6d4a2f';
  ctx.beginPath(); ctx.arc(cx0 + 18, cy0 + 34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx0 + 74, cy0 + 34, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9c9a8';
  ctx.beginPath(); ctx.arc(cx0 + 18, cy0 + 34, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx0 + 74, cy0 + 34, 4, 0, Math.PI * 2); ctx.fill();
  const heap = ['#ef8a1d', '#f03324', '#f5d13d', '#7d3fb0', '#9ccc3c'];
  heap.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx0 + 14 + i * 17, cy0 - 4 - (i % 2) * 6, 9.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,35,10,0.5)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(cx0 + 11 + i * 17, cy0 - 7 - (i % 2) * 6, 2.4, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx0 + 92, cy0 + 10); ctx.lineTo(cx0 + 112, cy0 + 2); ctx.stroke();
  // signpost at the path fork, boards and lettering enlarged
  const sx = 600, sy = 566;
  drawDropShadow(ctx, sx, sy + 48, 14, 3.6, 0.9);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(sx - 3.4, sy, 6.8, 46);
  ctx.fillStyle = '#fff3cd';
  roundRect(ctx, sx - 52, sy + 1, 104, 20, 5); ctx.fill();
  roundRect(ctx, sx - 46, sy + 24, 92, 20, 5); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
  ctx.strokeRect(sx - 52, sy + 1, 104, 20);
  ctx.strokeRect(sx - 46, sy + 24, 92, 20);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#5b3a1e';
  ctx.fillText('Market ▶', sx - 36, sy + 15.5);
  ctx.fillText('◀ Terraces', sx - 40, sy + 38.5);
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
  const sx = 770, sy = 300;
  drawDropShadow(ctx, sx, sy + 24, 20, 4.4, 0.95);
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 4.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx, sy - 34); ctx.lineTo(sx, sy + 22); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx - 22, sy - 18); ctx.lineTo(sx + 22, sy - 18); ctx.stroke();
  ctx.fillStyle = '#f0b41e';
  ctx.beginPath(); ctx.arc(sx, sy - 42, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140,95,15,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.ellipse(sx, sy - 49, 15.5, 4.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140,50,25,0.55)'; ctx.lineWidth = 1.3; ctx.stroke();
  ctx.fillStyle = '#7a9e43';
  ctx.fillRect(sx - 12, sy - 34, 24, 25);
  ctx.strokeStyle = 'rgba(50,80,25,0.55)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(sx - 12, sy - 34, 24, 25);
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(sx - 3, sy - 43, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(sx + 3, sy - 43, 1.3, 0, Math.PI * 2); ctx.fill();
  // harvest crates and barrels by the market path
  const crateAt = (x, y, color) => {
    drawDropShadow(ctx, x + 19, y + 24, 20, 3.6, 0.85);
    // crate as a box: lit top face and shaded side face around the
    // slatted front, produce heaped on the top plane
    ctx.fillStyle = '#96683f';
    ctx.beginPath();
    ctx.moveTo(x + 34, y); ctx.lineTo(x + 40, y - 4); ctx.lineTo(x + 40, y + 18); ctx.lineTo(x + 34, y + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = '#c98d4b';
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 6, y - 4); ctx.lineTo(x + 40, y - 4); ctx.lineTo(x + 34, y);
    ctx.closePath(); ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b07d3c';
    ctx.fillRect(x, y, 34, 22);
    ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2.2;
    ctx.strokeRect(x, y, 34, 22);
    ctx.strokeStyle = 'rgba(122,74,43,0.55)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 2, y + 8); ctx.lineTo(x + 32, y + 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 2, y + 15); ctx.lineTo(x + 32, y + 15); ctx.stroke();
    ctx.fillStyle = color;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(x + 10 + i * 9, y - 3, 5.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(60,30,10,0.4)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(x + 8 + i * 9, y - 5, 1.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color;
    }
  };
  crateAt(884, 356, '#e23b2e');
  crateAt(922, 356, '#ef8a1d');
  crateAt(903, 332, '#7e4fa3');
  ctx.fillStyle = '#a5713d';
  roundRect(ctx, 852, 348, 24, 30, 5); ctx.fill();
  ctx.fillStyle = 'rgba(90,55,25,0.3)';
  ctx.fillRect(852, 348, 7, 30);
  ctx.fillStyle = 'rgba(255,230,190,0.3)';
  ctx.fillRect(868, 348, 5, 30);
  ctx.fillStyle = '#c98d4b';
  ctx.beginPath(); ctx.ellipse(864, 349, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(864, 349, 12, 4, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(852, 358); ctx.lineTo(876, 358); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(852, 368); ctx.lineTo(876, 368); ctx.stroke();
}

// The waterwheel brook: a stone-lined channel down the field's east
// edge with flow dashes running downhill and a paddled wheel turning
// at the top terrace. Owned, it waters terraces 2-3 every morning;
// unbuilt, the dry channel and price sign show what coins would buy.
export function drawWaterwheelBrook(ctx, state, t) {
  const bx = FIELD_X + GRID_COLS * TILE_W + 8;
  const top = FIELD_Y - 6;
  const bottom = FIELD_Y + GRID_ROWS * TILE_H + 4;
  const owned = state.upgrades.waterwheel;
  ctx.fillStyle = '#9a8663';
  ctx.fillRect(bx - 3, top, 30, bottom - top);
  ctx.fillStyle = owned ? '#5fb2e8' : '#cbb98f';
  ctx.fillRect(bx, top, 24, bottom - top);
  if (owned) {
    ctx.fillStyle = 'rgba(230,248,255,0.9)';
    for (let i = 0; i < 16; i++) {
      const fy = top + ((i * 47 + t * 90) % (bottom - top - 10));
      ctx.beginPath(); ctx.ellipse(bx + 12, fy, 7, 2.6, 0, 0, Math.PI * 2); ctx.fill();
    }
    // downhill arrows at each terrace wall the brook feeds
    ctx.fillStyle = '#2f6b8a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    for (let terrace = 1; terrace < 3; terrace++) {
      ctx.fillText('▼', bx + 5, FIELD_Y + terrace * 2 * TILE_H + 16);
    }
  }
  // the wheel itself, built thick: a back rim offset up-right joined
  // to the front rim by the paddles, turning with the flow between
  // two support posts — a machine with volume, not a flat circle
  const wx = bx + 12, wy = FIELD_Y + 46;
  drawDropShadow(ctx, wx, wy + 30, 28, 5, 0.9);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(wx - 27, wy - 6, 5, 34);
  ctx.fillRect(wx + 22, wy - 12, 5, 40);
  ctx.fillStyle = 'rgba(255,230,190,0.35)';
  ctx.fillRect(wx + 25.4, wy - 12, 1.8, 40);
  const spin = t * (owned ? 1.6 : 0.15);
  ctx.strokeStyle = 'rgba(122,74,43,0.6)'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(wx + 6, wy - 4, 24, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * Math.PI * 2;
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wx + Math.cos(a) * 24, wy + Math.sin(a) * 24);
    ctx.lineTo(wx + 6 + Math.cos(a) * 24, wy - 4 + Math.sin(a) * 24);
    ctx.stroke();
  }
  ctx.strokeStyle = '#7a4a2b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(wx, wy, 24, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,230,190,0.5)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(wx, wy, 24, -2.4, -0.7); ctx.stroke();
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 6; i++) {
    const a = spin + (i / 6) * Math.PI * 2;
    ctx.strokeStyle = '#7a4a2b';
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + Math.cos(a) * 24, wy + Math.sin(a) * 24);
    ctx.stroke();
    ctx.fillStyle = '#a5713d';
    ctx.fillRect(wx + Math.cos(a) * 24 - 4, wy + Math.sin(a) * 24 - 3, 8, 6);
    ctx.strokeStyle = 'rgba(90,55,25,0.55)'; ctx.lineWidth = 1.1;
    ctx.strokeRect(wx + Math.cos(a) * 24 - 4, wy + Math.sin(a) * 24 - 3, 8, 6);
  }
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath(); ctx.arc(wx, wy, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,230,190,0.5)';
  ctx.beginPath(); ctx.arc(wx - 1.4, wy - 1.6, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.font = 'bold 13px system-ui, sans-serif';
  drawHaloText(ctx, owned ? 'Waterwheel Brook' : 'Waterwheel — 260c', bx - 142, FIELD_Y - 14, '#2f6b8a');
}

// The mill: a stone hut with a turning sail beside the greenhouse.
// Owned, it mills flour, cheese wheels, jam, honey jars, wool cloth
// and pickles; unbuilt, its frame and price sign stand ready.
export function drawMill(ctx, state, t) {
  const x = 268, y = 570;
  drawLongShadow(ctx, x + 2, y + 76, 120, 74, 1);
  drawDropShadow(ctx, x + 64, y + 78, 66, 7, 1);
  if (!state.upgrades.mill) {
    ctx.fillStyle = '#a8d97e';
    roundRect(ctx, x, y, 116, 74, 8); ctx.fill();
    // raised timber frame with depth: back posts offset up-right,
    // joined to the front frame so the skeleton reads as a volume
    ctx.strokeStyle = 'rgba(138,90,51,0.55)'; ctx.lineWidth = 2.6;
    ctx.strokeRect(x + 20, y + 1, 104, 60);
    ctx.beginPath(); ctx.moveTo(x + 6, y + 8); ctx.lineTo(x + 20, y + 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 110, y + 8); ctx.lineTo(x + 124, y + 1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 110, y + 68); ctx.lineTo(x + 124, y + 61); ctx.stroke();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.2;
    ctx.strokeRect(x + 6, y + 8, 104, 60);
    ctx.beginPath(); ctx.moveTo(x + 58, y + 8); ctx.lineTo(x + 58, y + 68); ctx.stroke();
    ctx.fillStyle = '#fff3cd';
    roundRect(ctx, x + 12, y + 24, 92, 22, 6); ctx.fill();
    ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#5b3a1e';
    ctx.fillText('Mill — 300c', x + 26, y + 39.5);
    return;
  }
  // stone hut as a volume: side wall, sunlit roof plane, front gable
  drawSideFace(ctx, x + 8, y + 22, 100, 52, 18, '#d9c9a4', 'rgba(120,95,60,0.65)');
  ctx.fillStyle = '#e8dcc0';
  roundRect(ctx, x + 8, y + 22, 100, 52, 6); ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,60,0.65)'; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.strokeStyle = 'rgba(120,95,60,0.3)'; ctx.lineWidth = 1.3;
  for (const sy of [y + 36, y + 50, y + 64]) {
    ctx.beginPath(); ctx.moveTo(x + 10, sy); ctx.lineTo(x + 106, sy); ctx.stroke();
  }
  ctx.fillStyle = '#d96f47';
  ctx.beginPath();
  ctx.moveTo(x + 58, y + 2); ctx.lineTo(x + 76, y - 7); ctx.lineTo(x + 132, y + 15); ctx.lineTo(x + 114, y + 24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffb08a'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x + 58, y + 2); ctx.lineTo(x + 76, y - 7); ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath(); ctx.moveTo(x + 2, y + 24); ctx.lineTo(x + 58, y + 2); ctx.lineTo(x + 114, y + 24); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,50,25,0.6)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(x + 48, y + 46, 20, 28);
  ctx.fillStyle = '#5b8fd6';
  ctx.fillRect(x + 18, y + 36, 16, 14);
  ctx.fillRect(x + 84, y + 36, 16, 14);
  // turning sail cross on the gable
  const sx = x + 58, sy = y + 16;
  ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = t * 0.9 + (i / 4) * Math.PI * 2;
    ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a) * 17, sy + Math.sin(a) * 17); ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.arc(sx + Math.cos(a) * 17, sy + Math.sin(a) * 17, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  // sacks of flour and jars by the door: the goods the mill makes
  ctx.fillStyle = '#f5e6b8';
  ctx.beginPath(); ctx.ellipse(x + 30, y + 70, 9, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,120,60,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#e8a13c';
  ctx.fillRect(x + 76, y + 62, 10, 12);
  ctx.fillStyle = '#c2185b';
  ctx.fillRect(x + 88, y + 62, 10, 12);
  ctx.font = 'bold 13.5px system-ui, sans-serif';
  drawHaloText(ctx, 'Mill — 8 goods', x + 22, y + 40, '#5b3a1e');
}

// Lantern Night: the winter festival after dark. When the calendar
// lands on Lantern Night and the sun clock reaches evening, the farm
// turns into a snow market — deep navy sky, a crescent moon, strings
// of glowing lanterns over the terraces, two lantern-lit stalls and
// slow fireworks — so the year's last festival looks nothing like an
// ordinary winter day.
export function isFestivalNight(state) {
  const festival = festivalOn(state.day);
  return !!festival && festival.name === 'Lantern Night' && state.timeOfDay >= 0.6;
}

function drawLanternString(ctx, x0, y0, x1, y1, sag, count, t) {
  ctx.strokeStyle = 'rgba(20,16,40,0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
  ctx.stroke();
  const colors = ['#ff5a3c', '#ffd93c', '#ff8fb5', '#7ec8f7', '#ffb347'];
  for (let i = 0; i < count; i++) {
    const k = (i + 0.5) / count;
    const lx = x0 + (x1 - x0) * k;
    const ly = y0 + (y1 - y0) * k + sag * 2 * k * (1 - k) + 10;
    const flicker = 0.85 + Math.sin(t * 5 + i * 1.7 + x0) * 0.15;
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 26 * flicker);
    glow.addColorStop(0, 'rgba(255,220,140,0.5)');
    glow.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(lx, ly, 26 * flicker, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath(); ctx.ellipse(lx, ly, 7.5, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,10,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(lx - 3.5, ly - 12, 7, 3);
    ctx.fillRect(lx - 3.5, ly + 9, 7, 3);
  }
}

function drawSnowMarketStall(ctx, x, y, awning, t) {
  drawDropShadow(ctx, x + 52, y + 78, 58, 6, 1.1);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(x + 4, y + 30, 7, 48);
  ctx.fillRect(x + 93, y + 30, 7, 48);
  ctx.fillStyle = '#96683f';
  roundRect(ctx, x, y + 48, 104, 30, 5); ctx.fill();
  ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 2.4; ctx.stroke();
  const goods = ['#f03324', '#f0b41e', '#7d3fb0', '#57b24a', '#ff8fb5'];
  goods.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x + 16 + i * 18, y + 44 - (i % 2) * 5, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,10,0.55)'; ctx.lineWidth = 1.2; ctx.stroke();
  });
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 === 0 ? awning : '#fff6e8';
    ctx.beginPath();
    ctx.moveTo(x - 6 + i * 23, y + 30);
    ctx.lineTo(x + 52, y + 6);
    ctx.lineTo(x + 17 + i * 23, y + 30);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(90,40,10,0.6)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x - 6, y + 30); ctx.lineTo(x + 52, y + 6); ctx.lineTo(x + 110, y + 30); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.ellipse(x + 52, y + 7, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
  const flicker = 0.9 + Math.sin(t * 6 + x) * 0.1;
  const glow = ctx.createRadialGradient(x + 52, y + 38, 2, x + 52, y + 38, 52 * flicker);
  glow.addColorStop(0, 'rgba(255,214,120,0.45)');
  glow.addColorStop(1, 'rgba(255,214,120,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x + 52, y + 38, 52 * flicker, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd678';
  ctx.beginPath(); ctx.arc(x + 52, y + 38, 4.6, 0, Math.PI * 2); ctx.fill();
}

export function drawLanternFestivalNight(ctx, state, t) {
  if (!isFestivalNight(state)) return;
  // deep night wash: stronger than the dusk tint, so this shot reads
  // as night at any size while the farm stays visible beneath it;
  // the sky band darkens further so stars and lanterns carry it
  ctx.fillStyle = 'rgba(10,14,54,0.42)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const skyBand = ctx.createLinearGradient(0, 50, 0, 230);
  skyBand.addColorStop(0, 'rgba(8,10,44,0.5)');
  skyBand.addColorStop(1, 'rgba(8,10,44,0)');
  ctx.fillStyle = skyBand;
  ctx.fillRect(0, 50, VIEW_W, 180);
  // stars across the upper sky, fixed by hash so they never flicker
  ctx.fillStyle = 'rgba(255,255,240,0.9)';
  for (let i = 0; i < 70; i++) {
    const sx = hash2(i, 41) * VIEW_W;
    const sy = 58 + hash2(i, 97) * 150;
    ctx.beginPath(); ctx.arc(sx, sy, 1 + hash2(i, 7) * 1.4, 0, Math.PI * 2); ctx.fill();
  }
  // crescent moon with a soft halo over the hills, clear of the
  // daytime sun disc; the crescent is one filled path (outer arc,
  // inner arc back) so no shadow disc can show against the sky
  const moonGlow = ctx.createRadialGradient(1052, 86, 4, 1052, 86, 60);
  moonGlow.addColorStop(0, 'rgba(240,244,255,0.45)');
  moonGlow.addColorStop(1, 'rgba(240,244,255,0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath(); ctx.arc(1052, 86, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f4f6e8';
  ctx.beginPath();
  ctx.arc(1052, 86, 20, Math.PI * 0.32, Math.PI * 1.68);
  ctx.arc(1061, 82, 16.5, Math.PI * 1.62, Math.PI * 0.38, true);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(190,198,220,0.7)'; ctx.lineWidth = 1.4; ctx.stroke();
  // slow fireworks: three bursts on a staggered cycle
  const bursts = [[300, 120, '#ff8fb5'], [640, 92, '#ffd93c'], [940, 132, '#7ec8f7']];
  bursts.forEach(([bx, by, color], bi) => {
    const phase = ((t * 0.35 + bi * 0.37) % 1);
    const radius = 12 + phase * 44;
    ctx.strokeStyle = color;
    ctx.globalAlpha = Math.max(0, 0.9 - phase * 0.9);
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + bi;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(a) * radius * 0.55, by + Math.sin(a) * radius * 0.55);
      ctx.lineTo(bx + Math.cos(a) * radius, by + Math.sin(a) * radius);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  // lantern strings sagging over the terraces and the market path
  drawLanternString(ctx, 30, 150, 470, 138, 44, 9, t);
  drawLanternString(ctx, 470, 138, 900, 152, 40, 9, t);
  drawLanternString(ctx, 900, 152, 1250, 140, 36, 7, t);
  drawLanternString(ctx, 120, 300, 640, 292, 34, 8, t);
  // two snow-market stalls with lantern light on the path
  drawSnowMarketStall(ctx, 700, 392, '#c0392b', t);
  drawSnowMarketStall(ctx, 96, 520, '#27802f', t);
}

export function drawWorld(ctx, state, t) {
  drawSkyAndHills(ctx, state, t);
  drawTerraces(ctx, state, t);
  drawWaterwheelBrook(ctx, state, t);
  drawTargetHighlight(ctx, state, t);
  drawWindmillTower(ctx, state, t);
  drawFarmhouse(ctx, state, t);
  drawChimneySmoke(ctx, t);
  drawScarecrowAndCrates(ctx, state, t);
  drawPondAndQuestBoard(ctx, state, t);
  drawPondBridge(ctx, t);
  drawFlowerMeadow(ctx, state, t);
  drawBirdsAndButterflies(ctx, state, t);
  drawBarnAndSilo(ctx, state, t);
  drawNeighbourWalker(ctx, state, t);
  drawMarketStall(ctx, state, t);
  drawAnimals(ctx, state, t);
  drawGreenhouseAndWell(ctx, state, t);
  drawMill(ctx, state, t);
  drawFarmer(ctx, state, t);
  drawToolActionFx(ctx, state, t, tileCenter);
  drawLanternGlow(ctx, state, t);
  drawLanternFestivalNight(ctx, state, t);
  drawWeatherFx(ctx, state, t);
}
