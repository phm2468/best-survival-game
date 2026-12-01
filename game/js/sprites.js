// Ember Isle — the art. Every sprite is drawn with canvas shapes in code:
// the castaway, pines and berry bushes, rocks, wolves with ember-green eyes,
// the campfire, walls and the hut, plus the little icons the HUD draws in
// the inventory bar. No image files anywhere.

'use strict';

function drawTree(ctx, x, y, s, t) {
  // A pine: trunk, three layered boughs, a sway in the wind.
  const sway = Math.sin(t * 0.9 + x * 0.05) * 1.6;
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 15 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.trunk;
  ctx.fillRect(x - 3 * s, y - 12 * s, 6 * s, 13 * s);
  ctx.fillStyle = PALETTE.leaf;
  for (let i = 0; i < 3; i++) {
    const w = (20 - i * 4.5) * s, yy = y - (12 + i * 9) * s;
    ctx.beginPath();
    ctx.moveTo(x - w + sway * i * 0.4, yy);
    ctx.lineTo(x + sway * (i + 1) * 0.4, yy - 13 * s);
    ctx.lineTo(x + w + sway * i * 0.4, yy);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = PALETTE.leafLight;
  ctx.beginPath();
  ctx.moveTo(x + sway * 1.2, y - 38 * s);
  ctx.lineTo(x - 5 * s + sway, y - 26 * s);
  ctx.lineTo(x + 5 * s + sway, y - 26 * s);
  ctx.closePath(); ctx.fill();
}

function drawBush(ctx, x, y, s, berries) {
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 13 * s, 4.5 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4c7d3a';
  ctx.beginPath(); ctx.arc(x - 6 * s, y - 4 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 6 * s, y - 4 * s, 8 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d9147';
  ctx.beginPath(); ctx.arc(x, y - 9 * s, 9 * s, 0, Math.PI * 2); ctx.fill();
  if (berries > 0) {
    ctx.fillStyle = PALETTE.berryRed;
    const dots = [[-6, -10], [3, -13], [7, -5], [-2, -6], [-9, -3]];
    for (let i = 0; i < Math.min(berries, dots.length); i++) {
      ctx.beginPath(); ctx.arc(x + dots[i][0] * s, y + dots[i][1] * s, 2.4 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawRock(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(x, y + 3, 12 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(x - 12 * s, y + 2);
  ctx.lineTo(x - 7 * s, y - 9 * s);
  ctx.lineTo(x + 2 * s, y - 13 * s);
  ctx.lineTo(x + 11 * s, y - 4 * s);
  ctx.lineTo(x + 12 * s, y + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a9aeb4';
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, y - 9 * s);
  ctx.lineTo(x + 2 * s, y - 13 * s);
  ctx.lineTo(x + 4 * s, y - 3 * s);
  ctx.lineTo(x - 4 * s, y - 2 * s);
  ctx.closePath(); ctx.fill();
}

function drawPlayer(ctx, x, y, dir, walkPhase, hurtFlash) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 14, 11, 4, 0, 0, Math.PI * 2); ctx.fill();
  const bob = Math.abs(Math.sin(walkPhase)) * 2;
  // Legs in a straw skirt, torso in a torn teal shirt.
  ctx.fillStyle = '#caa46a';
  const legSwing = Math.sin(walkPhase) * 5;
  ctx.fillRect(x - 6 + legSwing * 0.4, y + 6 - bob * 0.3, 4.5, 8);
  ctx.fillRect(x + 2 - legSwing * 0.4, y + 6 - bob * 0.3, 4.5, 8);
  ctx.fillStyle = hurtFlash > 0 ? '#e4572e' : '#2e7f86';
  ctx.beginPath(); ctx.roundRect(x - 8, y - 6 - bob, 16, 14, 4); ctx.fill();
  // Head with a shock of dark hair and a determined face.
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 12 - bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a1c';
  ctx.beginPath(); ctx.arc(x, y - 15 - bob, 7, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
  ctx.fillRect(x - 7, y - 16 - bob, 14, 3.4);
  ctx.fillStyle = '#26221e';
  const look = dir === 'left' ? -1.6 : dir === 'right' ? 1.6 : 0;
  ctx.beginPath(); ctx.arc(x - 2.6 + look, y - 11.5 - bob, 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 2.6 + look, y - 11.5 - bob, 1.1, 0, Math.PI * 2); ctx.fill();
}

function drawWolf(ctx, x, y, facing, t, night) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y + 8, 15, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  const leg = Math.sin(t * 9 + x) * 3;
  ctx.strokeStyle = '#4a4a52'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 2); ctx.lineTo(x - 10, y + 9 + leg * 0.3);
  ctx.moveTo(x + 9, y + 2); ctx.lineTo(x + 10, y + 9 - leg * 0.3);
  ctx.stroke();
  // Body and tail.
  ctx.fillStyle = '#5b5b66';
  ctx.beginPath(); ctx.roundRect(x - 15, y - 7, 30, 11, 5); ctx.fill();
  ctx.strokeStyle = '#5b5b66'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - facing * 15, y - 4);
  ctx.quadraticCurveTo(x - facing * 22, y - 8 + Math.sin(t * 5) * 2, x - facing * 24, y - 1); ctx.stroke();
  // Head with pricked ears and ember-green eyes that show in the dark.
  const hx = x + facing * 16;
  ctx.fillStyle = '#666670';
  ctx.beginPath(); ctx.roundRect(hx - 7, y - 13, 14, 10, 3); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(hx - 6, y - 12); ctx.lineTo(hx - 4, y - 18); ctx.lineTo(hx - 1, y - 12);
  ctx.moveTo(hx + 1, y - 12); ctx.lineTo(hx + 4, y - 18); ctx.lineTo(hx + 6, y - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = night ? '#8dff6a' : '#384038';
  ctx.beginPath(); ctx.arc(hx - 3, y - 8.5, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(hx + 3, y - 8.5, 1.6, 0, Math.PI * 2); ctx.fill();
  if (night) {
    ctx.fillStyle = 'rgba(141,255,106,0.25)';
    ctx.beginPath(); ctx.arc(hx - 3, y - 8.5, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hx + 3, y - 8.5, 3.6, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCampfire(ctx, x, y, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(x, y + 5, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8d9299'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y + 1, 14, 0.15, Math.PI - 0.4); ctx.stroke();
  ctx.strokeStyle = '#6e4525'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 10, y + 4); ctx.lineTo(x + 9, y - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, y + 4); ctx.lineTo(x - 9, y - 2); ctx.stroke();
  const f = 1 + Math.sin(t * 11 + x) * 0.14 + Math.sin(t * 23) * 0.07;
  ctx.fillStyle = '#e2703a';
  ctx.beginPath();
  ctx.moveTo(x - 8, y + 2);
  ctx.quadraticCurveTo(x - 6, y - 12 * f, x, y - 15 * f);
  ctx.quadraticCurveTo(x + 6, y - 12 * f, x + 8, y + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6b352';
  ctx.beginPath();
  ctx.moveTo(x - 4.5, y + 2);
  ctx.quadraticCurveTo(x - 3, y - 7 * f, x, y - 9.5 * f);
  ctx.quadraticCurveTo(x + 3, y - 7 * f, x + 4.5, y + 2);
  ctx.closePath(); ctx.fill();
}

function drawWall(ctx, x, y) {
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(x - 15, y + 9, 30, 4);
  ctx.fillStyle = '#8a6136';
  ctx.fillRect(x - 3, y - 16, 6, 28);
  ctx.fillStyle = '#b0824a';
  ctx.fillRect(x - 16, y - 12, 32, 7);
  ctx.fillRect(x - 16, y - 2, 32, 7);
  ctx.fillStyle = '#96693c';
  ctx.fillRect(x - 16, y - 5.5, 32, 1.6);
}

function drawHut(ctx, x, y) {
  // The Ember Hut: log walls, a thatch roof, one warm window. The goal.
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(x, y + 26, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6136';
  ctx.fillRect(x - 34, y - 6, 68, 32);
  ctx.fillStyle = '#75512c';
  for (let i = 0; i < 4; i++) ctx.fillRect(x - 34, y + 1 + i * 8, 68, 2);
  ctx.fillStyle = '#5d4023';
  ctx.fillRect(x - 8, y + 6, 16, 20);
  ctx.fillStyle = '#f6b352';
  ctx.fillRect(x + 16, y + 2, 10, 9);
  ctx.strokeStyle = '#5d4023'; ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 16, y + 2, 10, 9);
  ctx.beginPath(); ctx.moveTo(x + 21, y + 2); ctx.lineTo(x + 21, y + 11); ctx.stroke();
  ctx.fillStyle = '#caa46a';
  ctx.beginPath();
  ctx.moveTo(x - 44, y - 4); ctx.lineTo(x, y - 30); ctx.lineTo(x + 44, y - 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8935a';
  ctx.beginPath();
  ctx.moveTo(x - 36, y - 6); ctx.lineTo(x, y - 27); ctx.lineTo(x + 36, y - 6);
  ctx.closePath(); ctx.fill();
}

function drawItemIcon(ctx, kind, x, y, s) {
  // One inventory icon, centred on (x, y), roughly 24*s pixels across.
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  if (kind === 'log') {
    ctx.fillStyle = '#a4713a'; ctx.beginPath(); ctx.roundRect(-11, -4, 22, 8, 4); ctx.fill();
    ctx.fillStyle = '#d9b078'; ctx.beginPath(); ctx.arc(9, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#a4713a'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(9, 0, 2, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'rock') {
    ctx.fillStyle = '#9aa3a8';
    ctx.beginPath(); ctx.moveTo(-10, 6); ctx.lineTo(-6, -5); ctx.lineTo(3, -8); ctx.lineTo(10, 1); ctx.lineTo(9, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c3c9cd';
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(3, -8); ctx.lineTo(4, 0); ctx.lineTo(-3, 1); ctx.closePath(); ctx.fill();
  } else if (kind === 'berry') {
    ctx.fillStyle = '#d94f6d';
    [[-5, 2], [4, -3], [6, 5], [-2, -6], [0, 2]].forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 4.4, 0, Math.PI * 2); ctx.fill(); });
    ctx.fillStyle = '#f08ba0';
    [[-6, 0], [3, -5]].forEach(p => { ctx.beginPath(); ctx.arc(p[0], p[1], 1.5, 0, Math.PI * 2); ctx.fill(); });
  } else if (kind === 'fish') {
    ctx.fillStyle = '#7fc4d8';
    ctx.beginPath(); ctx.ellipse(-1, 0, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(13, -5); ctx.lineTo(13, 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-5, -1, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d3a44'; ctx.beginPath(); ctx.arc(-5, -1, 0.9, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'torch') {
    ctx.strokeStyle = '#7a5230'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-2, 10); ctx.lineTo(1, -2); ctx.stroke();
    ctx.fillStyle = '#e2703a';
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-4, -10, 1, -12); ctx.quadraticCurveTo(6, -9, 5, -2); ctx.quadraticCurveTo(1, 1, -4, -2); ctx.fill();
    ctx.fillStyle = '#f6d352';
    ctx.beginPath(); ctx.arc(1, -5, 2.4, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'wall') {
    ctx.fillStyle = '#b0824a';
    ctx.fillRect(-11, -7, 22, 5.4); ctx.fillRect(-11, 1.6, 22, 5.4);
    ctx.fillStyle = '#8a6136'; ctx.fillRect(-2.4, -10, 4.8, 20);
  } else if (kind === 'bandage') {
    ctx.fillStyle = '#e8e2d4'; ctx.beginPath(); ctx.roundRect(-11, -4.6, 22, 9.2, 4.6); ctx.fill();
    ctx.fillStyle = '#d94f6d'; ctx.fillRect(-1.6, -6.4, 3.2, 12.8); ctx.fillRect(-5.4, -2.2, 10.8, 3.2);
  } else if (kind === 'fire') {
    drawCampfire(ctx, 0, 4, 1.3);
  } else if (kind === 'hut') {
    ctx.fillStyle = '#8a6136'; ctx.fillRect(-11, -1, 22, 10);
    ctx.fillStyle = '#caa46a';
    ctx.beginPath(); ctx.moveTo(-14, -1); ctx.lineTo(0, -11); ctx.lineTo(14, -1); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
