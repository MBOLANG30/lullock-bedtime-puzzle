// Lullock's puzzle: the moon dial itself. One ring of lanterns turns around
// the moon; each of three phases asks the player to turn one named lantern
// (the wanderer) onto its waiting guide star. When the lantern lingers on
// its star, it settles with a chime, the star lights, and the whole scene
// dims one step and quiets one step. There is no score, no timer and no
// fail state: the only thing that ever changes is the light going down.
import { DIM_STEPS, PHASES, RING, ROTATION } from './config.js';

// A small seeded random source, so the same seed always paints the same sky.
export function makeRng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TWO_PI = Math.PI * 2;

export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= TWO_PI;
  while (angle < -Math.PI) angle += TWO_PI;
  return angle;
}

// Where a lantern sits in the sky: the ring's angle plus its slot.
export function lanternAngle(ringAngle, index) {
  return wrapAngle(ringAngle + (index * TWO_PI) / RING.lanterns);
}

// Where this phase's guide star waits, drifting slowly back and forth.
export function guideStarAngle(phaseIndex, timeSeconds) {
  const phase = PHASES[phaseIndex];
  return phase.starAngle + Math.sin(timeSeconds * 0.11) * phase.drift;
}

export function createPuzzle(seed) {
  const rng = makeRng(seed);
  // The night sky: fixed stars and slow fireflies, placed once per seed.
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: rng() * 1280,
      y: rng() * 640,
      size: 0.6 + rng() * 1.6,
      twinkle: rng() * TWO_PI,
      speed: 0.3 + rng() * 0.7,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 7; i += 1) {
    fireflies.push({
      x: 120 + rng() * 1040,
      y: 480 + rng() * 200,
      phase: rng() * TWO_PI,
      speed: 0.12 + rng() * 0.15,
      radius: 18 + rng() * 30,
    });
  }
  return {
    seed,
    stars,
    fireflies,
    ringAngle: -0.9, // the dial starts a little off, so the first turn is inviting
    ringSpeed: 0,
    phase: 0, // 0..2 while playing; 3 once every constellation has settled
    settled: [false, false, false],
    settledAt: [0, 0, 0], // the ring angle each lantern settled at
    dwell: 0, // seconds the wanderer has lingered on its star
    dim: DIM_STEPS[0],
    time: 0,
  };
}

// How far the current wanderer is from its guide star, in radians.
export function wandererGap(puzzle) {
  if (puzzle.phase >= PHASES.length) return 0;
  const phase = PHASES[puzzle.phase];
  return wrapAngle(guideStarAngle(puzzle.phase, puzzle.time) - lanternAngle(puzzle.ringAngle, phase.wanderer));
}

// Advance the dial one frame. `wantedSpeed` is the player's capped request
// from input; the ring eases toward it. Returns 'settled' on the frame a
// constellation settles, 'playing' otherwise.
export function stepPuzzle(puzzle, wantedSpeed, dt) {
  puzzle.time += dt;
  // Ease the ring's speed toward what the player asks for: never a jump.
  puzzle.ringSpeed += (wantedSpeed - puzzle.ringSpeed) * ROTATION.ease * 60 * dt;
  if (Math.abs(puzzle.ringSpeed) < 0.001 && wantedSpeed === 0) puzzle.ringSpeed = 0;
  puzzle.ringAngle = wrapAngle(puzzle.ringAngle + puzzle.ringSpeed * dt);

  if (puzzle.phase >= PHASES.length) return 'playing';
  const gap = wandererGap(puzzle);
  if (Math.abs(gap) < ROTATION.snap) {
    puzzle.dwell += dt;
    if (puzzle.dwell >= ROTATION.dwellSeconds) {
      const phase = PHASES[puzzle.phase];
      puzzle.settled[puzzle.phase] = true;
      puzzle.settledAt[puzzle.phase] = lanternAngle(puzzle.ringAngle, phase.wanderer);
      puzzle.phase += 1;
      puzzle.dwell = 0;
      puzzle.dim = DIM_STEPS[Math.min(puzzle.phase, DIM_STEPS.length - 1)];
      return 'settled';
    }
  } else {
    puzzle.dwell = 0;
  }
  return 'playing';
}

// The scene's darkness for drawing: the settled dim, gliding smoothly
// toward it so the light never jumps.
export function currentDim(puzzle, dt, shownDim) {
  const step = 1 - Math.exp(-dt * 0.9);
  return shownDim + (puzzle.dim - shownDim) * step;
}
