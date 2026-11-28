// Lullock's drawing: one canvas, painted by hand — a soft indigo sky, a
// crescent moon, the ring of lanterns, the waiting guide star, and, at the
// end, the breathing halo. Everything is drawn in soft low-contrast colours,
// and every word is painted after the dimming overlay, so the text stays
// readable even as the scene grows dark.
import { BREATH, CANVAS, PALETTE, PHASES, RING } from './config.js';
import { guideStarAngle, lanternAngle, wrapAngle } from './puzzle.js';

const TWO_PI = Math.PI * 2;

function skyGradient(ctx, dim) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.62, PALETTE.skyBottom);
  g.addColorStop(1, PALETTE.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  void dim;
}

function drawStars(ctx, puzzle) {
  for (const star of puzzle.stars) {
    const glow = 0.45 + 0.35 * Math.sin(puzzle.time * star.speed + star.twinkle);
    ctx.globalAlpha = Math.max(0.12, glow);
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, TWO_PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, time) {
  const { centreX, centreY, moonRadius } = RING;
  // A soft halo, then the crescent: a pale disc with a darker disc cut
  // from one side, so the moon reads as a crescent even when dimmed.
  const halo = ctx.createRadialGradient(centreX, centreY, moonRadius * 0.4, centreX, centreY, moonRadius * 2.1);
  halo.addColorStop(0, 'rgba(244, 236, 217, 0.20)');
  halo.addColorStop(1, 'rgba(244, 236, 217, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(centreX, centreY, moonRadius * 2.1, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = PALETTE.moon;
  ctx.beginPath();
  ctx.arc(centreX, centreY, moonRadius, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = 'rgba(18, 23, 46, 0.92)';
  ctx.beginPath();
  ctx.arc(centreX + moonRadius * 0.42, centreY - moonRadius * 0.18, moonRadius * 0.94, 0, TWO_PI);
  ctx.fill();
  // Two sleepy craters on the crescent, drifting almost imperceptibly.
  ctx.fillStyle = PALETTE.moonShade;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.arc(centreX - moonRadius * 0.42, centreY + moonRadius * 0.3, 9 + Math.sin(time * 0.2) * 1.5, 0, TWO_PI);
  ctx.arc(centreX - moonRadius * 0.62, centreY - moonRadius * 0.28, 6, 0, TWO_PI);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawGuideStar(ctx, x, y, near) {
  const pulse = near ? 1.5 + 0.5 * Math.sin(Date.now() / 240) : 1;
  const glow = ctx.createRadialGradient(x, y, 1, x, y, 30 * pulse);
  glow.addColorStop(0, 'rgba(255, 233, 184, 0.85)');
  glow.addColorStop(1, 'rgba(255, 233, 184, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 30 * pulse, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = PALETTE.settledStar;
  ctx.beginPath();
  ctx.arc(x, y, 5.5, 0, TWO_PI);
  ctx.fill();
  // Four soft points, so the guide star reads as a star, not a dot.
  ctx.strokeStyle = PALETTE.settledStar;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 13, y);
  ctx.lineTo(x + 13, y);
  ctx.moveTo(x, y - 13);
  ctx.lineTo(x, y + 13);
  ctx.stroke();
}

function drawLantern(ctx, x, y, lit, wanderer, dim) {
  // A paper lantern: a warm glow, a rounded body and a tiny flame.
  const glow = ctx.createRadialGradient(x, y, 2, x, y, lit ? 42 : 26);
  glow.addColorStop(0, lit ? 'rgba(255, 217, 160, 0.95)' : 'rgba(255, 217, 160, 0.55)');
  glow.addColorStop(1, 'rgba(255, 217, 160, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, lit ? 42 : 26, 0, TWO_PI);
  ctx.fill();
  ctx.fillStyle = lit ? PALETTE.lanternCore : PALETTE.lantern;
  ctx.globalAlpha = lit ? 1 : 0.85 - dim * 0.25;
  ctx.beginPath();
  ctx.arc(x, y, RING.lanternRadius, 0, TWO_PI);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8a6a3a';
  ctx.fillRect(x - 1.5, y - RING.lanternRadius - 5, 3, 5);
  if (wanderer) {
    // The wanderer wears a thin bright rim, so the player always knows
    // which lantern to turn toward its star.
    ctx.strokeStyle = PALETTE.settledStar;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, RING.lanternRadius + 5, 0, TWO_PI);
    ctx.stroke();
  }
}

function drawRing(ctx, puzzle, dim) {
  const { centreX, centreY, radius } = RING;
  ctx.strokeStyle = PALETTE.ringFaint;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, TWO_PI);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ring;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius - 16, 0, TWO_PI);
  ctx.stroke();
  ctx.globalAlpha = 1;
  const phase = PHASES[Math.min(puzzle.phase, PHASES.length - 1)];
  for (let i = 0; i < RING.lanterns; i += 1) {
    const angle = lanternAngle(puzzle.ringAngle, i);
    const x = centreX + Math.cos(angle) * radius;
    const y = centreY + Math.sin(angle) * radius;
    const isWanderer = puzzle.phase < PHASES.length && i === phase.wanderer;
    drawLantern(ctx, x, y, false, isWanderer, dim);
  }
}

function drawSettledStars(ctx, puzzle) {
  const { centreX, centreY, radius } = RING;
  for (let i = 0; i < PHASES.length; i += 1) {
    if (!puzzle.settled[i]) continue;
    const x = centreX + Math.cos(puzzle.settledAt[i]) * radius;
    const y = centreY + Math.sin(puzzle.settledAt[i]) * radius;
    drawGuideStar(ctx, x, y, false);
  }
}

function drawFireflies(ctx, puzzle) {
  for (const fly of puzzle.fireflies) {
    const x = fly.x + Math.cos(puzzle.time * fly.speed + fly.phase) * fly.radius;
    const y = fly.y + Math.sin(puzzle.time * fly.speed * 0.7 + fly.phase) * fly.radius * 0.5;
    ctx.globalAlpha = 0.25 + 0.3 * (0.5 + 0.5 * Math.sin(puzzle.time * 0.9 + fly.phase * 3));
    ctx.fillStyle = PALETTE.firefly;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, TWO_PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDim(ctx, dim) {
  if (dim <= 0.001) return;
  ctx.fillStyle = `rgba(6, 8, 18, ${dim.toFixed(3)})`;
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
}

function text(ctx, line, x, y, size, color, weight = '400') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line, x, y);
}

function smallText(ctx, line, x, y, color) {
  ctx.font = `15px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line, x, y);
}

// The three little constellation marks at the top: one lit per settled
// phase. A quiet progress mark, never a score.
function drawPhaseMarks(ctx, puzzle) {
  for (let i = 0; i < PHASES.length; i += 1) {
    const x = CANVAS.width / 2 - 44 + i * 44;
    const y = 36;
    ctx.globalAlpha = puzzle.settled[i] ? 1 : 0.45;
    ctx.fillStyle = puzzle.settled[i] ? PALETTE.settledStar : PALETTE.faintText;
    ctx.beginPath();
    ctx.arc(x, y, puzzle.settled[i] ? 6 : 4.5, 0, TWO_PI);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHint(ctx, puzzle) {
  if (puzzle.phase >= PHASES.length) return;
  const phase = PHASES[puzzle.phase];
  const gap = wrapAngle(guideStarAngle(puzzle.phase, puzzle.time) - lanternAngle(puzzle.ringAngle, phase.wanderer));
  const near = Math.abs(gap) < 0.35;
  smallText(
    ctx,
    near ? 'hold it there… let the lantern rest on its star' : `turn the ring — guide the bright lantern to the star of ${phase.name}`,
    CANVAS.width / 2,
    668,
    near ? PALETTE.text : PALETTE.faintText,
  );
  smallText(ctx, 'drag the ring, or hold ← →', CANVAS.width / 2, 694, PALETTE.faintText);
}

// The breathing halo: one slow circle that grows as you breathe in and
// shrinks as you breathe out, with the words to follow.
export function breathProgress(elapsed) {
  const cycle = BREATH.inSeconds + BREATH.outSeconds;
  const breathIndex = Math.floor(elapsed / cycle);
  const inCycle = elapsed - breathIndex * cycle;
  const breathingIn = inCycle < BREATH.inSeconds;
  const raw = breathingIn ? inCycle / BREATH.inSeconds : (inCycle - BREATH.inSeconds) / BREATH.outSeconds;
  const eased = raw * raw * (3 - 2 * raw); // smoothstep: no sudden starts or stops
  return {
    breathIndex,
    breathingIn,
    size: breathingIn ? 0.35 + 0.65 * eased : 1 - 0.65 * eased,
    done: breathIndex >= BREATH.breaths,
  };
}

function drawBreathing(ctx, elapsed) {
  const { centreX, centreY } = RING;
  const breath = breathProgress(elapsed);
  const radius = 60 + breath.size * 150;
  const halo = ctx.createRadialGradient(centreX, centreY, radius * 0.2, centreX, centreY, radius * 1.25);
  halo.addColorStop(0, 'rgba(244, 236, 217, 0.30)');
  halo.addColorStop(0.7, 'rgba(200, 210, 240, 0.10)');
  halo.addColorStop(1, 'rgba(200, 210, 240, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius * 1.25, 0, TWO_PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 234, 246, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, TWO_PI);
  ctx.stroke();
  text(ctx, breath.breathingIn ? 'breathe in…' : 'breathe out…', centreX, centreY, 40, PALETTE.text, '300');
  const left = BREATH.breaths - breath.breathIndex;
  smallText(ctx, left > 1 ? `${left} slow breaths left` : 'one last slow breath', centreX, centreY + 62, PALETTE.faintText);
  return breath;
}

// Paint one frame. `view` carries the session screen, the shown dim level
// and, for the breathing cue, how long the cue has run.
export function drawScene(ctx, puzzle, view) {
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  skyGradient(ctx, view.dim);
  drawStars(ctx, puzzle);
  if (view.screen === 'breathing' || view.screen === 'goodnight') {
    // The dial rests while the breathing cue runs: moon, ring and settled
    // stars stay visible, faint, behind the halo.
    ctx.globalAlpha = 0.55;
    drawMoon(ctx, puzzle.time);
    drawRing(ctx, puzzle, view.dim);
    drawSettledStars(ctx, puzzle);
    ctx.globalAlpha = 1;
  } else {
    drawMoon(ctx, puzzle.time);
    if (view.screen === 'play' && puzzle.phase < PHASES.length) {
      // The guide star waits only once the session has begun: on the title
      // screen it would sit behind the title and muddy it.
      const angle = guideStarAngle(puzzle.phase, puzzle.time);
      const near = Math.abs(wrapAngle(angle - lanternAngle(puzzle.ringAngle, PHASES[puzzle.phase].wanderer))) < 0.35;
      drawGuideStar(ctx, RING.centreX + Math.cos(angle) * RING.radius, RING.centreY + Math.sin(angle) * RING.radius, near);
    }
    drawRing(ctx, puzzle, view.dim);
    drawSettledStars(ctx, puzzle);
  }
  drawFireflies(ctx, puzzle);
  drawDim(ctx, view.dim);

  // Words are painted after the dim, so they stay readable as it darkens.
  if (view.screen === 'title') {
    text(ctx, 'Lullock', CANVAS.width / 2, 108, 64, PALETTE.text, '300');
    smallText(ctx, 'the moon dial — a slow bedtime puzzle', CANVAS.width / 2, 152, PALETTE.faintText);
    text(ctx, 'Begin', CANVAS.width / 2, 600, 30, PALETTE.settledStar, '400');
    smallText(ctx, 'click, or press any key — no hurry, nothing to win', CANVAS.width / 2, 636, PALETTE.faintText);
  } else if (view.screen === 'play') {
    drawPhaseMarks(ctx, puzzle);
    drawHint(ctx, puzzle);
  } else if (view.screen === 'breathing') {
    drawBreathing(ctx, view.breathElapsed);
  } else if (view.screen === 'goodnight') {
    text(ctx, 'goodnight', CANVAS.width / 2, CANVAS.height / 2 - 30, 52, PALETTE.text, '300');
    smallText(ctx, 'the moon will keep your place — press any key to begin again', CANVAS.width / 2, CANVAS.height / 2 + 34, PALETTE.faintText);
  }
}
