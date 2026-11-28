// Keyboard and mouse input, read as a held-keys set plus edge-triggered
// actions the world consumes once per press.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let pointerDown = false;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const key = keyName(event);
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(key);
    held.add(key);
  }

  function onKeyUp(event) {
    held.delete(keyName(event));
  }

  function onPointerDown(event) {
    event.preventDefault();
    pointerDown = true;
    pressed.add('pointer');
  }

  function onPointerUp() {
    pointerDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    held,
    pressed,
    get pointerDown() {
      return pointerDown;
    },
    /** Left/right: -1, 0 or 1, from arrows or A/D. */
    move() {
      const left = held.has('ArrowLeft') || held.has('a') ? 1 : 0;
      const right = held.has('ArrowRight') || held.has('d') ? 1 : 0;
      return right - left;
    },
    get jump() {
      return pressed.has(' ') || pressed.has('ArrowUp') || pressed.has('w');
    },
    get hide() {
      return held.has('ArrowDown') || held.has('s');
    },
    get dash() {
      return pressed.has('Shift') || pressed.has('pointer');
    },
    get restart() {
      return pressed.has('r') || pressed.has('Enter') || pressed.has('pointer');
    },
    get anyKey() {
      return pressed.size > 0;
    },
    /** Clear the edge-triggered presses after the world has read them. */
    endFrame() {
      pressed.clear();
    },
  };
}
