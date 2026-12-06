// Driftlight Survey — input. Keyboard thrust (WASD or arrows), Space or a mouse
// click fires a ping, P or Escape pauses, Enter confirms on the title and end
// screens. Touch: drag to thrust toward the finger, tap to ping.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_PING = 'ping';

const KEY_THURST = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let touchThrust = { tx: 0, ty: 0 };
  let touchId = null;
  let touchStart = null;
  let pingQueued = false;

  function keyName(event) {
    return event.code;
  }

  function onKeyDown(event) {
    // Space and the arrows would scroll the page; the game owns them.
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (event.code === 'Space' && !event.repeat) pingQueued = true;
    if (event.code === 'Enter' && !event.repeat) pressed.add(ACTION_CONFIRM);
    if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) pressed.add(ACTION_PAUSE);
    held.add(keyName(event));
  }

  function onKeyUp(event) {
    held.delete(keyName(event));
  }

  function onBlur() {
    held.clear();
    touchThrust = { tx: 0, ty: 0 };
    touchId = null;
  }

  function onPointerDown(event) {
    if (event.pointerType === 'touch') return;
    pingQueued = true;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function onTouchStart(event) {
    event.preventDefault();
    const touch = event.changedTouches[0];
    touchId = touch.identifier;
    touchStart = canvasPoint(touch);
  }

  function onTouchMove(event) {
    event.preventDefault();
    if (touchId === null) return;
    for (const touch of event.changedTouches) {
      if (touch.identifier !== touchId) continue;
      const point = canvasPoint(touch);
      const dx = point.x - touchStart.x;
      const dy = point.y - touchStart.y;
      const len = Math.hypot(dx, dy);
      touchThrust = len > 12 ? { tx: dx / len, ty: dy / len } : { tx: 0, ty: 0 };
    }
  }

  function onTouchEnd(event) {
    event.preventDefault();
    for (const touch of event.changedTouches) {
      if (touch.identifier !== touchId) continue;
      const point = canvasPoint(touch);
      const moved = Math.hypot(point.x - touchStart.x, point.y - touchStart.y);
      if (moved <= 12) pingQueued = true;
      touchThrust = { tx: 0, ty: 0 };
      touchId = null;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd, { passive: false });

  /** Thrust for this frame: keyboard first, touch drag otherwise. */
  function thrust() {
    let tx = 0;
    let ty = 0;
    for (const code of held) {
      const dir = KEY_THURST[code];
      if (dir) { tx += dir[0]; ty += dir[1]; }
    }
    if (tx === 0 && ty === 0) return touchThrust;
    const len = Math.hypot(tx, ty) || 1;
    return { tx: tx / len, ty: ty / len };
  }

  /** Read and clear one-frame actions: ping, confirm and pause. */
  function actions() {
    const out = { ping: pingQueued, confirm: pressed.has(ACTION_CONFIRM), pause: pressed.has(ACTION_PAUSE) };
    pingQueued = false;
    pressed.clear();
    return out;
  }

  return { thrust, actions };
}
