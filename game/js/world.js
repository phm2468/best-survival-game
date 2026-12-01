// Ember Isle — the island itself: a seeded world of water, sand and grass
// with pines, berry bushes, rocks and fishing shallows placed on it, plus
// the day-night clock helpers every other file reads.

'use strict';

// A small deterministic generator: the same seed always grows the same
// island, so staged screenshots and self-tests see the same world.
function makeRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Tile kinds: 0 deep water, 1 water, 2 sand, 3 grass, 4 meadow.
function generateIsland(seed) {
  const rng = makeRng(seed);
  const tiles = new Uint8Array(WORLD_W * WORLD_H);
  const cx = WORLD_W / 2, cy = WORLD_H / 2;
  for (let y = 0; y < WORLD_H; y++) {
    for (let x = 0; x < WORLD_W; x++) {
      // A blobby ellipse: distance out from the centre, wobbled by a few
      // sine waves so the coastline is not a perfect oval.
      const dx = (x - cx) / (WORLD_W * 0.40);
      const dy = (y - cy) / (WORLD_H * 0.40);
      let d = Math.sqrt(dx * dx + dy * dy);
      d += 0.10 * Math.sin(x * 0.55 + seed) + 0.08 * Math.cos(y * 0.7 + seed * 2);
      let t;
      if (d > 1.12) t = 0;
      else if (d > 0.97) t = 1;
      else if (d > 0.88) t = 2;
      else if (d > 0.45) t = 3;
      else t = 4;
      tiles[y * WORLD_W + x] = t;
    }
  }

  // Scatter the gatherables on land, away from the spawn clearing.
  const nodes = [];
  const spawn = { x: cx * TILE, y: cy * TILE };
  function scatter(kind, count, tileKinds) {
    let placed = 0, guard = 0;
    while (placed < count && guard++ < 4000) {
      const tx = 2 + ((rng() * (WORLD_W - 4)) | 0);
      const ty = 2 + ((rng() * (WORLD_H - 4)) | 0);
      if (!tileKinds.includes(tiles[ty * WORLD_W + tx])) continue;
      const px = tx * TILE + TILE / 2, py = ty * TILE + TILE / 2;
      if (Math.hypot(px - spawn.x, py - spawn.y) < 90) continue;
      if (nodes.some(n => Math.hypot(n.x - px, n.y - py) < 44)) continue;
      nodes.push({ kind, x: px, y: py, hp: kind === 'tree' ? 3 : kind === 'rock' ? 3 : 1, berries: kind === 'bush' ? 4 : 0, regrow: 0 });
      placed++;
    }
  }
  scatter('tree', 34, [3, 4]);
  scatter('bush', 16, [3, 4]);
  scatter('rock', 14, [3, 4, 2]);
  return { tiles, nodes, spawn };
}

function tileAt(world, px, py) {
  const tx = (px / TILE) | 0, ty = (py / TILE) | 0;
  if (tx < 0 || ty < 0 || tx >= WORLD_W || ty >= WORLD_H) return 0;
  return world.tiles[ty * WORLD_W + tx];
}

function isWater(world, px, py) { return tileAt(world, px, py) <= 1; }

// Daylight from the day phase: 1 at noon, 0 in the middle of the night,
// with soft shoulders at dusk and dawn.
function daylight(phase) {
  if (phase < DUSK_AT) return 1;
  if (phase < NIGHT_AT) return 1 - (phase - DUSK_AT) / (NIGHT_AT - DUSK_AT);
  if (phase < DAWN_AT) return 0;
  return (phase - DAWN_AT) / (1 - DAWN_AT);
}

function phaseName(phase) {
  if (phase < 0.40) return 'Day';
  if (phase < DUSK_AT) return 'Afternoon';
  if (phase < NIGHT_AT) return 'Dusk';
  if (phase < 0.88) return 'Night';
  if (phase < DAWN_AT) return 'Late night';
  return 'Dawn';
}
