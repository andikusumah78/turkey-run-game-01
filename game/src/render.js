// Everything the player sees, drawn with canvas primitives: the turkey, the
// farmer, the farm and the kitchen, the HUD, and the title and end screens.
// No image files, no network — the art is code, so it always loads offline.
import { GROUND_Y, PALETTE, STAGES, VIEW } from './config.js';
import { FARMER_CHASE, FARMER_SEARCH, distanceToX } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawSky(ctx, stage) {
  const gradient = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  gradient.addColorStop(0, stage.sky);
  gradient.addColorStop(1, '#fde9c8');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y);
  // A low autumn sun and a few drifting clouds.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(1080, 110, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [x, y, w] of [[180, 90, 130], [520, 60, 170], [860, 140, 110]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGround(ctx, stage, cameraX) {
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 14);
  // Dirt speckles scrolling with the world.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  const offset = cameraX % 90;
  for (let x = -offset; x < VIEW.width; x += 90) {
    ctx.fillRect(x + 20, GROUND_Y + 34, 26, 6);
    ctx.fillRect(x + 58, GROUND_Y + 62, 18, 5);
  }
}

function drawTrees(ctx, world, cameraX) {
  for (const tree of world.trees) {
    const x = tree.x - cameraX;
    if (x < -160 || x > VIEW.width + 160) continue;
    const s = tree.size;
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(x - 5, GROUND_Y - s * 0.55, 10, s * 0.55);
    ctx.fillStyle = '#c96f2e';
    ctx.beginPath();
    ctx.arc(x, GROUND_Y - s * 0.75, s * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e07a2e';
    ctx.beginPath();
    ctx.arc(x - s * 0.22, GROUND_Y - s * 0.6, s * 0.26, 0, Math.PI * 2);
    ctx.arc(x + s * 0.24, GROUND_Y - s * 0.62, s * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const house of world.houses) {
    const x = house.x - cameraX;
    if (x < -260 || x > VIEW.width + 260) continue;
    ctx.fillStyle = house.kind === 'silo' ? '#b8b0a4' : '#a34a2a';
    if (house.kind === 'silo') {
      ctx.fillRect(x, GROUND_Y - 190, 70, 190);
      ctx.beginPath();
      ctx.arc(x + 35, GROUND_Y - 190, 35, Math.PI, 0);
      ctx.fill();
    } else {
      ctx.fillRect(x, GROUND_Y - 120, 150, 120);
      ctx.fillStyle = '#5a2d18';
      ctx.beginPath();
      ctx.moveTo(x - 12, GROUND_Y - 118);
      ctx.lineTo(x + 75, GROUND_Y - 178);
      ctx.lineTo(x + 162, GROUND_Y - 118);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f7e3b0';
      ctx.fillRect(x + 58, GROUND_Y - 78, 34, 78);
    }
  }
}

function drawTurkey(ctx, world) {
  const t = world.turkey;
  if (t.hidden) return; // Hidden in the haystack: only a tail feather shows.
  const bob = t.onGround ? Math.sin(t.runCycle * 2) * 3 : 0;
  const x = t.x;
  const y = t.y + bob;
  const blink = t.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.35;
  // Tail feathers, fanned.
  ctx.fillStyle = PALETTE.turkeyFeather;
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(x + 14, y + 30);
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(0, -26, 9, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Body.
  ctx.fillStyle = PALETTE.turkeyBody;
  ctx.beginPath();
  ctx.ellipse(x + 32, y + 32, 30, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyDark;
  ctx.beginPath();
  ctx.ellipse(x + 32, y + 40, 24, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  // Wing.
  ctx.fillStyle = PALETTE.turkeyFeather;
  ctx.beginPath();
  ctx.ellipse(x + 26, y + 30, 16, 10, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Head and beak, facing the run direction.
  const dir = t.facing >= 0 ? 1 : -1;
  const hx = x + 32 + dir * 22;
  ctx.fillStyle = PALETTE.turkeyHead;
  ctx.beginPath();
  ctx.arc(hx, y + 10, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.turkeyBeak;
  ctx.beginPath();
  ctx.moveTo(hx + dir * 10, y + 8);
  ctx.lineTo(hx + dir * 24, y + 12);
  ctx.lineTo(hx + dir * 10, y + 16);
  ctx.closePath();
  ctx.fill();
  // Wattle.
  ctx.fillStyle = PALETTE.turkeyWattle;
  ctx.beginPath();
  ctx.ellipse(hx + dir * 8, y + 20, 4, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(hx + dir * 4, y + 6, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Legs, scissoring while running; tucked under the body while airborne.
  ctx.strokeStyle = PALETTE.turkeyBeak;
  ctx.lineWidth = 4;
  const swing = t.onGround ? Math.sin(t.runCycle) * 10 : 6;
  const feetY = t.onGround ? GROUND_Y : y + 56;
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 52);
  ctx.lineTo(x + 24 + swing, feetY);
  ctx.moveTo(x + 40, y + 52);
  ctx.lineTo(x + 40 - swing, feetY);
  ctx.stroke();
  ctx.restore();
}

function drawFarmer(ctx, world) {
  const f = world.farmer;
  // The farmer lives in world x; the screen shows him through the camera.
  const x = f.x - distanceToX(world.distance);
  const y = f.y;
  const walking = Math.sin(f.stepCycle * 2) * 4;
  // Legs.
  ctx.strokeStyle = PALETTE.farmerOveralls;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(x + 28, y + 66);
  ctx.lineTo(x + 28 + walking, GROUND_Y);
  ctx.moveTo(x + 44, y + 66);
  ctx.lineTo(x + 44 - walking, GROUND_Y);
  ctx.stroke();
  // Body: overalls and shirt.
  ctx.fillStyle = PALETTE.farmerOveralls;
  ctx.fillRect(x + 16, y + 52, 40, 44);
  ctx.fillStyle = PALETTE.farmerShirt;
  ctx.fillRect(x + 14, y + 26, 44, 30);
  // Arms reaching forward when chasing.
  ctx.strokeStyle = PALETTE.farmerShirt;
  ctx.lineWidth = 8;
  const reach = f.state === FARMER_CHASE ? 16 : 4;
  ctx.beginPath();
  ctx.moveTo(x + 30, y + 32);
  ctx.lineTo(x + 30 + f.facing * (18 + reach), y + 48);
  ctx.moveTo(x + 42, y + 32);
  ctx.lineTo(x + 42 + f.facing * (14 + reach), y + 50);
  ctx.stroke();
  // Head.
  ctx.fillStyle = PALETTE.farmerSkin;
  ctx.beginPath();
  ctx.arc(x + 36, y + 14, 13, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = PALETTE.farmerHat;
  ctx.beginPath();
  ctx.ellipse(x + 36, y + 4, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 24, y - 8, 24, 12);
  // Angry eyes when chasing.
  ctx.fillStyle = '#1c1c1c';
  ctx.beginPath();
  ctx.arc(x + 36 + f.facing * 5, y + 12, 2.4, 0, Math.PI * 2);
  ctx.fill();
  // Spotted "!" and search "?" above the farmer.
  if (f.state === FARMER_CHASE) {
    ctx.fillStyle = '#c0392b';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', x + 36, y - 26);
  } else if (f.state === FARMER_SEARCH) {
    ctx.fillStyle = '#7a5a00';
    ctx.font = 'bold 40px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', x + 36, y - 26);
  }
}

function drawObstacles(ctx, world, cameraX) {
  for (const fence of world.fences) {
    const x = fence.x - cameraX;
    if (x < -80 || x > VIEW.width + 80) continue;
    ctx.fillStyle = PALETTE.fence;
    ctx.fillRect(x, fence.y, 6, fence.height);
    ctx.fillRect(x + fence.width - 6, fence.y, 6, fence.height);
    ctx.fillRect(x - 4, fence.y + 8, fence.width + 8, 8);
    ctx.fillRect(x - 4, fence.y + 26, fence.width + 8, 8);
  }
  for (const hay of world.haystacks) {
    const x = hay.x - cameraX;
    if (x < -160 || x > VIEW.width + 160) continue;
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y);
    ctx.lineTo(x + hay.width / 2, hay.y);
    ctx.lineTo(x + hay.width, GROUND_Y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x + (hay.width * i) / 4, hay.y + 26);
      ctx.lineTo(x + (hay.width * i) / 4 - 8, GROUND_Y - 6);
      ctx.stroke();
    }
    // A hidden turkey leaves a tail feather poking out.
    if (world.turkey.hidden) {
      ctx.fillStyle = PALETTE.turkeyFeather;
      ctx.beginPath();
      ctx.ellipse(x + hay.width / 2, hay.y + 6, 8, 16, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const oven of world.ovens) {
    const x = oven.x - cameraX;
    if (x < -240 || x > VIEW.width + 240) continue;
    const glow = 0.55 + Math.sin(world.time * 5) * 0.2;
    ctx.fillStyle = `rgba(255,123,47,${glow.toFixed(2)})`;
    ctx.fillRect(x - 12, oven.y - 30, oven.width + 24, oven.height + 30);
    ctx.fillStyle = PALETTE.oven;
    roundRect(ctx, x, oven.y, oven.width, oven.height, 10);
    ctx.fill();
    ctx.fillStyle = '#ffcf5c';
    ctx.fillRect(x + 16, oven.y + 18, oven.width - 32, 44);
    ctx.fillStyle = '#3d3d3d';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN · HOT!', x + oven.width / 2, oven.y + 88);
    ctx.fillStyle = '#ff7b2f';
    for (let i = 0; i < 3; i += 1) {
      const fx = x + 30 + i * 60;
      const fh = 18 + Math.sin(world.time * 6 + i * 2) * 6;
      ctx.beginPath();
      ctx.moveTo(fx - 10, oven.y);
      ctx.quadraticCurveTo(fx, oven.y - fh - 8, fx + 10, oven.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  for (const knife of world.knives) {
    const x = knife.x - cameraX;
    if (x < -80 || x > VIEW.width + 80) continue;
    if (knife.state === 'gone') continue;
    if (knife.kind === 'falling' && knife.state === 'warn') {
      // Telegraph: a flashing marker where the knife will land.
      ctx.fillStyle = `rgba(192,57,43,${(0.4 + Math.sin(world.time * 14) * 0.3).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(x + 13, GROUND_Y - 44);
      ctx.lineTo(x + 33, GROUND_Y - 12);
      ctx.lineTo(x - 7, GROUND_Y - 12);
      ctx.closePath();
      ctx.fill();
      continue;
    }
    const swing = knife.kind === 'swing' ? Math.sin(knife.stateTime * 2.2) * 130 : 0;
    const kx = x + swing;
    ctx.save();
    ctx.translate(kx + knife.width / 2, knife.y);
    if (knife.kind === 'swing') ctx.rotate(Math.sin(knife.stateTime * 2.2) * 0.5);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-13, 10);
    ctx.lineTo(13, 10);
    ctx.lineTo(13, knife.height - 18);
    ctx.lineTo(0, knife.height);
    ctx.lineTo(-13, knife.height - 18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-13, -6, 26, 18);
    ctx.restore();
  }
  for (const pumpkin of world.pumpkins) {
    const x = pumpkin.x - cameraX;
    if (x < -80 || x > VIEW.width + 80) continue;
    ctx.save();
    ctx.translate(x, pumpkin.y + pumpkin.radius);
    ctx.rotate(pumpkin.roll);
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.ellipse(0, 0, pumpkin.radius, pumpkin.radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b95c14';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, pumpkin.radius * 0.45, pumpkin.radius * 0.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  for (const corn of world.corns) {
    if (corn.taken) continue;
    const x = corn.x - cameraX;
    if (x < -60 || x > VIEW.width + 60) continue;
    const bobY = corn.y + Math.sin(world.time * 3 + corn.x) * 4;
    ctx.fillStyle = corn.golden ? '#ffd94d' : PALETTE.corn;
    ctx.save();
    ctx.translate(x + corn.size / 2, bobY + corn.size / 2);
    ctx.rotate(0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, corn.size / 2, corn.size / 3.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#7fae4c';
    ctx.fillRect(x + corn.size / 2 - 2, bobY - 8, 4, 10);
  }
  for (const bone of world.wishbones) {
    if (bone.taken) continue;
    const x = bone.x - cameraX;
    if (x < -60 || x > VIEW.width + 60) continue;
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x, bone.y + 16);
    ctx.lineTo(x + 34, bone.y + 16);
    ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    for (const [cx, cy] of [[x, bone.y + 16], [x + 34, bone.y + 16]]) {
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 5, 6, 0, Math.PI * 2);
      ctx.arc(cx + 4, cy - 5, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawHud(ctx, world) {
  const stage = world.stage;
  // Top bar.
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  roundRect(ctx, 16, 14, 560, 64, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'left';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`Score ${world.score}`, 32, 40);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText(`${Math.floor(world.distance)} m  ·  ${stage.name}`, 32, 66);
  // Lives as hearts.
  for (let i = 0; i < 5; i += 1) {
    const x = 600 + i * 36;
    ctx.fillStyle = i < world.lives ? '#e74c3c' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x, 38, 11, 0, Math.PI * 2);
    ctx.arc(x + 18, 38, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 9, 42);
    ctx.lineTo(x + 28, 42);
    ctx.lineTo(x + 9, 62);
    ctx.closePath();
    ctx.fill();
  }
  // Stamina bar.
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  roundRect(ctx, 16, 88, 220, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  roundRect(ctx, 20, 92, 212 * (world.turkey.stamina / 100), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('DASH', 246, 104);
  // Best score.
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  roundRect(ctx, VIEW.width - 216, 14, 200, 40, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`Best ${world.best}`, VIEW.width - 32, 41);
  ctx.textAlign = 'left';
  // Escape progress: a thin track to the woods.
  const progress = Math.min(1, world.distance / 1000);
  ctx.fillStyle = 'rgba(20,16,12,0.55)';
  roundRect(ctx, 16, VIEW.height - 30, VIEW.width - 32, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7fae4c';
  roundRect(ctx, 18, VIEW.height - 28, (VIEW.width - 36) * progress, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('FARMYARD', 24, VIEW.height - 38);
  ctx.textAlign = 'right';
  ctx.fillText('THE WOODS · SAFETY', VIEW.width - 24, VIEW.height - 38);
  ctx.textAlign = 'left';
  // Transient message.
  if (world.messageTime > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW.width / 2, 140);
    ctx.textAlign = 'left';
  }
  // "Spotted" banner while the farmer chases.
  if (world.farmer.state === FARMER_CHASE) {
    ctx.fillStyle = 'rgba(192,57,43,0.85)';
    roundRect(ctx, VIEW.width / 2 - 130, 96, 260, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SPOTTED! RUN!', VIEW.width / 2, 124);
    ctx.textAlign = 'left';
  }
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(30,18,8,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('TURKEY RUN', VIEW.width / 2, 210);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('Thanksgiving Escape', VIEW.width / 2, 262);
  ctx.fillStyle = '#fff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', VIEW.width / 2, 316);
  ctx.fillText('Run 1,000 m to the woods — dodge the farmer, the knives and the oven.', VIEW.width / 2, 348);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('← → move   ·   SPACE jump   ·   ↓ hide in hay   ·   SHIFT / CLICK dash', VIEW.width / 2, 420);
  const pulse = 0.6 + Math.sin(world.time * 3) * 0.4;
  ctx.fillStyle = `rgba(255,217,77,${pulse.toFixed(2)})`;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Press any key to run!', VIEW.width / 2, 500);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('Farmyard → Barn → Kitchen · corn scores · wishbones give a life', VIEW.width / 2, 560);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world, escaped) {
  ctx.fillStyle = escaped ? 'rgba(20,60,25,0.55)' : 'rgba(60,12,8,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = escaped ? '#b8f5a0' : '#ffb3a0';
  ctx.font = 'bold 76px system-ui, sans-serif';
  ctx.fillText(escaped ? 'ESCAPED!' : 'CAUGHT!', VIEW.width / 2, 260);
  ctx.fillStyle = '#fff';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(
    escaped
      ? 'The turkey made the woods with feathers (mostly) intact. Happy Thanksgiving — somewhere else.'
      : 'The farmer finally got his Thanksgiving dinner. The turkey disagrees, but the oven does not.',
    VIEW.width / 2,
    322,
  );
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`Score ${world.score}   ·   Distance ${Math.floor(world.distance)} m`, VIEW.width / 2, 400);
  ctx.fillStyle = '#ffd94d';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`Best ${world.best}`, VIEW.width / 2, 440);
  const pulse = 0.6 + Math.sin(world.time * 3) * 0.4;
  ctx.fillStyle = `rgba(255,255,255,${pulse.toFixed(2)})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press R to run again', VIEW.width / 2, 520);
  ctx.textAlign = 'left';
}

/** Draw one frame of `world` for the given screen. */
export function drawWorld(ctx, world, screen) {
  const cameraX = distanceToX(world.distance);
  const stage = world.stage;
  drawSky(ctx, stage);
  drawTrees(ctx, world, cameraX);
  drawGround(ctx, stage, cameraX);
  drawObstacles(ctx, world, cameraX);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world);
  if (screen === SCREEN_TITLE) {
    drawTitle(ctx, world);
  } else if (screen === SCREEN_OVER) {
    drawHud(ctx, world);
    drawEnd(ctx, world, false);
  } else if (screen === SCREEN_ESCAPED) {
    drawHud(ctx, world);
    drawEnd(ctx, world, true);
  } else {
    drawHud(ctx, world);
  }
}
