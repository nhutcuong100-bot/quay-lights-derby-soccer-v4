// Quay Lights Derby — input: keyboard + mouse state, edge-triggered presses.
// One job: track what the player is holding and what they just pressed.
export function makeInput() {
  return {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 640, y: 400, down: false, clicked: false, clickedX: 0, clickedY: 0 },
  };
}

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    input.keys.delete(k);
  });
  const updateMouse = (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mousedown', (e) => {
    updateMouse(e);
    input.mouse.down = true;
    input.mouse.clicked = true;
    input.mouse.clickedX = input.mouse.x;
    input.mouse.clickedY = input.mouse.y;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });
}

export function isDown(input, ...keys) {
  return keys.some((k) => input.keys.has(k));
}

export function wasPressed(input, ...keys) {
  return keys.some((k) => input.pressed.has(k));
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (isDown(input, 'a', 'ArrowLeft')) x -= 1;
  if (isDown(input, 'd', 'ArrowRight')) x += 1;
  if (isDown(input, 'w', 'ArrowUp')) y -= 1;
  if (isDown(input, 's', 'ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) {
    x *= Math.SQRT1_2;
    y *= Math.SQRT1_2;
  }
  return { x, y };
}

export function endFrameInput(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
