// The world: the turkey, the farmer, the farm and the kitchen, and every rule
// that moves them. Pure logic — no canvas calls here — so the screenshot
// stager can run it forward headlessly and the renderer can draw any state.
import {
  ESCAPE_DISTANCE,
  FARMER,
  GROUND_Y,
  KNIFE,
  OVEN,
  SCORE,
  STAGES,
  TURKEY,
  VIEW,
} from './config.js';
import { intBetween, mulberry32, pick } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_CAUGHT = 1 << 0;
export const EVENT_ESCAPED = 1 << 1;
export const EVENT_OVER = EVENT_CAUGHT | EVENT_ESCAPED;
export const EVENT_SPOTTED = 1 << 2;
export const EVENT_HURT = 1 << 3;
export const EVENT_CORN = 1 << 4;
export const EVENT_LIFE = 1 << 5;

export const FARMER_PATROL = 'patrol';
export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';

const HAYSTACK_WIDTH = 110;
const FENCE_WIDTH = 34;
const CORN_SIZE = 30;

function stageAt(distance) {
  let stage = STAGES[0];
  for (const candidate of STAGES) {
    if (distance >= candidate.start) stage = candidate;
  }
  return stage;
}

function makeTurkey() {
  return {
    x: 220,
    y: GROUND_Y - TURKEY.height,
    vx: 0,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    onGround: true,
    hidden: false,
    dashTime: 0,
    dashCooldown: 0,
    stamina: TURKEY.staminaMax,
    facing: 1,
    runCycle: 0,
    invulnerable: 0,
  };
}

function makeFarmer() {
  // The farmer lives in WORLD x (like every obstacle): the screen shows
  // farmer.x - cameraX. He starts just out of sight behind the turkey, and
  // only becomes a threat when the turkey stumbles or he spots it.
  return {
    x: -320,
    y: GROUND_Y - FARMER.height,
    width: FARMER.width,
    height: FARMER.height,
    state: FARMER_PATROL,
    facing: 1,
    lastSeenX: 0,
    memory: 0,
    searchTime: 0,
    patrolTarget: 200,
    stepCycle: 0,
    // Seconds spent chasing without a break; the farmer tires and slows.
    chaseTime: 0,
    tired: 0,
  };
}

/** A fresh world for a seed: the farm ahead is generated as the turkey runs. */
export function createWorld(seed = 1) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    rand,
    time: 0,
    distance: 0,
    score: 0,
    lives: 3,
    best: 0,
    over: false,
    escaped: false,
    caught: false,
    // Seconds left of the turkey's stumble: the scroll crawls and the farmer
    // closes in. Hiding stops the scroll entirely.
    stumble: 0,
    turkey: makeTurkey(),
    farmer: makeFarmer(),
    // Obstacles and pickups ahead, in world x (distance * 10 px per metre).
    fences: [],
    haystacks: [],
    ovens: [],
    knives: [],
    pumpkins: [],
    corns: [],
    wishbones: [],
    // World x up to which the track ahead is already generated.
    generatedTo: 0,
    // Decorative background items, generated with the track.
    trees: [],
    houses: [],
    stage: STAGES[0],
    message: '',
    messageTime: 0,
  };
  generateAhead(world, 2600);
  return world;
}

/** World x (px) of a distance in metres: 10 px per metre. */
export function distanceToX(distance) {
  return distance * 10;
}

function generateAhead(world, toX) {
  const { rand } = world;
  while (world.generatedTo < toX) {
    const x = world.generatedTo + intBetween(rand, 260, 520);
    const distance = x / 10;
    const stage = stageAt(distance);
    const roll = rand();
    if (stage.name === 'Kitchen') {
      if (roll < 0.3) {
        world.ovens.push({ x, y: GROUND_Y - OVEN.height, width: OVEN.width, height: OVEN.height });
      } else if (roll < 0.55) {
        world.knives.push({
          x,
          y: -KNIFE.height,
          width: KNIFE.width,
          height: KNIFE.height,
          kind: 'falling',
          speed: KNIFE.fallSpeed,
          telegraph: KNIFE.telegraphSeconds,
          state: 'warn',
          stateTime: 0,
        });
      } else if (roll < 0.7) {
        world.knives.push({
          x,
          y: 150,
          width: KNIFE.width,
          height: KNIFE.height + 90,
          kind: 'swing',
          speed: 0,
          telegraph: 0,
          state: 'swing',
          stateTime: rand() * 2,
        });
      } else if (roll < 0.85) {
        world.pumpkins.push({ x, y: GROUND_Y - 44, radius: 22, speed: 150 + rand() * 90, roll: 0 });
      } else {
        world.fences.push({ x, y: GROUND_Y - 46, width: FENCE_WIDTH, height: 46 });
      }
    } else if (stage.name === 'Barn') {
      if (roll < 0.3) {
        world.fences.push({ x, y: GROUND_Y - 46, width: FENCE_WIDTH, height: 46 });
      } else if (roll < 0.5) {
        world.haystacks.push({ x, y: GROUND_Y - 84, width: HAYSTACK_WIDTH, height: 84 });
      } else if (roll < 0.68) {
        world.knives.push({
          x,
          y: -KNIFE.height,
          width: KNIFE.width,
          height: KNIFE.height,
          kind: 'falling',
          speed: KNIFE.fallSpeed,
          telegraph: KNIFE.telegraphSeconds,
          state: 'warn',
          stateTime: 0,
        });
      } else if (roll < 0.82) {
        world.pumpkins.push({ x, y: GROUND_Y - 44, radius: 22, speed: 140 + rand() * 80, roll: 0 });
      } else {
        world.corns.push({ x, y: GROUND_Y - CORN_SIZE - intBetween(rand, 0, 130), size: CORN_SIZE, golden: rand() < 0.18, taken: false });
      }
    } else {
      if (roll < 0.3) {
        world.fences.push({ x, y: GROUND_Y - 46, width: FENCE_WIDTH, height: 46 });
      } else if (roll < 0.52) {
        world.haystacks.push({ x, y: GROUND_Y - 84, width: HAYSTACK_WIDTH, height: 84 });
      } else if (roll < 0.66) {
        world.corns.push({ x, y: GROUND_Y - CORN_SIZE - intBetween(rand, 0, 130), size: CORN_SIZE, golden: rand() < 0.18, taken: false });
      } else if (roll < 0.8) {
        world.pumpkins.push({ x, y: GROUND_Y - 44, radius: 22, speed: 120 + rand() * 70, roll: 0 });
      } else {
        world.knives.push({
          x,
          y: -KNIFE.height,
          width: KNIFE.width,
          height: KNIFE.height,
          kind: 'falling',
          speed: KNIFE.fallSpeed,
          telegraph: KNIFE.telegraphSeconds,
          state: 'warn',
          stateTime: 0,
        });
      }
    }
    // Rare wishbone: an extra life, floating high.
    if (rand() < 0.03) {
      world.wishbones.push({ x: x + 90, y: GROUND_Y - 220, taken: false });
    }
    // Background dressing.
    if (rand() < 0.5) world.trees.push({ x: x + intBetween(rand, -120, 120), size: intBetween(rand, 60, 110) });
    if (rand() < 0.14) world.houses.push({ x, kind: pick(rand, ['barn', 'house', 'silo']) });
    world.generatedTo = x + 60;
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function hurtTurkey(world) {
  const turkey = world.turkey;
  if (turkey.invulnerable > 0 || world.over) return EVENT_NONE;
  world.lives -= 1;
  turkey.invulnerable = 1.6;
  turkey.vy = -420;
  turkey.onGround = false;
  // A hit stumbles the turkey: the scroll crawls and the farmer closes in.
  world.stumble = 0.6;
  // The farmer drops back a little after a hit, so the turkey gets a chance.
  world.farmer.x -= 260;
  if (world.farmer.state === FARMER_CHASE) world.farmer.state = FARMER_SEARCH;
  if (world.lives <= 0) {
    world.over = true;
    world.caught = true;
    return EVENT_HURT | EVENT_CAUGHT;
  }
  return EVENT_HURT;
}

function updateFarmer(world, dt, events, cameraX) {
  const farmer = world.farmer;
  const turkey = world.turkey;
  // Everything in world x: the farmer and the turkey both run through the
  // same world, and the screen only shows a window of it.
  const turkeyWorldX = cameraX + turkey.x;
  const gap = turkeyWorldX - farmer.x;
  const turkeyVisible = !turkey.hidden && Math.abs(gap) < FARMER.sight && turkey.y > GROUND_Y - 240;
  farmer.stepCycle += dt * 6;

  if (farmer.state === FARMER_PATROL) {
    farmer.x += farmer.facing * FARMER.patrolSpeed * dt;
    // Never fall further behind than the screen's left edge: he jogs along
    // just out of sight, waiting for the turkey to stumble.
    if (farmer.x < cameraX - 170) {
      farmer.x = cameraX - 170;
      farmer.facing = 1;
    }
    if (farmer.x > cameraX + 420) farmer.facing = -1;
    if (turkeyVisible) {
      farmer.state = FARMER_CHASE;
      farmer.lastSeenX = turkeyWorldX;
      farmer.memory = FARMER.memorySeconds;
      return events | EVENT_SPOTTED;
    }
    return events;
  }

  if (farmer.state === FARMER_CHASE) {
    farmer.facing = gap >= 0 ? 1 : -1;
    farmer.chaseTime += dt;
    if (farmer.chaseTime >= FARMER.chaseStaminaSeconds) {
      farmer.chaseTime = 0;
      farmer.tired = FARMER.tiredSeconds;
    }
    const speed = farmer.tired > 0 ? FARMER.tiredSpeed : FARMER.chaseSpeed;
    farmer.tired = Math.max(0, farmer.tired - dt);
    farmer.x += Math.sign(gap) * speed * dt;
    if (turkeyVisible) {
      farmer.lastSeenX = turkeyWorldX;
      farmer.memory = FARMER.memorySeconds;
    } else {
      farmer.memory -= dt;
      if (farmer.memory <= 0) {
        farmer.state = FARMER_SEARCH;
        farmer.searchTime = FARMER.searchSeconds;
        farmer.chaseTime = 0;
      }
    }
    return events;
  }

  // SEARCH: walk to the last seen spot, look around, then give up and patrol.
  const toLast = farmer.lastSeenX - farmer.x;
  if (Math.abs(toLast) > 12) {
    farmer.facing = Math.sign(toLast);
    farmer.x += Math.sign(toLast) * FARMER.searchSpeed * dt;
  } else {
    farmer.searchTime -= dt;
    farmer.facing = Math.sin(world.time * 2.4) > 0 ? 1 : -1;
    if (farmer.searchTime <= 0) {
      farmer.state = FARMER_PATROL;
      farmer.patrolTarget = farmer.x;
    }
  }
  if (turkeyVisible) {
    farmer.state = FARMER_CHASE;
    farmer.memory = FARMER.memorySeconds;
    return events | EVENT_SPOTTED;
  }
  return events;
}

/**
 * Advance the world by `dt` seconds. `input` is { move, jump, hide, dash }
 * (each a boolean or -1/0/1 for move). Returns an event bitmask.
 */
export function stepWorld(world, dt, input) {
  if (world.over) return EVENT_NONE;
  let events = EVENT_NONE;
  world.time += dt;
  const turkey = world.turkey;
  let cameraX = distanceToX(world.distance);

  // --- Turkey movement -------------------------------------------------
  const speed = turkey.dashTime > 0 ? TURKEY.dashSpeed : TURKEY.runSpeed;
  turkey.x += input.move * 190 * dt;
  turkey.x = Math.max(40, Math.min(VIEW.width - 140, turkey.x));
  if (input.move !== 0) turkey.facing = input.move;
  turkey.runCycle += dt * (turkey.dashTime > 0 ? 16 : 10);

  if (input.dash && turkey.dashCooldown <= 0 && turkey.stamina >= TURKEY.dashCost && turkey.onGround) {
    turkey.dashTime = TURKEY.dashSeconds;
    turkey.dashCooldown = TURKEY.dashCooldown;
    turkey.stamina -= TURKEY.dashCost;
  }
  turkey.dashTime = Math.max(0, turkey.dashTime - dt);
  turkey.dashCooldown = Math.max(0, turkey.dashCooldown - dt);
  turkey.stamina = Math.min(TURKEY.staminaMax, turkey.stamina + TURKEY.staminaRefill * dt);
  turkey.invulnerable = Math.max(0, turkey.invulnerable - dt);

  if (input.jump && turkey.onGround) {
    turkey.vy = -TURKEY.jumpSpeed;
    turkey.onGround = false;
  }
  turkey.vy += TURKEY.gravity * dt;
  turkey.y += turkey.vy * dt;
  if (turkey.y >= GROUND_Y - turkey.height) {
    turkey.y = GROUND_Y - turkey.height;
    turkey.vy = 0;
    turkey.onGround = true;
  }

  // Hiding: only inside a haystack, only on the ground.
  const inHay = world.haystacks.some(
    (hay) => cameraX + turkey.x > hay.x - 10 && cameraX + turkey.x + turkey.width < hay.x + hay.width + 10,
  );
  turkey.hidden = Boolean(input.hide && inHay && turkey.onGround);

  // The world scrolls while the turkey runs: hiding stops it, a stumble
  // crawls it, a dash doubles it. Distance grows with the scroll.
  world.stumble = Math.max(0, world.stumble - dt);
  const scrollSpeed = turkey.hidden ? 0 : world.stumble > 0 ? 80 : speed;
  const scroll = scrollSpeed * dt;
  world.distance += scroll / 10;
  world.score += Math.round(scroll / 10) * SCORE.metre;
  world.stage = stageAt(world.distance);
  generateAhead(world, distanceToX(world.distance) + VIEW.width + 800);

  // --- Farmer -----------------------------------------------------------
  cameraX = distanceToX(world.distance);
  events = updateFarmer(world, dt, events, cameraX);

  // --- Hazards ----------------------------------------------------------
  const turkeyBox = { x: cameraX + turkey.x, y: turkey.y, width: turkey.width, height: turkey.height };
  for (const fence of world.fences) {
    if (Math.abs(fence.x - cameraX) > VIEW.width + 200) continue;
    if (overlaps(turkeyBox, fence) && turkey.onGround) {
      events |= hurtTurkey(world);
      turkey.x = Math.max(40, turkey.x - 60);
    }
  }
  for (const oven of world.ovens) {
    if (Math.abs(oven.x - cameraX) > VIEW.width + 200) continue;
    if (overlaps(turkeyBox, oven)) {
      world.message = 'The oven burns! Get out!';
      world.messageTime = 1.2;
      const hurt = hurtTurkey(world);
      events |= hurt;
      if (hurt & EVENT_HURT) turkey.x = Math.max(40, turkey.x - 90);
    }
  }
  for (const knife of world.knives) {
    // A knife far ahead of the camera waits: its telegraph only starts once
    // the turkey can see where it will land.
    if (knife.x - cameraX > VIEW.width + 100) continue;
    if (knife.kind === 'falling') {
      if (knife.state === 'warn') {
        knife.stateTime += dt;
        if (knife.stateTime >= knife.telegraph) {
          knife.state = 'fall';
          knife.stateTime = 0;
        }
      } else if (knife.state === 'fall') {
        knife.y += knife.speed * dt;
        if (knife.y > GROUND_Y) {
          knife.state = 'stuck';
          knife.y = GROUND_Y - knife.height + 8;
          knife.stateTime = 0;
        }
      } else {
        knife.stateTime += dt;
        if (knife.stateTime > 2.5) knife.state = 'gone';
      }
      if (knife.state !== 'gone' && knife.state !== 'warn' && overlaps(turkeyBox, knife)) {
        events |= hurtTurkey(world);
        knife.state = 'gone';
      }
    } else {
      // Swinging knife: a pendulum under the barn ceiling.
      knife.stateTime += dt;
      const swing = Math.sin(knife.stateTime * 2.2) * 130;
      const blade = { x: knife.x + swing, y: knife.y, width: knife.width, height: knife.height };
      if (overlaps(turkeyBox, blade)) events |= hurtTurkey(world);
    }
  }
  for (const pumpkin of world.pumpkins) {
    // A pumpkin off screen waits where it was left; it only rolls once the
    // turkey can see it.
    if (pumpkin.x - cameraX > VIEW.width + 100 || pumpkin.x - cameraX < -200) continue;
    pumpkin.x -= pumpkin.speed * dt;
    pumpkin.roll += (pumpkin.speed * dt) / pumpkin.radius;
    if (overlaps(turkeyBox, { x: pumpkin.x, y: pumpkin.y, width: pumpkin.radius * 2, height: pumpkin.radius * 2 })) {
      events |= hurtTurkey(world);
      pumpkin.x -= 400;
    }
  }

  // --- Pickups ----------------------------------------------------------
  for (const corn of world.corns) {
    if (corn.taken) continue;
    if (overlaps(turkeyBox, { x: corn.x, y: corn.y, width: corn.size, height: corn.size })) {
      corn.taken = true;
      world.score += corn.golden ? SCORE.goldenCorn : SCORE.corn;
      events |= EVENT_CORN;
    }
  }
  for (const bone of world.wishbones) {
    if (bone.taken) continue;
    if (overlaps(turkeyBox, { x: bone.x, y: bone.y, width: 34, height: 34 })) {
      bone.taken = true;
      world.lives = Math.min(5, world.lives + 1);
      events |= EVENT_LIFE;
    }
  }

  // --- Caught by the farmer ---------------------------------------------
  const farmerBox = { x: world.farmer.x, y: world.farmer.y, width: world.farmer.width, height: world.farmer.height };
  if (!turkey.hidden && overlaps(turkeyBox, farmerBox)) {
    events |= hurtTurkey(world);
    world.farmer.x = cameraX + turkey.x - 320;
    if (world.lives <= 0) {
      world.farmer.state = FARMER_PATROL;
    }
  }

  // --- Escape ------------------------------------------------------------
  if (world.distance >= ESCAPE_DISTANCE) {
    world.over = true;
    world.escaped = true;
    world.score += SCORE.escapeBonus;
    world.best = Math.max(world.best, world.score);
    return events | EVENT_ESCAPED;
  }
  if (world.over) {
    world.best = Math.max(world.best, world.score);
  }
  world.messageTime = Math.max(0, world.messageTime - dt);
  return events;
}

/** Reset the world to a fresh run with the same seed. */
export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  fresh.best = world.best;
  Object.keys(fresh).forEach((key) => {
    world[key] = fresh[key];
  });
}
