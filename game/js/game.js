// Ember Isle — the game: a castaway on a small island. Gather wood, stone,
// berries and fish by day; craft torches, walls, bandages and a campfire;
// keep the wolves outside the firelight at night; and raise the Ember Hut
// to win. Starve, or be caught in the dark, and the island wins.
//
// Controls: WASD / arrows move · E or click gathers and fishes · 1–8 pick
// an inventory slot · Space uses the selected food or bandage · T G B F H
// craft · click places a selected wall or campfire · P pause · R restart.

'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W; lightCanvas.height = VIEW_H;
const lightCtx = lightCanvas.getContext('2d');

const S = {
  mode: 'title',           // title | play | won | lost
  world: null,
  player: null,
  inv: {},
  placed: [],              // {kind:'campfire'|'wall'|'hut', x, y}
  wolves: [],
  floats: [],              // {x, y, text, colour, life}
  phase: 0.08,             // 0..1 through the day; 0 = dawn
  day: 1,
  time: 0,
  selected: 0,             // inventory slot index
  hutPending: false,
  wasNight: false,
  interactCd: 0,
  fishCd: 0,
  toast: '',
  toastLife: 0,
  paused: false,
  cam: { x: 0, y: 0 },
  mouse: { x: VIEW_W / 2, y: VIEW_H / 2, wx: 0, wy: 0 },
  keys: {},
  craftRects: [],
  slotRects: [],
};

function resetInventory() {
  S.inv = {};
  for (const id of SLOT_ORDER) S.inv[id] = 0;
}

function startGame() {
  S.world = generateIsland(20261130);
  S.player = {
    x: S.world.spawn.x, y: S.world.spawn.y,
    health: 100, hunger: 100, stamina: 100,
    dir: 'down', walk: 0, hurtFlash: 0, moving: false,
  };
  resetInventory();
  S.placed = [];
  S.wolves = [];
  S.floats = [];
  S.phase = 0.08;
  S.day = 1;
  S.selected = 0;
  S.hutPending = false;
  S.wasNight = false;
  S.interactCd = 0;
  S.fishCd = 0;
  S.paused = false;
  S.mode = 'play';
  showToast('Day 1 — gather by day, raise the Ember Hut to shelter.');
}

function showToast(text) { S.toast = text; S.toastLife = 3.6; }
function addFloat(x, y, text, colour) {
  S.floats.push({ x, y, text, colour: colour || '#ffffff', life: 1.1 });
}
function give(item, n) { S.inv[item] = (S.inv[item] || 0) + n; }
function canAfford(cost) { return Object.entries(cost).every(([k, v]) => (S.inv[k] || 0) >= v); }
function payCost(cost) { for (const [k, v] of Object.entries(cost)) S.inv[k] -= v; }

function craft(recipe) {
  if (S.mode !== 'play') return;
  if (!canAfford(recipe.cost)) { showToast('Not enough for ' + recipe.label + '.'); return; }
  payCost(recipe.cost);
  if (recipe.item === 'hut') {
    S.hutPending = true;
    showToast('Click a clear spot of grass to raise the Ember Hut.');
  } else {
    give(recipe.item, 1);
    showToast('Crafted: ' + ITEMS[recipe.item].name + '.');
  }
  Sound.craft();
}

// --- interaction -----------------------------------------------------------

function nearestNode(maxDist) {
  let best = null, bd = maxDist;
  for (const n of S.world.nodes) {
    if (n.kind === 'bush' && n.berries <= 0) continue;
    const d = Math.hypot(n.x - S.player.x, n.y - S.player.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function shorePoint() {
  // The closest water's edge within reach, for fishing.
  const p = S.player;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    const x = p.x + Math.cos(ang) * (REACH + 8), y = p.y + Math.sin(ang) * (REACH + 8);
    if (isWater(S.world, x, y)) return { x, y };
  }
  return null;
}

function doInteract() {
  if (S.mode !== 'play' || S.interactCd > 0) return;
  const node = nearestNode(REACH + 14);
  if (node) {
    S.interactCd = 0.24;
    node.hp -= 1;
    if (node.kind === 'tree') {
      Sound.chop();
      addFloat(node.x, node.y - 44, 'chop', '#d9b078');
      if (node.hp <= 0) {
        S.world.nodes.splice(S.world.nodes.indexOf(node), 1);
        give('wood', 2); addFloat(node.x, node.y - 30, '+2 Wood', '#e8c890');
        Sound.gather();
      }
    } else if (node.kind === 'rock') {
      Sound.chop();
      addFloat(node.x, node.y - 26, 'chip', '#c3c9cd');
      if (node.hp <= 0) {
        S.world.nodes.splice(S.world.nodes.indexOf(node), 1);
        give('stone', 2); addFloat(node.x, node.y - 24, '+2 Stone', '#d5dbde');
        Sound.gather();
      }
    } else if (node.kind === 'bush') {
      const take = Math.min(2, node.berries);
      node.berries -= take;
      if (node.berries <= 0) { node.regrow = 26; node.hp = 1; }
      give('berry', take);
      addFloat(node.x, node.y - 26, '+' + take + ' Berries', '#f08ba0');
      Sound.gather();
    }
    return;
  }
  const shore = shorePoint();
  if (shore && S.fishCd <= 0) {
    S.fishCd = 0.9;
    S.interactCd = 0.24;
    give('fish', 1);
    addFloat(shore.x, shore.y - 10, '+1 Fish', '#a8ddef');
    Sound.splash();
  }
}

function useSelected() {
  const id = SLOT_ORDER[S.selected];
  const def = ITEMS[id];
  if (!def || !def.food || (S.inv[id] || 0) <= 0) return;
  S.inv[id] -= 1;
  S.player.hunger = Math.min(100, S.player.hunger + def.food.hunger);
  S.player.health = Math.min(100, S.player.health + def.food.health);
  addFloat(S.player.x, S.player.y - 30, def.food.health >= 20 ? '+30 health' : '+' + def.food.hunger + ' food', '#b7ecb0');
  Sound.eat();
}

// --- building --------------------------------------------------------------

function placementAt(wx, wy) {
  // Snap to the tile under the point and say whether it can hold a building.
  const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
  const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2;
  const t = tileAt(S.world, cx, cy);
  if (t < 2) return { x: cx, y: cy, ok: false, why: 'Too wet to build there.' };
  for (const b of S.placed) if (Math.hypot(b.x - cx, b.y - cy) < 30) return { x: cx, y: cy, ok: false, why: 'Something already stands there.' };
  for (const n of S.world.nodes) if (Math.hypot(n.x - cx, n.y - cy) < 26) return { x: cx, y: cy, ok: false, why: 'Clear the spot first.' };
  if (Math.hypot(S.player.x - cx, S.player.y - cy) < 24) return { x: cx, y: cy, ok: false, why: 'Not on your own feet.' };
  return { x: cx, y: cy, ok: true };
}

function tryPlace(wx, wy) {
  const spot = placementAt(wx, wy);
  if (!spot.ok) { showToast(spot.why); return; }
  if (S.hutPending) {
    S.placed.push({ kind: 'hut', x: spot.x, y: spot.y });
    S.hutPending = false;
    Sound.place(); Sound.win();
    S.mode = 'won';
    return;
  }
  const id = SLOT_ORDER[S.selected];
  const def = ITEMS[id];
  if (def && def.place && (S.inv[id] || 0) > 0) {
    S.inv[id] -= 1;
    S.placed.push({ kind: def.place, x: spot.x, y: spot.y });
    addFloat(spot.x, spot.y - 24, def.name + ' placed', '#ffe1a8');
    Sound.place();
  }
}

// --- wolves ----------------------------------------------------------------

function spawnNightWolves() {
  const count = 2 + S.day;
  const rng = makeRng(777 + S.day * 131);
  for (let i = 0; i < count; i++) {
    // Pick dry land a good run from the player: close enough to find the
    // camp tonight, far enough to give the player a head start.
    let spot = null;
    for (let tries = 0; tries < 300 && !spot; tries++) {
      const x = 40 + rng() * (WORLD_W * TILE - 80);
      const y = 40 + rng() * (WORLD_H * TILE - 80);
      const d = Math.hypot(x - S.player.x, y - S.player.y);
      if (!isWater(S.world, x, y) && d > 360 && d < 900) spot = { x, y };
    }
    if (!spot) continue;
    S.wolves.push({ x: spot.x, y: spot.y, facing: 1, biteCd: 0, pace: rng() * Math.PI * 2 });
  }
  Sound.howl();
  showToast('Night ' + S.day + ' — wolves are out. Stay near the fire.');
}

function wolfKeepOut(x, y) {
  // The nearest lit-fire radius this point sits inside, or 0.
  let keep = 0;
  for (const b of S.placed) {
    if (b.kind !== 'campfire') continue;
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < FIRE_KEEP_OUT) keep = Math.max(keep, FIRE_KEEP_OUT - d);
  }
  if ((S.inv.torch || 0) > 0) {
    const d = Math.hypot(S.player.x - x, S.player.y - y);
    if (d < TORCH_KEEP_OUT) keep = Math.max(keep, TORCH_KEEP_OUT - d);
  }
  return keep;
}

function stepWolves(dt) {
  const p = S.player;
  for (const w of S.wolves) {
    const dx = p.x - w.x, dy = p.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    w.facing = dx >= 0 ? 1 : -1;
    let mx = dx / dist, my = dy / dist;
    // Firelight pushes back: slide along the edge of the glow instead.
    const nx = w.x + mx * 30, ny = w.y + my * 30;
    const keep = wolfKeepOut(nx, ny);
    if (keep > 0) {
      w.pace += dt * 1.7;
      mx = Math.cos(w.pace) * 0.8; my = Math.sin(w.pace) * 0.8;
    }
    const speed = dist > 26 ? 96 : 30;
    let tx = w.x + mx * speed * dt, ty = w.y + my * speed * dt;
    if (!isWater(S.world, tx, ty)) { w.x = tx; w.y = ty; }
    else if (!isWater(S.world, tx, w.y)) { w.x = tx; }
    else if (!isWater(S.world, w.x, ty)) { w.y = ty; }
    w.biteCd -= dt;
    if (dist < 27 && w.biteCd <= 0) {
      w.biteCd = WOLF_BITE_EVERY;
      p.health -= WOLF_DAMAGE;
      p.hurtFlash = 0.3;
      addFloat(p.x, p.y - 30, '-' + WOLF_DAMAGE, '#ff9a7a');
      Sound.hurt();
    }
  }
}

// --- the simulation step ----------------------------------------------------

function stepGame(dt) {
  if (S.mode !== 'play' || S.paused) return;
  const p = S.player;
  S.time += dt;
  S.interactCd = Math.max(0, S.interactCd - dt);
  S.fishCd = Math.max(0, S.fishCd - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  S.toastLife = Math.max(0, S.toastLife - dt);

  // The clock: phase wraps at dawn; a new day begins.
  const before = S.phase;
  S.phase += dt / DAY_SECONDS;
  if (S.phase >= 1) {
    S.phase -= 1;
    S.day += 1;
    S.wolves = [];
    showToast('Day ' + S.day + ' — the island provides. Keep building.');
  }
  const night = S.phase >= NIGHT_AT && S.phase < DAWN_AT;
  if (night && !S.wasNight) spawnNightWolves();
  if (!night && S.wasNight) S.wolves = [];
  S.wasNight = night;

  // Movement, with a stamina-priced sprint on Shift.
  let mx = 0, my = 0;
  if (S.keys['KeyA'] || S.keys['ArrowLeft']) mx -= 1;
  if (S.keys['KeyD'] || S.keys['ArrowRight']) mx += 1;
  if (S.keys['KeyW'] || S.keys['ArrowUp']) my -= 1;
  if (S.keys['KeyS'] || S.keys['ArrowDown']) my += 1;
  p.moving = mx !== 0 || my !== 0;
  const sprint = (S.keys['ShiftLeft'] || S.keys['ShiftRight']) && p.stamina > 2 && p.moving;
  const speed = PLAYER_SPEED * (sprint ? 1.45 : 1);
  if (p.moving) {
    const len = Math.hypot(mx, my);
    const nx = p.x + (mx / len) * speed * dt;
    const ny = p.y + (my / len) * speed * dt;
    if (!isWater(S.world, nx, p.y)) p.x = nx;
    if (!isWater(S.world, p.x, ny)) p.y = ny;
    p.dir = mx < 0 ? 'left' : mx > 0 ? 'right' : my < 0 ? 'up' : 'down';
    p.walk += dt * (sprint ? 13 : 10);
    p.stamina = Math.max(0, p.stamina - (sprint ? 22 : 4) * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + 11 * dt);
  }

  // Hunger, then health if the hunger runs out.
  p.hunger = Math.max(0, p.hunger - HUNGER_DRAIN * dt);
  if (p.hunger <= 0) {
    p.health -= STARVE_DPS * dt;
    if (((S.time * 2) | 0) !== (((S.time - dt) * 2) | 0)) addFloat(p.x, p.y - 30, 'starving', '#ff9a7a');
  }
  if (p.health <= 0) {
    p.health = 0;
    S.mode = 'lost';
    Sound.lose();
  }

  // Bushes regrow their berries.
  for (const n of S.world.nodes) {
    if (n.kind === 'bush' && n.berries <= 0) {
      n.regrow -= dt;
      if (n.regrow <= 0) n.berries = 4;
    }
  }

  stepWolves(dt);

  for (const f of S.floats) { f.y -= 26 * dt; f.life -= dt; }
  S.floats = S.floats.filter(f => f.life > 0);

  // Camera follows, clamped to the island.
  S.cam.x = Math.max(0, Math.min(WORLD_W * TILE - VIEW_W, p.x - VIEW_W / 2));
  S.cam.y = Math.max(0, Math.min(WORLD_H * TILE - VIEW_H, p.y - VIEW_H / 2));
  S.mouse.wx = S.mouse.x + S.cam.x;
  S.mouse.wy = S.mouse.y + S.cam.y;
}

// --- rendering ---------------------------------------------------------------

function tileColour(t, x, y) {
  const v = ((x * 73856093) ^ (y * 19349663)) >>> 0;
  const j = (v % 9) - 4; // a deterministic per-tile jitter
  if (t === 0) return PALETTE.deepWater;
  if (t === 1) return PALETTE.water;
  if (t === 2) return PALETTE.sand;
  if (t === 4) return PALETTE.meadow;
  return j > 1 ? PALETTE.grassDark : PALETTE.grass;
}

function drawWorld() {
  const x0 = Math.max(0, (S.cam.x / TILE) | 0), y0 = Math.max(0, (S.cam.y / TILE) | 0);
  const x1 = Math.min(WORLD_W - 1, ((S.cam.x + VIEW_W) / TILE) | 0);
  const y1 = Math.min(WORLD_H - 1, ((S.cam.y + VIEW_H) / TILE) | 0);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const t = S.world.tiles[y * WORLD_W + x];
      ctx.fillStyle = tileColour(t, x, y);
      ctx.fillRect(x * TILE - S.cam.x, y * TILE - S.cam.y, TILE + 1, TILE + 1);
      if (t === 1 && ((x + y) % 5 === 0)) {
        ctx.fillStyle = 'rgba(255,255,255,0.20)';
        ctx.fillRect(x * TILE - S.cam.x + 6, y * TILE - S.cam.y + 14, 12, 2);
      }
      if (t === 4 && ((x * 7 + y * 3) % 6 === 0)) {
        ctx.fillStyle = 'rgba(255,244,170,0.5)';
        ctx.fillRect(x * TILE - S.cam.x + 9, y * TILE - S.cam.y + 10, 3, 3);
        ctx.fillRect(x * TILE - S.cam.x + 21, y * TILE - S.cam.y + 20, 3, 3);
      }
    }
  }
}

function drawEntities() {
  const things = [];
  for (const n of S.world.nodes) things.push({ y: n.y, draw: () => {
    if (n.kind === 'tree') drawTree(ctx, n.x - S.cam.x, n.y - S.cam.y, 1, S.time);
    else if (n.kind === 'bush') drawBush(ctx, n.x - S.cam.x, n.y - S.cam.y, 1, n.berries);
    else drawRock(ctx, n.x - S.cam.x, n.y - S.cam.y, 1);
  }});
  for (const b of S.placed) things.push({ y: b.y + 10, draw: () => {
    if (b.kind === 'campfire') drawCampfire(ctx, b.x - S.cam.x, b.y - S.cam.y, S.time);
    else if (b.kind === 'wall') drawWall(ctx, b.x - S.cam.x, b.y - S.cam.y);
    else drawHut(ctx, b.x - S.cam.x, b.y - S.cam.y);
  }});
  for (const w of S.wolves) things.push({ y: w.y + 6, draw: () =>
    drawWolf(ctx, w.x - S.cam.x, w.y - S.cam.y, w.facing, S.time, S.phase >= NIGHT_AT && S.phase < DAWN_AT) });
  things.push({ y: S.player.y + 8, draw: () =>
    drawPlayer(ctx, S.player.x - S.cam.x, S.player.y - S.cam.y, S.player.dir, S.player.walk, S.player.hurtFlash) });
  things.sort((a, b) => a.y - b.y);
  for (const th of things) th.draw();

  // Placement ghost for a selected building or the pending hut.
  if (S.mode === 'play') {
    const id = SLOT_ORDER[S.selected];
    const placing = S.hutPending ? 'hut' : (ITEMS[id] && ITEMS[id].place && (S.inv[id] || 0) > 0 ? ITEMS[id].place : null);
    if (placing) {
      const spot = placementAt(S.mouse.wx, S.mouse.wy);
      ctx.save();
      ctx.globalAlpha = 0.55;
      if (placing === 'campfire') drawCampfire(ctx, spot.x - S.cam.x, spot.y - S.cam.y, S.time);
      else if (placing === 'wall') drawWall(ctx, spot.x - S.cam.x, spot.y - S.cam.y);
      else drawHut(ctx, spot.x - S.cam.x, spot.y - S.cam.y);
      ctx.restore();
      ctx.strokeStyle = spot.ok ? 'rgba(120,255,140,0.9)' : 'rgba(255,90,70,0.9)';
      ctx.lineWidth = 2;
      ctx.strokeRect(spot.x - S.cam.x - 16, spot.y - S.cam.y - 16, 32, 32);
    }
    // A ring on whatever E would gather right now.
    const node = nearestNode(REACH + 14);
    if (node) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(node.x - S.cam.x, node.y - S.cam.y - 8, 20 + Math.sin(S.time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawLighting() {
  const dl = daylight(S.phase);
  if (dl >= 0.99) return;
  const dark = (1 - dl) * 0.80;
  lightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  lightCtx.fillStyle = `rgba(10, 14, 46, ${dark})`;
  lightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
  lightCtx.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, strength) => {
    const g = lightCtx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = g;
    lightCtx.beginPath(); lightCtx.arc(x, y, r, 0, Math.PI * 2); lightCtx.fill();
  };
  const flicker = 1 + Math.sin(S.time * 9) * 0.05;
  for (const b of S.placed) {
    if (b.kind === 'campfire') hole(b.x - S.cam.x, b.y - S.cam.y, (FIRE_KEEP_OUT + 60) * flicker, 0.95);
    if (b.kind === 'hut') hole(b.x - S.cam.x, b.y - S.cam.y, 110, 0.8);
  }
  const own = (S.inv.torch || 0) > 0 ? 150 : 84;
  hole(S.player.x - S.cam.x, S.player.y - S.cam.y, own * flicker, 0.92);
  lightCtx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, 0, 0);
  // Dusk and dawn wash the world amber.
  const amber = Math.max(0, 1 - Math.abs(dl - 0.5) * 3.2) * 0.16;
  if (amber > 0.01) { ctx.fillStyle = `rgba(255, 128, 44, ${amber})`; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
}

function bar(x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(12, 22, 18, 0.78)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 5); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * Math.min(1, frac)), h - 4, 3); ctx.fill();
  }
  ctx.fillStyle = '#f4f1e6';
  ctx.font = 'bold 12px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
}

function costText(cost) {
  return Object.entries(cost).map(([k, v]) => v + ' ' + ITEMS[k].name.toLowerCase()).join(' + ');
}

function drawHUD() {
  const p = S.player;
  // Vitals, top left: health, hunger, stamina, and the day clock.
  ctx.fillStyle = 'rgba(10, 20, 26, 0.55)';
  ctx.beginPath(); ctx.roundRect(12, 12, 252, 118, 10); ctx.fill();
  bar(24, 24, 228, 19, p.health / 100, p.health > 30 ? '#d94f4f' : '#ff7a5c', '♥ Health ' + Math.ceil(p.health));
  bar(24, 49, 228, 19, p.hunger / 100, '#e8a33d', '🍖 Hunger ' + Math.ceil(p.hunger));
  bar(24, 74, 228, 19, p.stamina / 100, '#5fae5f', '⚡ Stamina ' + Math.ceil(p.stamina));
  ctx.fillStyle = '#ffe9b0';
  ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
  const dl = daylight(S.phase);
  const sun = dl > 0.55 ? '☀' : dl > 0.05 ? '🌇' : '🌙';
  ctx.fillText(`Day ${S.day} · ${phaseName(S.phase)} ${sun}`, 24, 112);

  // The goal, top right.
  ctx.fillStyle = 'rgba(10, 20, 26, 0.55)';
  ctx.beginPath(); ctx.roundRect(VIEW_W - 332, 12, 320, 52, 10); ctx.fill();
  ctx.fillStyle = '#f4f1e6';
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
  ctx.fillText('Goal: raise the Ember Hut', VIEW_W - 316, 32);
  ctx.font = '13px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(`Wood ${S.inv.wood}/12 · Stone ${S.inv.stone}/8 · then press H`, VIEW_W - 316, 52);

  // Craft panel, bottom right: what you can make and what it costs.
  S.craftRects = [];
  const cw = 252, ch = 30, cx0 = VIEW_W - cw - 12;
  let cy = VIEW_H - 12 - RECIPES.length * (ch + 6);
  ctx.fillStyle = 'rgba(10, 20, 26, 0.55)';
  ctx.beginPath(); ctx.roundRect(cx0 - 8, cy - 26, cw + 16, RECIPES.length * (ch + 6) + 34, 10); ctx.fill();
  ctx.fillStyle = '#f4f1e6'; ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.fillText('Craft (click or key)', cx0, cy - 12);
  for (const r of RECIPES) {
    const afford = canAfford(r.cost);
    const rect = { x: cx0, y: cy, w: cw, h: ch, recipe: r };
    S.craftRects.push(rect);
    ctx.fillStyle = afford ? 'rgba(64, 96, 58, 0.9)' : 'rgba(40, 44, 40, 0.85)';
    ctx.beginPath(); ctx.roundRect(cx0, cy, cw, ch, 6); ctx.fill();
    drawItemIcon(ctx, r.item === 'hut' ? 'hut' : ITEMS[r.item].icon, cx0 + 17, cy + ch / 2, 0.78);
    ctx.fillStyle = '#f4f1e6'; ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillText(`${r.label} [${r.hint}]`, cx0 + 34, cy + ch / 2);
    ctx.fillStyle = afford ? '#cfe8c0' : '#9a9a92'; ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(costText(r.cost), cx0 + cw - 8, cy + ch / 2);
    ctx.textAlign = 'left';
    cy += ch + 6;
  }

  // Inventory bar, bottom centre: eight slots, counts, selection.
  S.slotRects = [];
  const sw = 58, gap = 7;
  const totalW = SLOT_ORDER.length * sw + (SLOT_ORDER.length - 1) * gap;
  let sx = (VIEW_W - totalW) / 2 - 120;
  const sy = VIEW_H - sw - 14;
  for (let i = 0; i < SLOT_ORDER.length; i++) {
    const id = SLOT_ORDER[i], def = ITEMS[id], n = S.inv[id] || 0;
    S.slotRects.push({ x: sx, y: sy, w: sw, h: sw, index: i });
    ctx.fillStyle = i === S.selected ? 'rgba(255, 214, 120, 0.92)' : 'rgba(14, 26, 30, 0.78)';
    ctx.beginPath(); ctx.roundRect(sx, sy, sw, sw, 8); ctx.fill();
    if (n <= 0) ctx.globalAlpha = 0.35;
    drawItemIcon(ctx, def.icon, sx + sw / 2, sy + sw / 2 - 4, 1.05);
    ctx.globalAlpha = 1;
    ctx.fillStyle = i === S.selected ? '#3a2c14' : '#f4f1e6';
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif'; ctx.textAlign = 'right';
    ctx.fillText(String(n), sx + sw - 6, sy + sw - 9);
    ctx.font = 'bold 11px "Trebuchet MS", sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), sx + 5, sy + 11);
    sx += sw + gap;
  }

  // Controls reminder, bottom left.
  ctx.fillStyle = 'rgba(244, 241, 230, 0.75)';
  ctx.font = '12px "Trebuchet MS", sans-serif';
  ctx.fillText('WASD move · E gather · Space eat/use · click place · P pause', 14, VIEW_H - 16);

  // Toast.
  if (S.toastLife > 0) {
    ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(S.toast).width + 30;
    ctx.fillStyle = 'rgba(10, 20, 26, 0.72)';
    ctx.beginPath(); ctx.roundRect((VIEW_W - w) / 2, 84, w, 34, 9); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center';
    ctx.fillText(S.toast, VIEW_W / 2, 101);
    ctx.textAlign = 'left';
  }

  // Pickup floats.
  ctx.font = 'bold 14px "Trebuchet MS", sans-serif'; ctx.textAlign = 'center';
  for (const f of S.floats) {
    ctx.globalAlpha = Math.min(1, f.life);
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, f.x - S.cam.x, f.y - S.cam.y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}

function drawBanner(title, lines, accent) {
  ctx.fillStyle = 'rgba(6, 12, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(16, 30, 34, 0.95)';
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 330, 218, 660, 300, 16); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(VIEW_W / 2 - 330, 218, 660, 300, 16); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 54px "Trebuchet MS", sans-serif';
  ctx.fillText(title, VIEW_W / 2, 300);
  ctx.fillStyle = '#f4f1e6';
  ctx.font = '19px "Trebuchet MS", sans-serif';
  lines.forEach((ln, i) => ctx.fillText(ln, VIEW_W / 2, 356 + i * 30));
  ctx.textAlign = 'left';
}

function render() {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawWorld();
  drawEntities();
  drawLighting();
  drawHUD();
  if (S.mode === 'title') {
    drawBanner('🔥 EMBER ISLE', [
      'Washed ashore with nothing but your hands.',
      'Gather by day. Craft what answers the night.',
      'Keep the wolves outside the firelight — and raise the Ember Hut.',
      '',
      'WASD move · E gather · 1–8 select · Space use · T G B F H craft',
      'Click or press Enter to begin',
    ], '#f2a541');
  } else if (S.mode === 'won') {
    drawBanner('🏠 SHELTER RAISED', [
      `You survived Ember Isle and raised the Ember Hut on day ${S.day}.`,
      'Smoke from your own chimney, fish in the pan, wolves at bay.',
      '',
      'Press R to play again',
    ], '#8dff6a');
  } else if (S.mode === 'lost') {
    drawBanner('🌊 THE ISLAND WINS', [
      `You lasted to day ${S.day}. The tide takes the camp; the embers go out.`,
      '',
      'Press R to wash ashore again',
    ], '#ff7a5c');
  } else if (S.paused) {
    drawBanner('⏸ PAUSED', ['Press P to keep surviving.'], '#ffe9b0');
  }
}

// --- input -------------------------------------------------------------------

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  S.keys[e.code] = true;
  Sound.unlock();
  if (S.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) { startGame(); return; }
  if ((S.mode === 'won' || S.mode === 'lost') && e.code === 'KeyR') { startGame(); return; }
  if (S.mode !== 'play') return;
  if (e.code === 'KeyP') { S.paused = !S.paused; return; }
  if (e.code === 'KeyR') { startGame(); return; }
  if (S.paused) return;
  if (e.code === 'KeyE') doInteract();
  if (e.code === 'Space') useSelected();
  if (e.code.startsWith('Digit')) {
    const n = Number(e.code.slice(5));
    if (n >= 1 && n <= 8) S.selected = n - 1;
  }
  const recipe = RECIPES.find(r => r.key === e.code);
  if (recipe) craft(recipe);
});
window.addEventListener('keyup', (e) => { S.keys[e.code] = false; });

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  S.mouse.x = (e.clientX - r.left) * (VIEW_W / r.width);
  S.mouse.y = (e.clientY - r.top) * (VIEW_H / r.height);
  S.mouse.wx = S.mouse.x + S.cam.x;
  S.mouse.wy = S.mouse.y + S.cam.y;
});

canvas.addEventListener('click', (e) => {
  Sound.unlock();
  if (S.mode === 'title') { startGame(); return; }
  if (S.mode === 'won' || S.mode === 'lost') return;
  if (S.paused) { S.paused = false; return; }
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * (VIEW_W / r.width);
  const my = (e.clientY - r.top) * (VIEW_H / r.height);
  for (const rect of S.craftRects) {
    if (mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h) { craft(rect.recipe); return; }
  }
  for (const rect of S.slotRects) {
    if (mx >= rect.x && mx <= rect.x + rect.w && my >= rect.y && my <= rect.y + rect.h) {
      if (S.selected === rect.index) useSelected();
      S.selected = rect.index;
      return;
    }
  }
  const wx = mx + S.cam.x, wy = my + S.cam.y;
  const id = SLOT_ORDER[S.selected];
  if (S.hutPending || (ITEMS[id] && ITEMS[id].place && (S.inv[id] || 0) > 0)) tryPlace(wx, wy);
  else doInteract();
});

// --- staged scenes for screenshots -------------------------------------------

function stageScene(n) {
  startGame();
  const p = S.player;
  const tree = S.world.nodes.find(nd => nd.kind === 'tree');
  const bush = S.world.nodes.find(nd => nd.kind === 'bush');
  if (n === 1) { S.mode = 'title'; return; }
  if (n === 2) {
    // Day: mid-chop on a pine, berries waiting beside it, wood already won.
    S.phase = 0.16;
    p.x = tree.x - 30; p.y = tree.y + 6; p.dir = 'right';
    tree.hp = 2;
    give('wood', 3); give('berry', 2);
    S.selected = 0;
    addFloat(tree.x, tree.y - 46, 'chop', '#d9b078');
  } else if (n === 3) {
    // Dusk: the camp is going up — a lit fire, two walls, one more to place.
    S.phase = 0.52;
    p.x = tree.x - 70; p.y = tree.y + 40;
    S.placed.push({ kind: 'campfire', x: p.x + 44, y: p.y + 8 });
    S.placed.push({ kind: 'wall', x: p.x - 32, y: p.y - 30 });
    S.placed.push({ kind: 'wall', x: p.x - 32, y: p.y + 34 });
    give('wood', 5); give('stone', 3); give('wall', 1); give('berry', 2);
    S.selected = 5;
    S.mouse.x = p.x - S.cam.x + 60; S.mouse.y = p.y - S.cam.y - 44;
    S.mouse.wx = p.x + 60; S.mouse.wy = p.y - 44;
    showToast('Dusk — get the camp up before dark.');
  } else if (n === 4) {
    // Night: wolves pace the edge of the firelight, eyes lit.
    S.phase = 0.72;
    p.x = tree.x - 60; p.y = tree.y + 30;
    p.health = 72; p.hunger = 45;
    const fire = { kind: 'campfire', x: p.x + 40, y: p.y + 4 };
    S.placed.push(fire);
    give('wood', 4); give('stone', 2); give('berry', 3); give('fish', 1); give('torch', 1); give('bandage', 1);
    S.selected = 4;
    const spots = [[134, -26], [126, 56], [154, 12]];
    for (const [ox, oy] of spots) S.wolves.push({ x: fire.x + ox, y: fire.y + oy, facing: -1, biteCd: 0, pace: 1 });
    showToast('Night 1 — wolves are out. Stay near the fire.');
  } else if (n === 5) {
    // Dawn of day 2: the hut stands, the pack is full, the island is beaten.
    S.phase = 0.965;
    S.day = 2;
    p.x = bush.x - 90; p.y = bush.y + 52;
    S.placed.push({ kind: 'hut', x: p.x + 30, y: p.y - 58 });
    S.placed.push({ kind: 'campfire', x: p.x - 44, y: p.y + 26 });
    give('wood', 4); give('stone', 2); give('berry', 3); give('fish', 2); give('torch', 1); give('wall', 1); give('bandage', 1);
    showToast('Day 2 — the Ember Hut stands. You sheltered!');
  }
  S.cam.x = Math.max(0, Math.min(WORLD_W * TILE - VIEW_W, p.x - VIEW_W / 2));
  S.cam.y = Math.max(0, Math.min(WORLD_H * TILE - VIEW_H, p.y - VIEW_H / 2));
  S.mouse.wx = S.mouse.x + S.cam.x;
  S.mouse.wy = S.mouse.y + S.cam.y;
}

// --- self-test -----------------------------------------------------------------

function runSelfTest() {
  const out = [];
  const check = (name, ok) => out.push((ok ? 'PASS ' : 'FAIL ') + name);
  startGame();
  check('boots into play', S.mode === 'play' && S.world.nodes.length > 40);

  // Movement: hold D for half a second of simulation.
  S.keys['KeyD'] = true;
  const x0 = S.player.x;
  for (let i = 0; i < 30; i++) stepGame(1 / 60);
  S.keys['KeyD'] = false;
  check('player moves right', S.player.x > x0 + 20);

  // Gathering: stand at a pine and chop it down.
  const tree = S.world.nodes.find(n => n.kind === 'tree');
  S.player.x = tree.x - 26; S.player.y = tree.y;
  for (let i = 0; i < 3; i++) { S.interactCd = 0; doInteract(); }
  check('chopping yields wood', (S.inv.wood || 0) >= 2 && !S.world.nodes.includes(tree));

  // Eating: berries restore hunger.
  S.player.hunger = 40; give('berry', 1); S.selected = 2; useSelected();
  check('eating restores hunger', S.player.hunger > 55 && S.inv.berry === 0);

  // Crafting and placing a campfire.
  give('wood', 3); give('stone', 2);
  craft(RECIPES.find(r => r.item === 'campfire'));
  check('campfire crafted', (S.inv.campfire || 0) === 1);
  S.selected = 7;
  tryPlace(S.player.x + 44, S.player.y + 10);
  check('campfire placed', S.placed.some(b => b.kind === 'campfire'));

  // Night: wolves spawn, and firelight keeps them off the player.
  S.phase = 0.7; S.wasNight = false;
  stepGame(1 / 60);
  check('wolves spawn at night', S.wolves.length >= 3);
  S.player.x = S.placed[0].x - 20; S.player.y = S.placed[0].y;
  const hpBefore = S.player.health;
  for (let i = 0; i < 240; i++) stepGame(1 / 60);
  check('firelight keeps wolves off', S.player.health >= hpBefore - 0.01);

  // The hut wins the game.
  give('wood', 12); give('stone', 8);
  craft(RECIPES.find(r => r.item === 'hut'));
  check('hut ready to raise', S.hutPending === true);
  tryPlace(S.player.x + 90, S.player.y - 60);
  check('raising the hut wins', S.mode === 'won');

  // Starving loses it.
  startGame();
  S.player.hunger = 0; S.player.health = 3;
  for (let i = 0; i < 120 && S.mode === 'play'; i++) stepGame(1 / 60);
  check('starving loses the game', S.mode === 'lost');

  const passed = out.filter(l => l.startsWith('PASS')).length;
  document.getElementById('testlog').hidden = false;
  document.getElementById('testlog').textContent = out.join('\n');
  document.title = `TEST ${passed}/${out.length}`;
}

// --- boot ----------------------------------------------------------------------

const params = new URLSearchParams(location.search);
if (params.has('test')) {
  runSelfTest();
  render();
} else if (params.has('screen')) {
  stageScene(Number(params.get('screen')) || 2);
  // Let staged scenes breathe for two frames so sway and flame poses settle.
  S.time = 1.7;
  render();
} else {
  startGame();
  S.mode = 'title';
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (S.mode === 'play') stepGame(dt);
    else { S.time += dt; }
    render();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
