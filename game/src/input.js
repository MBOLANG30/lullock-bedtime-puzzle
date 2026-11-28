// Lullock's input: drag the ring with the mouse (or a finger), or hold the
// Left / Right arrow keys (A / D work too). Either way the ring turns only
// at its gentle capped pace — a fast flick never spins it. Any key or click
// also counts as the first gesture that wakes the sound and begins the
// session. The module reports what the player wants, never moves the ring
// itself; the puzzle decides how fast to follow.
import { RING, ROTATION } from './config.js';

export function attachInput(canvas, hooks) {
  const state = {
    keysHeld: new Set(),
    dragging: false,
    dragAngle: 0,
    dragDelta: 0,
    pointerDown: false,
  };

  const angleOf = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * canvas.width - RING.centreX;
    const y = ((event.clientY - rect.top) / rect.height) * canvas.height - RING.centreY;
    return Math.atan2(y, x);
  };

  const wrapDelta = (delta) => {
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return delta;
  };

  canvas.addEventListener('pointerdown', (event) => {
    hooks.onGesture();
    state.pointerDown = true;
    state.dragging = true;
    state.dragAngle = angleOf(event);
    state.dragDelta = 0;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!state.dragging) return;
    const angle = angleOf(event);
    state.dragDelta += wrapDelta(angle - state.dragAngle);
    state.dragAngle = angle;
  });

  const endDrag = () => {
    state.dragging = false;
    state.pointerDown = false;
    state.dragDelta = 0;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat && event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'a' && event.key !== 'd' && event.key !== 'A' && event.key !== 'D') {
      // Still a gesture, but not a held direction.
    }
    hooks.onGesture();
    state.keysHeld.add(event.key);
    if (['ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    state.keysHeld.delete(event.key);
  });
  window.addEventListener('blur', () => {
    state.keysHeld.clear();
    endDrag();
  });

  return {
    // The rotation the player is asking for this frame, in radians per
    // second, already capped at the ring's gentle maximum. A drag asks for
    // the dragged distance spread over the frame; keys ask for full speed.
    wantedSpeed(dt) {
      if (state.dragging && state.dragDelta !== 0) {
        const want = state.dragDelta / Math.max(dt, 0.001);
        state.dragDelta = 0;
        return Math.max(-ROTATION.maxSpeed, Math.min(ROTATION.maxSpeed, want));
      }
      const left = state.keysHeld.has('ArrowLeft') || state.keysHeld.has('a') || state.keysHeld.has('A');
      const right = state.keysHeld.has('ArrowRight') || state.keysHeld.has('d') || state.keysHeld.has('D');
      if (left && !right) return -ROTATION.maxSpeed;
      if (right && !left) return ROTATION.maxSpeed;
      return 0;
    },
    isDragging() {
      return state.pointerDown;
    },
  };
}
