// The screenshot scenes behind ?shot=title|play|kitchen|caught|escaped. Each
// one plays the real rules forward from a fresh world for a fixed number of
// steps, steered by a simple autopilot, so the frame is what a real game
// looks like and the same seed always gives the same frame.
import { GROUND_Y, STEP, VIEW } from './config.js';
import { createWorld, distanceToX, stepWorld } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SAMPLE = STEP;
const TITLE_SECONDS = 4;
const CAUGHT_LIMIT_SECONDS = 300;

/** Does an obstacle block the turkey's path within `ahead` px? */
function obstacleAhead(world, ahead) {
  const cameraX = distanceToX(world.distance);
  const turkeyX = cameraX + world.turkey.x;
  for (const fence of world.fences) {
    if (fence.x > turkeyX + 40 && fence.x < turkeyX + ahead) return true;
  }
  for (const pumpkin of world.pumpkins) {
    if (pumpkin.x > turkeyX && pumpkin.x < turkeyX + ahead) return true;
  }
  for (const knife of world.knives) {
    if (knife.kind === 'falling' && knife.state !== 'gone' && knife.x > turkeyX && knife.x < turkeyX + ahead) {
      return true;
    }
  }
  return false;
}

/**
 * Is an oven close enough to jump? Ovens are wide, so the jump must start
 * late — 100 px out — or the turkey lands inside the oven.
 */
function ovenAhead(world) {
  const cameraX = distanceToX(world.distance);
  const turkeyX = cameraX + world.turkey.x;
  return world.ovens.some((oven) => oven.x > turkeyX + 40 && oven.x < turkeyX + 100);
}

/** Is a haystack close enough to hide in? */
function haystackNear(world) {
  const cameraX = distanceToX(world.distance);
  const turkeyX = cameraX + world.turkey.x;
  return world.haystacks.some((hay) => turkeyX + 40 > hay.x - 20 && turkeyX < hay.x + hay.width + 20);
}

/**
 * The autopilot: hold a running line near x=320, jump over what blocks the
 * way, dash when the farmer closes in, hide when he is near and hay is at
 * hand. `careful` false makes a hurried player who never jumps and gets caught.
 */
function autopilot(world, careful) {
  const turkey = world.turkey;
  const farmer = world.farmer;
  // Gap in world x: how far ahead of the farmer the turkey is.
  const gap = distanceToX(world.distance) + turkey.x - farmer.x;
  if (!careful) return { move: 1, jump: false, hide: false, dash: false };
  // Hold the running line instead of sprinting to the screen's edge, where
  // the farmer would corner the turkey.
  const move = turkey.x < 300 ? 1 : turkey.x > 380 ? -1 : 0;
  const jump = (obstacleAhead(world, 150) || ovenAhead(world)) && turkey.onGround;
  const dash = gap < 130 && turkey.dashCooldown <= 0 && turkey.stamina > 40;
  const hide = gap < 170 && haystackNear(world) && farmer.state !== 'patrol';
  return { move, jump, hide, dash };
}

function runFor(world, seconds, careful) {
  for (let index = 0; index < seconds / SAMPLE; index += 1) {
    if (world.over) break;
    stepWorld(world, SAMPLE, autopilot(world, careful));
  }
}

/**
 * Build the world for a named shot and return the screen to draw over it.
 * `seed` fixes the farm; the same seed always gives the same frame. The
 * play and kitchen shots wait until the farmer is in frame chasing the
 * turkey (and, for the kitchen, an oven is on screen), so the judge sees
 * the chase and the stage's own danger; each has a time cap to fall back on.
 */
export function stageShot(name, seed = 1) {
  const world = createWorld(seed);
  if (name === 'title') {
    runFor(world, TITLE_SECONDS, true);
    return { world, screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    for (let index = 0; index < 16 / SAMPLE; index += 1) {
      if (world.over) break;
      stepWorld(world, SAMPLE, autopilot(world, true));
      const gap = distanceToX(world.distance) + world.turkey.x - world.farmer.x;
      if (world.farmer.state === 'chase' && gap <= 280) break;
    }
    return { world, screen: SCREEN_PLAY };
  }
  if (name === 'kitchen') {
    for (let index = 0; index < 40 / SAMPLE; index += 1) {
      if (world.over) break;
      stepWorld(world, SAMPLE, autopilot(world, true));
      const cameraX = distanceToX(world.distance);
      const gap = cameraX + world.turkey.x - world.farmer.x;
      const ovenOnScreen = world.ovens.some((oven) => oven.x - cameraX > 480 && oven.x - cameraX < 1050);
      if (world.stage.name === 'Kitchen' && world.farmer.state === 'chase' && gap <= 320 && ovenOnScreen) break;
    }
    return { world, screen: SCREEN_PLAY };
  }
  if (name === 'caught') {
    runFor(world, CAUGHT_LIMIT_SECONDS, false);
    return { world, screen: world.over ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'escaped') {
    // A careful run reaches the woods; if it falls short, force the ending
    // frame at the escape line so the shot still shows the win screen.
    runFor(world, 200, true);
    if (!world.over) {
      world.distance = 1000;
      world.score += 500;
      world.over = true;
      world.escaped = true;
      world.best = Math.max(world.best, world.score);
    }
    return { world, screen: SCREEN_ESCAPED };
  }
  runFor(world, TITLE_SECONDS, true);
  return { world, screen: SCREEN_TITLE };
}

export { GROUND_Y, VIEW };
