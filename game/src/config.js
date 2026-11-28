// Turkey Run — Thanksgiving Escape: every tunable number lives here, so the
// world, the farmer and the renderer all read the same truth.
export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 620;
export const STEP = 1 / 60;

// How far the turkey must run to reach the woods and escape.
export const ESCAPE_DISTANCE = 1000;
// Distance (metres) where each stage begins.
export const STAGES = [
  { name: 'Farmyard', start: 0, sky: '#f7b267', ground: '#8a5a2b', grass: '#7fae4c' },
  { name: 'Barn', start: 300, sky: '#e07a5f', ground: '#6b4423', grass: '#9c7a3c' },
  { name: 'Kitchen', start: 650, sky: '#c94f38', ground: '#5a3a28', grass: '#b0713c' },
];

export const TURKEY = {
  width: 64,
  height: 58,
  // Base run speed in px/s; the world scrolls at this speed while running.
  runSpeed: 340,
  dashSpeed: 620,
  dashSeconds: 0.55,
  dashCooldown: 2.2,
  // High enough to clear an oven (130 wide, 90 tall) with a timed jump.
  jumpSpeed: 820,
  gravity: 2200,
  // Stamina 0..100; dashing drains it, it refills while running.
  staminaMax: 100,
  dashCost: 34,
  staminaRefill: 16,
};

export const FARMER = {
  width: 72,
  height: 108,
  patrolSpeed: 150,
  // Faster than the turkey's run in world space, so a chase closes the gap;
  // the turkey escapes by dashing, hiding, or waiting the farmer out.
  chaseSpeed: 380,
  searchSpeed: 200,
  // Seconds of continuous chasing before the farmer must catch his breath.
  chaseStaminaSeconds: 5,
  tiredSeconds: 2.5,
  tiredSpeed: 240,
  // How far the farmer can spot the turkey (px, line of sight).
  sight: 430,
  // Seconds the farmer keeps chasing after losing sight.
  memorySeconds: 2.5,
  // Seconds the farmer searches the last seen spot before giving up.
  searchSeconds: 4,
};

export const KNIFE = {
  width: 26,
  height: 64,
  // Falling knives accelerate; swing knives hang from the barn ceiling.
  fallSpeed: 520,
  telegraphSeconds: 0.55,
};

export const OVEN = { width: 130, height: 90, damagePerSecond: 1 };

export const SCORE = { corn: 50, goldenCorn: 150, metre: 1, escapeBonus: 500 };

export const PALETTE = {
  turkeyBody: '#8b5e34',
  turkeyDark: '#6e4525',
  turkeyFeather: '#a4713f',
  turkeyHead: '#c96f4a',
  turkeyBeak: '#e8a13c',
  turkeyWattle: '#c0392b',
  farmerShirt: '#3e6b8e',
  farmerOveralls: '#2f4d6d',
  farmerSkin: '#e8b88a',
  farmerHat: '#d9a441',
  hay: '#d9a441',
  hayDark: '#b9822e',
  corn: '#f2c230',
  fence: '#7a4a21',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#4a2f1d',
  oven: '#3d3d3d',
  ovenGlow: '#ff7b2f',
  pumpkin: '#e67e22',
};
