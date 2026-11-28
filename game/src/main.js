// Lullock's bootstrap: the session state machine — title, play, breathing,
// goodnight — and the screenshot scenes behind ?shot=start|play|end&seed=1.
// A session is one slow rotating puzzle that dims and quiets, then closes
// on a short breathing cue. No score, no timer, no fail state.
import { BREATH, CANVAS } from './config.js';
import { LullabyAudio } from './audio.js';
import { attachInput } from './input.js';
import { createPuzzle, currentDim, stepPuzzle } from './puzzle.js';
import { breathProgress, drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1) || 1;

const audio = new LullabyAudio();
const puzzle = createPuzzle(seed);

// The session: 'title' waits for the first gesture; 'play' is the dial;
// 'breathing' is the closing cue; 'goodnight' is the end of the session.
let screen = 'title';
let shownDim = 0;
let breathElapsed = 0;
let settlePause = 0;

function begin() {
  if (screen !== 'title') return;
  screen = 'play';
  audio.ensure();
  audio.setLevel(0);
}

const input = attachInput(canvas, {
  onGesture: () => {
    audio.ensure();
    if (screen === 'title') begin();
    else if (screen === 'goodnight') restart();
  },
});

function restart() {
  const fresh = createPuzzle(seed);
  Object.assign(puzzle, fresh);
  shownDim = 0;
  breathElapsed = 0;
  settlePause = 0;
  screen = 'title';
}

// The screenshot scenes: each one sets the real state to a moment of a
// real session, so the frame is what the game genuinely looks like there.
function stageShot(name) {
  if (name === 'play') {
    // Mid-session: the first constellation settled, the scene one step
    // dimmer and quieter, the second lantern near its star.
    puzzle.settled[0] = true;
    puzzle.settledAt[0] = -Math.PI / 2;
    puzzle.phase = 1;
    puzzle.dim = 0.26;
    shownDim = 0.26;
    puzzle.ringAngle = -0.35;
    puzzle.time = 42;
    screen = 'play';
  } else if (name === 'end') {
    // The closing cue: every constellation settled, the scene at its
    // darkest, the second breath halfway out.
    puzzle.settled = [true, true, true];
    puzzle.settledAt = [-Math.PI / 2, Math.PI * 0.62, Math.PI * 1.18];
    puzzle.phase = 3;
    puzzle.dim = 0.72;
    shownDim = 0.72;
    puzzle.time = 96;
    breathElapsed = BREATH.inSeconds + BREATH.outSeconds + BREATH.inSeconds + 2.5;
    screen = 'breathing';
  } else {
    // The opening: the dial at rest, the first lantern waiting for a turn.
    puzzle.time = 3;
    screen = 'title';
  }
}

if (shot) stageShot(shot);

let last = performance.now();
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;

  if (!shot) {
    if (screen === 'play') {
      if (settlePause > 0) {
        settlePause -= dt;
      } else {
        const result = stepPuzzle(puzzle, input.wantedSpeed(dt), dt);
        if (result === 'settled') {
          audio.chime([523.25, 392.0, 329.63][Math.min(puzzle.phase - 1, 2)]);
          audio.setLevel(puzzle.phase);
          settlePause = 1.4; // a soft breath of a pause before the next star
          if (puzzle.phase >= 3) {
            screen = 'breathing';
            breathElapsed = 0;
            audio.setLevel(4);
          }
        }
      }
    } else if (screen === 'breathing') {
      breathElapsed += dt;
      if (breathProgress(breathElapsed).done) screen = 'goodnight';
    }
  }

  shownDim = currentDim(puzzle, dt, shownDim);
  drawScene(ctx, puzzle, { screen, dim: shownDim, breathElapsed });
  frames += 1;
  if (frames === 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CANVAS.width, window.innerHeight / CANVAS.height);
  canvas.width = CANVAS.width;
  canvas.height = CANVAS.height;
  canvas.style.width = `${Math.floor(CANVAS.width * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// For the screenshots and for a quick check that the game is alive.
window.__lullock = {
  get screen() {
    return screen;
  },
  get phase() {
    return puzzle.phase;
  },
  get dim() {
    return shownDim;
  },
  get ringAngle() {
    return puzzle.ringAngle;
  },
};

requestAnimationFrame(frame);
