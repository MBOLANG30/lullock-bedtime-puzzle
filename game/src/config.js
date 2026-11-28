// Lullock — the Moon Dial: every tunable number lives here, in one place,
// so the feel of the wind-down (how fast the ring may turn, how far the
// scene dims after each settled constellation, how slow a breath is) can be
// read and changed without touching the puzzle, the sound or the drawing.
export const CANVAS = { width: 1280, height: 720 };

export const PALETTE = {
  skyTop: '#252e55',
  skyBottom: '#12172e',
  horizon: '#3a4470',
  moon: '#f4ecd9',
  moonShade: '#cfc3a4',
  ring: '#7e88ad',
  ringFaint: '#565f86',
  lantern: '#ffd9a0',
  lanternCore: '#fff3d6',
  star: '#e8ecf7',
  guide: '#aab4d6',
  settledStar: '#ffe9b8',
  text: '#e6eaf6',
  faintText: '#a7aec9',
  firefly: '#ffe9b8',
};

// The moon dial: a crescent moon at the centre, a ring of lanterns turning
// slowly around it, and the constellation points the lanterns must meet.
export const RING = {
  centreX: 640,
  centreY: 330,
  radius: 205,
  lanterns: 8,
  lanternRadius: 13,
  moonRadius: 108,
};

// Rotation is deliberately unhurried: the ring may never turn fast, and it
// eases toward the player's drag or key hold instead of snapping to it.
export const ROTATION = {
  maxSpeed: 0.42, // radians per second, the fastest the ring ever turns
  ease: 0.10, // how quickly the ring's speed follows the player's hand
  snap: 0.085, // radians: close enough to a guide point to settle
  dwellSeconds: 0.7, // how long the lantern must linger on its star to settle
};

// One constellation per phase, three phases per session. Each phase names
// which lantern wanders (its index on the ring) and where in the sky its
// guide star waits (an angle, 0 = east, turning anticlockwise upward).
// The guide star drifts a little, so the player follows it gently.
export const PHASES = [
  { wanderer: 0, starAngle: -Math.PI / 2, drift: 0.10, chime: 523.25, name: 'the Heron' },
  { wanderer: 3, starAngle: Math.PI * 0.62, drift: 0.13, chime: 392.0, name: 'the Lantern Moth' },
  { wanderer: 5, starAngle: Math.PI * 1.18, drift: 0.09, chime: 329.63, name: 'the Sleeping Fox' },
];

// How dark the scene gets after each settled constellation (0 = opening
// brightness, 1 = fully dark). The last step is the breathing cue.
export const DIM_STEPS = [0, 0.26, 0.5, 0.72];

// One slow breath: four seconds in, six seconds out, four breaths in all.
export const BREATH = { inSeconds: 4, outSeconds: 6, breaths: 4 };

// The pad's loudness follows the dimming: each step quiets it a little more.
// Level 0 is the opening; level 4 is the breathing cue.
export const AUDIO = {
  padGain: 0.055,
  gains: [1, 0.74, 0.5, 0.3, 0.16],
  padNotes: [110, 164.81, 220],
};
