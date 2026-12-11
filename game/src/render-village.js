// Village life for Sunmeadow Terraces: the windmill tower turning
// over the farmhouse, the big barn and silo in the farmyard corner,
// a plank bridge over the duck pond, the Sunmeadow flower border,
// chimney smoke, birds, butterflies and a neighbour walking the
// path — the living details around the working farm.

import { seasonOf } from './data-world.js';

function hash2(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}

function shadow(ctx, cx, cy, rx, ry) {
  ctx.fillStyle = 'rgba(46,32,10,0.18)';
  ctx.beginPath(); ctx.ellipse(cx - rx * 0.14, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(46,32,10,0.2)';
  ctx.beginPath(); ctx.ellipse(cx - rx * 0.05, cy - ry * 0.2, rx * 0.6, ry * 0.6, 0, 0, Math.PI * 2); ctx.fill();
}

// Soft smoke puffs drifting from the farmhouse chimney, kept below
// the top HUD bar so the plume reads without touching the panel.
export function drawChimneySmoke(ctx, t) {
  for (let i = 0; i < 4; i++) {
    const drift = ((t * 6 + i * 11) % 26);
    const px = 166 + drift * 0.9;
    const py = 66 - drift * 0.16 + Math.sin(t * 1.4 + i * 2) * 1.4;
    const r = 4.6 + drift * 0.16;
    ctx.fillStyle = `rgba(255,255,255,${0.72 - drift * 0.016})`;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(170,180,195,0.4)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
}

// Three birds crossing the top-right sky and two butterflies over
// the flower border: motion that makes the farm feel inhabited.
export function drawBirdsAndButterflies(ctx, state, t) {
  ctx.strokeStyle = 'rgba(60,70,95,0.85)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const bx = 1030 + i * 52 + Math.sin(t * 0.7 + i * 2) * 12;
    const by = 76 + i * 13 + Math.cos(t * 1.1 + i) * 3;
    const flap = 4.5 + Math.sin(t * 7 + i * 2.4) * 2.2;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap * 0.4);
    ctx.quadraticCurveTo(bx - 4, by - flap, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - flap, bx + 9, by + flap * 0.4);
    ctx.stroke();
  }
  if (seasonOf(state.day).season.id === 'winter') return;
  for (let i = 0; i < 2; i++) {
    const bx = 470 + i * 90 + Math.sin(t * 1.3 + i * 3) * 26;
    const by = 556 + Math.cos(t * 1.9 + i * 2) * 5;
    const flap = 0.55 + Math.abs(Math.sin(t * 9 + i * 2)) * 0.5;
    ctx.fillStyle = i === 0 ? '#f28bb4' : '#7ec8f7';
    ctx.beginPath(); ctx.ellipse(bx - 4.4 * flap, by, 4.6 * flap, 3.2, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx + 4.4 * flap, by, 4.6 * flap, 3.2, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(70,40,20,0.7)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.fillStyle = '#4a2c10';
    ctx.beginPath(); ctx.ellipse(bx, by, 1.4, 3.4, 0, 0, Math.PI * 2); ctx.fill();
  }
}

// The windmill tower between farmhouse and goal banner: a tapered
// stone tower with a turning four-sail cross, its blades clear of
// the banner, the toast and the field's top wall.
export function drawWindmillTower(ctx, state, t) {
  const cx = 298, baseY = 188;
  shadow(ctx, cx, baseY + 4, 26, 5);
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath();
  ctx.moveTo(cx - 15, baseY); ctx.lineTo(cx - 9, 100); ctx.lineTo(cx + 9, 100); ctx.lineTo(cx + 15, baseY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,60,0.7)';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,250,230,0.35)';
  ctx.beginPath();
  ctx.moveTo(cx + 3, 100); ctx.lineTo(cx + 9, 100); ctx.lineTo(cx + 15, baseY); ctx.lineTo(cx + 8, baseY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,60,0.35)';
  ctx.lineWidth = 1.3;
  for (const sy of [124, 148, 172]) {
    ctx.beginPath(); ctx.moveTo(cx - 13 + (sy - 100) * 0.06, sy); ctx.lineTo(cx + 13 - (sy - 100) * 0.06, sy); ctx.stroke();
  }
  ctx.fillStyle = '#5b8fd6';
  ctx.fillRect(cx - 5, 112, 10, 12);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(cx - 5, 112, 10, 12);
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(cx - 6, baseY - 22, 12, 22);
  ctx.strokeStyle = '#5f3c1e';
  ctx.strokeRect(cx - 6, baseY - 22, 12, 22);
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(cx - 13, 100); ctx.lineTo(cx, 86); ctx.lineTo(cx + 13, 100);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,50,25,0.6)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  const hubY = 94;
  const spin = t * 0.8;
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = spin + (i / 4) * Math.PI * 2 + 0.4;
    const tipX = cx + Math.cos(a) * 24;
    const tipY = hubY + Math.sin(a) * 24;
    ctx.beginPath(); ctx.moveTo(cx, hubY); ctx.lineTo(tipX, tipY); ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX + Math.cos(a + 1.9) * 9, tipY + Math.sin(a + 1.9) * 9);
    ctx.lineTo(cx + Math.cos(a) * 15 + Math.cos(a + 1.9) * 9, hubY + Math.sin(a) * 15 + Math.sin(a + 1.9) * 9);
    ctx.lineTo(cx + Math.cos(a) * 15, hubY + Math.sin(a) * 15);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(138,90,51,0.6)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 3;
  }
  ctx.fillStyle = '#5b3a1e';
  ctx.beginPath(); ctx.arc(cx, hubY, 4, 0, Math.PI * 2); ctx.fill();
}

// The big barn and silo anchoring the farmyard corner below the
// pen: gambrel roof, cross-braced doors, a hay bale, and the silo's
// banded cylinder with its dome and ladder.
export function drawBarnAndSilo(ctx, state, t) {
  const bx = 1090, by = 586, bw = 134, bh = 70;
  shadow(ctx, bx + bw / 2, by + bh + 4, 78, 7);
  ctx.fillStyle = '#d9a06a';
  ctx.beginPath();
  ctx.moveTo(bx + bw, by + 26); ctx.lineTo(bx + bw + 10, by + 20); ctx.lineTo(bx + bw + 10, by + bh - 6); ctx.lineTo(bx + bw, by + bh);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(122,74,43,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#c65b39';
  ctx.beginPath();
  ctx.moveTo(bx + bw / 2, by); ctx.lineTo(bx + bw / 2 + 10, by - 6); ctx.lineTo(bx + bw + 14, by + 20); ctx.lineTo(bx + bw + 4, by + 26);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b07a';
  ctx.fillRect(bx, by + 26, bw, bh - 26);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(bx, by + 26, bw, bh - 26);
  ctx.strokeStyle = 'rgba(138,90,51,0.4)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(bx + i * 27, by + 26); ctx.lineTo(bx + i * 27, by + bh); ctx.stroke();
  }
  ctx.fillStyle = '#b34a2e';
  ctx.beginPath();
  ctx.moveTo(bx - 4, by + 28); ctx.lineTo(bx + 22, by + 8); ctx.lineTo(bx + bw / 2, by); ctx.lineTo(bx + bw - 22, by + 8); ctx.lineTo(bx + bw + 4, by + 28);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,45,20,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = '#ffb08a';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(bx + 22, by + 8); ctx.lineTo(bx + bw / 2, by); ctx.lineTo(bx + bw - 22, by + 8); ctx.stroke();
  if (seasonOf(state.day).season.id === 'winter') {
    ctx.fillStyle = '#f4f9fc';
    ctx.beginPath();
    ctx.moveTo(bx + 22, by + 8); ctx.lineTo(bx + bw / 2, by); ctx.lineTo(bx + bw - 22, by + 8);
    ctx.lineTo(bx + bw - 30, by + 10); ctx.lineTo(bx + bw / 2, by + 3); ctx.lineTo(bx + 30, by + 10);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(bx + bw / 2 - 10, by + 30, 20, 13);
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2;
  ctx.strokeRect(bx + bw / 2 - 10, by + 30, 20, 13);
  ctx.beginPath(); ctx.moveTo(bx + bw / 2, by + 30); ctx.lineTo(bx + bw / 2, by + 43); ctx.stroke();
  const doorX = bx + bw / 2 - 24, doorY = by + bh - 29;
  ctx.fillStyle = '#a5713d';
  ctx.fillRect(doorX, doorY, 48, 29);
  ctx.strokeStyle = '#6d4a2f';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(doorX, doorY, 48, 29);
  ctx.beginPath(); ctx.moveTo(doorX + 24, doorY); ctx.lineTo(doorX + 24, doorY + 29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(doorX, doorY); ctx.lineTo(doorX + 24, doorY + 29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(doorX + 24, doorY); ctx.lineTo(doorX, doorY + 29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(doorX + 24, doorY); ctx.lineTo(doorX + 48, doorY + 29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(doorX + 48, doorY); ctx.lineTo(doorX + 24, doorY + 29); ctx.stroke();
  ctx.fillStyle = '#f2c94c';
  ctx.beginPath(); ctx.arc(bx + 13, by + bh - 9, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(160,120,30,0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath(); ctx.arc(bx + 13, by + bh - 9, 4.4, 0, Math.PI * 2); ctx.stroke();
  const sx = 1230, sy = 574, sw = 36, sh = 82;
  shadow(ctx, sx + sw / 2, sy + sh + 4, 26, 5);
  ctx.fillStyle = '#d7dde3';
  ctx.fillRect(sx, sy + 12, sw, sh - 12);
  ctx.strokeStyle = 'rgba(90,105,120,0.65)';
  ctx.lineWidth = 2;
  ctx.strokeRect(sx, sy + 12, sw, sh - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(sx + 22, sy + 12, 8, sh - 12);
  ctx.strokeStyle = 'rgba(90,105,120,0.45)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(sx, sy + 12 + i * 17); ctx.lineTo(sx + sw, sy + 12 + i * 17); ctx.stroke();
  }
  ctx.fillStyle = '#aab6c0';
  ctx.beginPath(); ctx.ellipse(sx + sw / 2, sy + 12, sw / 2, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,105,120,0.65)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.strokeStyle = '#6d7a86';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(sx + 8, sy + 20); ctx.lineTo(sx + 8, sy + sh - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(sx + 15, sy + 20); ctx.lineTo(sx + 15, sy + sh - 4); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(sx + 8, sy + 28 + i * 13); ctx.lineTo(sx + 15, sy + 28 + i * 13); ctx.stroke();
  }
}

// A short plank bridge over the duck pond's north rim, clear of
// the ducks and the feather badge below it.
export function drawPondBridge(ctx, t) {
  const x0 = 752, y0 = 440, x1 = 820, y1 = 430;
  ctx.strokeStyle = 'rgba(46,32,10,0.2)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x0, y0 + 8);
  ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 12, x1, y1 + 8);
  ctx.stroke();
  ctx.fillStyle = '#7a4a2b';
  ctx.fillRect(x0 - 3, y0 - 2, 6, 14);
  ctx.fillRect(x1 - 3, y1 - 2, 6, 14);
  for (let i = 0; i < 7; i++) {
    const k = i / 6;
    const px = x0 + (x1 - x0) * k;
    const py = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 9;
    ctx.fillStyle = i % 2 === 0 ? '#c98d4b' : '#b07d3c';
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.14 + k * 0.1);
    ctx.fillRect(-6, -3, 12, 7);
    ctx.strokeStyle = 'rgba(90,55,25,0.6)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-6, -3, 12, 7);
    ctx.restore();
  }
  ctx.strokeStyle = '#8a5a33';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0 - 8);
  ctx.quadraticCurveTo((x0 + x1) / 2, y0 - 22, x1, y1 - 8);
  ctx.stroke();
  for (const k of [0.08, 0.5, 0.92]) {
    const px = x0 + (x1 - x0) * k;
    const py = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 9;
    ctx.beginPath(); ctx.moveTo(px, py - 2); ctx.lineTo(px, py - 11); ctx.stroke();
  }
}

// The Sunmeadow flower border along the field's south edge: two
// planted segments of bright blooms (snowdrops in winter) that
// give the farm its own colour accent below the terraces.
export function drawFlowerMeadow(ctx, state, t) {
  const winter = seasonOf(state.day).season.id === 'winter';
  const colors = winter ? ['#ffffff', '#ffe9f4', '#d9ecff'] : ['#f02a5e', '#ffd93c', '#7d3fb0', '#ff8fb5', '#ffffff', '#ff7a3c'];
  const segments = [[44, 260], [408, 536]];
  for (const [x0, x1] of segments) {
    ctx.fillStyle = winter ? 'rgba(255,255,255,0.5)' : 'rgba(70,140,55,0.35)';
    ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, 569, (x1 - x0) / 2, 6, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 46; i++) {
      const fx = x0 + hash2(i, x0) * (x1 - x0);
      const fy = 563 + hash2(i, 7) * 9;
      const sway = Math.sin(t * 2 + i) * 0.7;
      ctx.strokeStyle = winter ? '#7fae7a' : '#4c9440';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(fx, fy + 4); ctx.lineTo(fx + sway, fy); ctx.stroke();
      ctx.fillStyle = colors[i % colors.length];
      const r = 2.4 + hash2(i, 3) * 1.1;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(fx + sway + Math.cos(a) * r * 0.7, fy + Math.sin(a) * r * 0.7, r * 0.62, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath(); ctx.arc(fx + sway, fy, r * 0.4, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// A neighbour walking the path between pond and pen with a basket,
// bobbing as she goes — village life beyond the market stall.
export function drawNeighbourWalker(ctx, state, t) {
  const wx = 878 + Math.sin(t * 0.35) * 20;
  const wy = 394 + Math.abs(Math.sin(t * 4.2)) * -2;
  shadow(ctx, wx, wy + 34, 16, 4);
  const step = Math.sin(t * 4.2) * 4;
  ctx.fillStyle = '#4a58b0';
  ctx.fillRect(wx - 8 + step * 0.4, wy + 16, 6, 16);
  ctx.fillRect(wx + 2 - step * 0.4, wy + 16, 6, 16);
  ctx.fillStyle = '#e86a92';
  ctx.beginPath();
  ctx.moveTo(wx - 10, wy + 18); ctx.lineTo(wx - 7, wy - 8); ctx.lineTo(wx + 7, wy - 8); ctx.lineTo(wx + 10, wy + 18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(140,40,80,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath(); ctx.arc(wx, wy - 16, 8.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(150,95,40,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath(); ctx.arc(wx, wy - 20, 8.6, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath(); ctx.arc(wx - 3, wy - 16, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(wx + 3, wy - 16, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2c48d';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(wx + 8, wy - 4); ctx.lineTo(wx + 15, wy + 6); ctx.stroke();
  ctx.strokeStyle = '#a5713d';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(wx + 17, wy + 8, 7, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#c98d4b';
  ctx.fillRect(wx + 10, wy + 8, 14, 9);
  ctx.strokeStyle = '#7a4a2b';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(wx + 10, wy + 8, 14, 9);
  ctx.fillStyle = '#f03324';
  ctx.beginPath(); ctx.arc(wx + 14, wy + 7, 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f5d13d';
  ctx.beginPath(); ctx.arc(wx + 20, wy + 7, 3, 0, Math.PI * 2); ctx.fill();
}
