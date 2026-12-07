// Harbour Lights FC — keyboard and mouse.
// One job: turn keys and clicks into an intent the main loop can read.
// It never moves a player itself; it only reports what the human asked for.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let clickPoint = null;

  const KEYMAP = {
    KeyW: 'up',
    ArrowUp: 'up',
    KeyS: 'down',
    ArrowDown: 'down',
    KeyA: 'left',
    ArrowLeft: 'left',
    KeyD: 'right',
    ArrowRight: 'right',
    ShiftLeft: 'sprint',
    ShiftRight: 'sprint',
    Space: 'pass',
    KeyK: 'shoot',
    Enter: 'shoot',
    KeyP: 'pause',
    KeyM: 'mute',
    KeyR: 'restart',
  };

  function onKeyDown(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    if (['up', 'down', 'left', 'right', 'pass', 'shoot'].includes(action)) e.preventDefault();
    if (!e.repeat) pressed.add(action);
    keys.add(action);
  }

  function onKeyUp(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    keys.delete(action);
  }

  // A key held while the window loses focus must not stick: clear them all.
  function onBlur() {
    keys.clear();
  }

  function onMouseDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    clickPoint = { x, y };
    pressed.add('clickPass');
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  return {
    // Movement intent this frame, normalised.
    move() {
      let x = 0;
      let y = 0;
      if (keys.has('left')) x -= 1;
      if (keys.has('right')) x += 1;
      if (keys.has('up')) y -= 1;
      if (keys.has('down')) y += 1;
      const d = Math.hypot(x, y);
      return d > 0 ? { x: x / d, y: y / d } : { x: 0, y: 0 };
    },
    sprint: () => keys.has('sprint'),
    shootHeld: () => keys.has('shoot'),
    // Edge-triggered actions: each fires once per press, then clears.
    takePressed(action) {
      const hit = pressed.has(action);
      if (hit) pressed.delete(action);
      return hit;
    },
    takeClick() {
      const point = clickPoint;
      clickPoint = null;
      return point;
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('mousedown', onMouseDown);
    },
  };
}
