// Keyboard and mouse input: held keys become steer/throttle/handbrake,
// taps become one-shot actions the main loop consumes each frame.

export const ACT_CONFIRM = 1;
export const ACT_PAUSE = 2;
export const ACT_HELP = 4;
export const ACT_MUTE = 8;
export const ACT_LEFT = 16;
export const ACT_RIGHT = 32;
export const ACT_UP = 64;
export const ACT_DOWN = 128;
export const ACT_RESTART = 256;

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let clicked = null;

  const tap = {
    Enter: ACT_CONFIRM, NumpadEnter: ACT_CONFIRM,
    KeyP: ACT_PAUSE, Escape: ACT_PAUSE,
    KeyH: ACT_HELP, KeyM: ACT_MUTE, KeyR: ACT_RESTART,
    ArrowLeft: ACT_LEFT, ArrowRight: ACT_RIGHT,
    ArrowUp: ACT_UP, ArrowDown: ACT_DOWN,
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!event.repeat && tap[event.code]) actions |= tap[event.code];
    held.add(event.code);
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clicked = {
      x: (event.clientX - rect.left) / rect.width * 1280,
      y: (event.clientY - rect.top) / rect.height * 720,
    };
    actions |= ACT_CONFIRM;
  });

  return {
    drive() {
      const steer = (held.has('KeyA') || held.has('ArrowLeft') ? -1 : 0)
        + (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0);
      const throttle = (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0)
        + (held.has('KeyS') || held.has('ArrowDown') ? -1 : 0);
      return { steer, throttle, hand: held.has('Space') || held.has('ShiftLeft') || held.has('ShiftRight') };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClick() {
      const taken = clicked;
      clicked = null;
      return taken;
    },
  };
}
