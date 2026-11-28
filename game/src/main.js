// Turkey Run — Thanksgiving Escape: the game loop, the screens, and the
// ?shot= staging hook the screenshots use. Played with keyboard and mouse,
// no network, no build step.
import { STEP, VIEW } from './config.js';
import { createInput } from './input.js';
import { createWorld, resetWorld, stepWorld } from './world.js';
import { SCREEN_ESCAPED, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { sounds } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

const input = createInput(canvas);
let world;
let screen;

if (shotName) {
  // A staged screenshot: freeze the frame the stager built, no loop updates.
  const staged = stageShot(shotName, seed);
  world = staged.world;
  screen = staged.screen;
  drawWorld(ctx, world, screen);
} else {
  world = createWorld(seed);
  screen = SCREEN_TITLE;

  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.25) dt = 0.25;
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      tick();
    }
    drawWorld(ctx, world, screen);
    input.endFrame();
  }

  function tick() {
    if (screen === SCREEN_TITLE) {
      world.time += STEP;
      if (input.anyKey) {
        sounds.unlock();
        sounds.gobble();
        screen = SCREEN_PLAY;
      }
      return;
    }
    if (screen === SCREEN_OVER || screen === SCREEN_ESCAPED) {
      world.time += STEP;
      if (input.restart) {
        resetWorld(world);
        screen = SCREEN_PLAY;
        sounds.gobble();
      }
      return;
    }
    const events = stepWorld(
      world,
      STEP,
      { move: input.move(), jump: input.jump, hide: input.hide, dash: input.dash },
    );
    if (events & 4) sounds.spotted();
    if (events & 8) sounds.hurt();
    if (events & 16) sounds.corn();
    if (events & 32) {
      sounds.corn();
      status.textContent = 'Wishbone! An extra life.';
    }
    if (events & 1) {
      screen = SCREEN_OVER;
      sounds.caught();
      status.textContent = `Caught! Score ${world.score}, distance ${Math.floor(world.distance)} metres. Press R to run again.`;
    } else if (events & 2) {
      screen = SCREEN_ESCAPED;
      sounds.escape();
      status.textContent = `Escaped! Score ${world.score}. Press R to run again.`;
    }
    if (world.distance > 0 && Math.floor(world.distance) % 100 === 0 && world.distance < 1000) {
      status.textContent = `${Math.floor(world.distance)} metres — ${world.stage.name}. Score ${world.score}.`;
    }
  }

  requestAnimationFrame(frame);
}
