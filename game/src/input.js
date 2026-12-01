// Keyboard and mouse: WASD/arrows move, Shift sprints, mouse aims, left click strikes or gathers,
// right click places the held structure, 1-8 pick a hotbar slot, the wheel cycles it,
// C opens crafting, F eats, E interacts, Esc/P pauses.

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, left: false, right: false, clickedLeft: false, clickedRight: false, wheel: 0 };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (!held.has(key)) pressed.add(key);
    held.add(key);
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.key.toLowerCase()));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      mouse.left = true;
      mouse.clickedLeft = true;
    } else if (event.button === 2) {
      mouse.right = true;
      mouse.clickedRight = true;
    }
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('wheel', (event) => {
    mouse.wheel += Math.sign(event.deltaY);
    event.preventDefault();
  }, { passive: false });

  function isDown(...keys) {
    return keys.some((k) => held.has(k));
  }

  return {
    mouse,
    /** Movement intent as a unit-ish vector. */
    moveVector() {
      let x = 0;
      let y = 0;
      if (isDown('a', 'arrowleft')) x -= 1;
      if (isDown('d', 'arrowright')) x += 1;
      if (isDown('w', 'arrowup')) y -= 1;
      if (isDown('s', 'arrowdown')) y += 1;
      const len = Math.hypot(x, y) || 1;
      return { x: x / len, y: y / len, moving: x !== 0 || y !== 0 };
    },
    sprinting() {
      return isDown('shift');
    },
    /** True once per key press. */
    tapped(key) {
      return pressed.has(key);
    },
    /** Clears one-frame state; call at the end of each frame. */
    endFrame() {
      pressed.clear();
      mouse.clickedLeft = false;
      mouse.clickedRight = false;
      mouse.wheel = 0;
    },
  };
}
