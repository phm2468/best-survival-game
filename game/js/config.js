// Ember Isle — tuning, palette and the item / recipe tables.
// Everything the other files need to agree on lives here: how big the world
// is, how fast a day turns, what each thing in the inventory is called and
// what it costs to make the things that keep you alive at night.

'use strict';

const TILE = 32;                 // world tile size in pixels
const WORLD_W = 52;              // island width in tiles
const WORLD_H = 40;              // island height in tiles
const VIEW_W = 1280;             // canvas width
const VIEW_H = 800;              // canvas height

const DAY_SECONDS = 96;          // one full day-night cycle
const DUSK_AT = 0.46;            // phase where the light starts to fall
const NIGHT_AT = 0.58;           // phase where it is fully night
const DAWN_AT = 0.94;            // phase where the light comes back

const PLAYER_SPEED = 148;        // pixels per second
const PLAYER_RADIUS = 12;
const REACH = 46;                // how far the player can gather / place

const HUNGER_DRAIN = 100 / 150;  // hunger points per second (empty in ~2.5 min)
const STARVE_DPS = 4.5;          // health lost per second at zero hunger
const WOLF_DAMAGE = 9;           // health per wolf bite
const WOLF_BITE_EVERY = 0.9;     // seconds between bites from one wolf
const FIRE_KEEP_OUT = 118;       // wolves will not cross a lit fire's glow
const TORCH_KEEP_OUT = 62;       // ... nor a carried torch's smaller glow

// The eight inventory slots, in bar order. `food` items restore hunger (and
// a little health) when used; `place` items are set down in the world.
const ITEMS = {
  wood:     { name: 'Wood',     icon: 'log',   colour: '#a4713a' },
  stone:    { name: 'Stone',    icon: 'rock',  colour: '#9aa3a8' },
  berry:    { name: 'Berries',  icon: 'berry', colour: '#c94f6d', food: { hunger: 22, health: 2 } },
  fish:     { name: 'Fish',     icon: 'fish',  colour: '#7fc4d8', food: { hunger: 38, health: 5 } },
  torch:    { name: 'Torch',    icon: 'torch', colour: '#f2a541' },
  wall:     { name: 'Wood wall', icon: 'wall', colour: '#b0824a', place: 'wall' },
  bandage:  { name: 'Bandage',  icon: 'bandage', colour: '#e8e2d4', food: { hunger: 0, health: 30 } },
  campfire: { name: 'Campfire', icon: 'fire',  colour: '#e2703a', place: 'campfire' },
};
const SLOT_ORDER = ['wood', 'stone', 'berry', 'fish', 'torch', 'wall', 'bandage', 'campfire'];

// Crafting: spend gathered things to make the things that answer the night.
// The hut is the goal of the game: raise it and you have sheltered — you win.
const RECIPES = [
  { key: 'KeyT', item: 'torch',    label: 'Torch',    cost: { wood: 2 },                hint: 'T' },
  { key: 'KeyG', item: 'wall',     label: 'Wall',     cost: { wood: 2 },                hint: 'G' },
  { key: 'KeyB', item: 'bandage',  label: 'Bandage',  cost: { berry: 3 },               hint: 'B' },
  { key: 'KeyF', item: 'campfire', label: 'Campfire', cost: { wood: 3, stone: 2 },      hint: 'F' },
  { key: 'KeyH', item: 'hut',      label: 'Ember Hut', cost: { wood: 12, stone: 8 },    hint: 'H' },
];

const PALETTE = {
  deepWater: '#2e6b84',
  water: '#3f8aa8',
  shallow: '#79b5c9',
  sand: '#e3cf9e',
  grass: '#69a854',
  grassDark: '#55883f',
  meadow: '#7fb964',
  rock: '#8d9299',
  trunk: '#7a5230',
  leaf: '#3f7a34',
  leafLight: '#57a047',
  berryRed: '#d94f6d',
};
