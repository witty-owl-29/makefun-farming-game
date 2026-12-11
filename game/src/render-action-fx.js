// Tool action effects for Sunmeadow Terraces: the visible proof
// that tools swing and land where aimed — a hoe arc with flying
// soil, a curved watering spray onto the target tile, a scythe
// sweep with a harvest pop and yield badge, seed sparkles, spray
// mist and dust at the farmer's steps.

import { CROPS } from './data-crops.js';
import { plotAt } from './state.js';

function haloText(ctx, text, x, y, size, fill) {
  ctx.font = `bold ${size}px system-ui, sans-serif`;
  ctx.strokeStyle = 'rgba(255,248,230,0.92)';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function sparkle(ctx, x, y, r, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
  ctx.moveTo(x - r, y); ctx.lineTo(x + r, y);
  ctx.stroke();
}

export function drawToolActionFx(ctx, state, t, tileCenterFn) {
  const f = state.farmer;
  const swing = Math.max(0, Math.min(1, f.swing || 0));
  if (swing <= 0.06) return;
  // dust at the farmer's steps while a swing is under way
  ctx.fillStyle = 'rgba(190,160,110,0.4)';
  for (const dx of [-11, 12]) {
    const puff = 3.4 + Math.sin(t * 9 + dx) * 1.1;
    ctx.beginPath(); ctx.ellipse(f.x + dx, f.y + 35, puff + 3, puff * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  const hand = { x: f.x + (f.dir === 'left' ? -17 : 17), y: f.y - 13 };
  if (f.tool === 'basket') {
    ctx.strokeStyle = 'rgba(255,217,60,0.8)';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(f.x, f.y + 33, 17 + Math.sin(t * 6) * 2.4, 5, 0, 0, Math.PI * 2); ctx.stroke();
    sparkle(ctx, f.x - 20, f.y - 6, 5, 'rgba(255,200,60,0.9)');
    sparkle(ctx, f.x + 22, f.y - 16, 4, 'rgba(255,200,60,0.8)');
    return;
  }
  if (f.tool === 'feed') {
    ctx.fillStyle = 'rgba(240,180,80,0.9)';
    for (let i = 0; i < 5; i++) {
      const k = (t * 1.4 + i * 0.2) % 1;
      ctx.beginPath(); ctx.arc(hand.x + 8 + k * 26, hand.y + 8 + k * k * 18, 2, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  const target = state.target;
  if (!target) return;
  const c = tileCenterFn(target.col, target.row);
  const plot = plotAt(state, target.col, target.row);
  if (f.tool === 'can') {
    // a curved spray from the can's spout landing on the target
    // tile: droplets ride the arc, splash where they land, and a
    // wet sheen spreads over the bed
    const ctrl = { x: (hand.x + c.x) / 2, y: Math.min(hand.y, c.y) - 52 };
    ctx.strokeStyle = 'rgba(120,200,250,0.4)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hand.x, hand.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, c.x, c.y + 2);
    ctx.stroke();
    for (let i = 0; i < 11; i++) {
      const k = (i / 11 + (t * 1.15) % (1 / 11)) % 1;
      const qx = (1 - k) * (1 - k) * hand.x + 2 * (1 - k) * k * ctrl.x + k * k * c.x;
      const qy = (1 - k) * (1 - k) * hand.y + 2 * (1 - k) * k * ctrl.y + k * k * (c.y + 2);
      ctx.fillStyle = 'rgba(90,175,245,0.95)';
      ctx.beginPath(); ctx.arc(qx, qy, 2.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(qx - 0.8, qy - 0.8, 1, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = 'rgba(70,140,210,0.32)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 6, 24, 7.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(160,220,255,0.85)';
    ctx.lineWidth = 2;
    for (const rr of [9, 16]) {
      ctx.beginPath(); ctx.ellipse(c.x, c.y + 6, rr + Math.sin(t * 8 + rr) * 1.6, rr * 0.32, 0, Math.PI * 1.08, Math.PI * 1.85); ctx.stroke();
    }
    return;
  }
  if (f.tool === 'hoe') {
    // the swing arc sweeps through the target tile and soil
    // particles fly where the blade bites
    const sweep = -0.9 + swing * 1.7;
    ctx.strokeStyle = 'rgba(255,240,200,0.85)';
    ctx.lineWidth = 4.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 34, sweep - 0.55, sweep + 0.25); ctx.stroke();
    ctx.strokeStyle = 'rgba(200,160,90,0.5)';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 34, sweep - 0.4, sweep); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const k = (t * 1.7 + i * 0.13) % 1;
      const px = c.x + Math.sin(i * 2.7) * 14 * k;
      const py = c.y + 4 - Math.sin(k * Math.PI) * (10 + (i % 3) * 4);
      ctx.fillStyle = i % 2 ? '#8a5a33' : '#6d4525';
      ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (f.tool === 'scythe') {
    // a wide sweep, a starburst pop on the ripe crop, fruit
    // arcing toward the basket and the yield badge
    const sweep = -1.1 + swing * 2;
    ctx.strokeStyle = 'rgba(240,248,255,0.9)';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 38, sweep - 0.6, sweep + 0.3); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,210,240,0.45)';
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(hand.x, hand.y, 38, sweep - 0.45, sweep); ctx.stroke();
    ctx.strokeStyle = '#ffd93c';
    ctx.lineWidth = 2.6;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + t * 2;
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(a) * 9, c.y - 6 + Math.sin(a) * 9);
      ctx.lineTo(c.x + Math.cos(a) * 16, c.y - 6 + Math.sin(a) * 16);
      ctx.stroke();
    }
    if (plot && plot.crop) {
      const crop = CROPS[plot.crop];
      const FRUIT_KINDS = ['round', 'cluster', 'berry', 'big'];
      let yieldCount = plot.fertilized ? 3 : 2;
      if (state.upgrades.basket2) yieldCount += 1;
      if (state.upgrades.orchard && FRUIT_KINDS.includes(crop.fruit)) yieldCount += 1;
      for (let i = 0; i < 3; i++) {
        const k = (t * 1.1 + i * 0.22) % 1;
        const px = c.x + (f.x - c.x) * k;
        const py = c.y - 8 + (f.y + 6 - c.y) * k - Math.sin(k * Math.PI) * 26;
        ctx.fillStyle = crop.ripe;
        ctx.beginPath(); ctx.arc(px, py, 4.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(70,35,10,0.55)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      haloText(ctx, `+${yieldCount} ${crop.name}`, c.x + 16, c.y - 22, 17, '#27802f');
    }
    return;
  }
  if (f.tool === 'seeds') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rr = 13 + Math.sin(t * 5 + i) * 2.4;
      sparkle(ctx, c.x + Math.cos(a) * rr, c.y - 4 + Math.sin(a) * rr * 0.5, 4, 'rgba(140,220,110,0.95)');
    }
    ctx.fillStyle = 'rgba(140,220,110,0.3)';
    ctx.beginPath(); ctx.ellipse(c.x, c.y + 6, 18, 5.4, 0, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (f.tool === 'spray') {
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.9 + i * 0.17) % 1;
      const px = hand.x + (c.x - hand.x) * k + Math.sin(i * 3) * 5;
      const py = hand.y + (c.y - hand.y) * k - Math.sin(k * Math.PI) * 14;
      ctx.fillStyle = `rgba(200,240,220,${0.55 - k * 0.3})`;
      ctx.beginPath(); ctx.arc(px, py, 4 + k * 6, 0, Math.PI * 2); ctx.fill();
    }
    sparkle(ctx, c.x, c.y - 8, 5, 'rgba(120,230,180,0.9)');
  }
}
