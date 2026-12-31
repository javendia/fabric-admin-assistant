import { FONT, RINGS, TAU } from '../config.js';
import { strokeArc, strokeTicks } from '../draw.js';
import type { Scene } from '../types.js';
import { rgba, wave } from '../utils.js';

export function drawRings({ ctx, palette }: Scene, progress: number) {
  for (const ring of RINGS) {
    ctx.setLineDash(ring.dash || []);
    for (const [start, length] of ring.segments) {
      const startAngle = (start + ring.turns * progress) * TAU;
      strokeArc(ctx, ring.radius, startAngle, startAngle + length * TAU, ring.width, palette.colors[ring.color], ring.alpha);
    }
  }
  ctx.setLineDash([]);
}

// Onda circular, como la de una voz. Suma de senos con ciclos enteros.
export function drawVoiceRing({ ctx, palette }: Scene, progress: number) {
  const count = 180;
  const envelope = (0.55 + 0.45 * wave(progress, 3)) * palette.voiceLevel;

  ctx.lineWidth = 2;
  ctx.strokeStyle = rgba(palette.colors.cyan, 0.75);
  strokeTicks(ctx, count, 285, (i) => {
    const position = i / count;
    const level =
      0.5 * Math.sin((position * 6 + progress * 2) * TAU) +
      0.3 * Math.sin((position * 17 - progress * 5) * TAU) +
      0.2 * Math.sin((position * 41 + progress * 9) * TAU);
    return 288 + 27 * Math.abs(level) * envelope;
  });
}

export function drawDegreeScale({ ctx, palette }: Scene, progress: number) {
  const rotation = -progress * TAU;

  ctx.lineWidth = 1;
  ctx.strokeStyle = rgba(palette.colors.cyan, 0.55);
  strokeTicks(ctx, 180, 324, (i) => (i % 5 === 0 ? null : 329), rotation);

  ctx.lineWidth = 2;
  ctx.strokeStyle = rgba(palette.colors.white, 0.75);
  strokeTicks(ctx, 36, 324, () => 335, rotation);

  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = rgba(palette.colors.cyan, 0.85);
  for (let degrees = 0; degrees < 360; degrees += 30) {
    ctx.save();
    ctx.rotate((degrees / 360) * TAU + rotation);
    ctx.translate(0, -384);
    ctx.fillText(String(degrees).padStart(3, '0'), 0, 0);
    ctx.restore();
  }
}
