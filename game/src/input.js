// Keyboard and mouse for Searchlight Fjord. Held keys become flight axes;
// single presses are queued as named actions for the main loop to consume.

const HELD = {
  ArrowLeft: 'bankLeft', KeyA: 'bankLeft',
  ArrowRight: 'bankRight', KeyD: 'bankRight',
  ArrowUp: 'climb', KeyR: 'climb',
  ArrowDown: 'descend', KeyF: 'descend',
  KeyW: 'throttleUp',
  KeyS: 'throttleDown',
  Space: 'winch',
};

const PRESSED = {
  KeyC: 'camera',
  KeyL: 'light',
  KeyP: 'pause',
  KeyM: 'mute',
  Enter: 'confirm',
  KeyH: 'help',
};

export function createInput(canvas, onFirstGesture) {
  const held = new Set();
  const queue = [];
  const mouse = { active: false, x: 0.5, y: 0.5 };
  let gestured = false;

  function gesture() {
    if (!gestured) {
      gestured = true;
      onFirstGesture();
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    gesture();
    if (HELD[event.code]) held.add(HELD[event.code]);
    if (PRESSED[event.code] && !event.repeat) queue.push(PRESSED[event.code]);
    if (event.code === 'Digit1') queue.push('cameraChase');
    if (event.code === 'Digit2') queue.push('cameraCockpit');
  });
  window.addEventListener('keyup', (event) => {
    if (HELD[event.code]) held.delete(HELD[event.code]);
  });
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointerdown', (event) => {
    gesture();
    mouse.active = true;
    mouse.x = event.clientX / window.innerWidth;
    mouse.y = event.clientY / window.innerHeight;
    queue.push('pointer');
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!mouse.active) return;
    mouse.x = event.clientX / window.innerWidth;
    mouse.y = event.clientY / window.innerHeight;
  });
  window.addEventListener('pointerup', () => { mouse.active = false; });

  return {
    axes() {
      let bank = (held.has('bankRight') ? 1 : 0) - (held.has('bankLeft') ? 1 : 0);
      let collective = (held.has('climb') ? 1 : 0) - (held.has('descend') ? 1 : 0);
      const throttle = (held.has('throttleUp') ? 1 : 0) - (held.has('throttleDown') ? 1 : 0);
      if (mouse.active) {
        // Dragging steers: sideways banks, vertical works the collective.
        bank = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.4));
        collective = Math.max(-1, Math.min(1, (0.52 - mouse.y) * 2.2));
      }
      return { bank, collective, throttle };
    },
    winchHeld() {
      return held.has('winch');
    },
    takeActions() {
      return queue.splice(0, queue.length);
    },
  };
}
