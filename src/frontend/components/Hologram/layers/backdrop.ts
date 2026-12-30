import { TAU } from '../config.js';
import type { Scene } from '../types.js';
import { rgba } from '../utils.js';

export function drawBackdrop({ ctx }: Scene) {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 440);
  gradient.addColorStop(0, 'rgba(6,70,74,.9)');
  gradient.addColorStop(0.45, 'rgba(3,34,42,.8)');
  gradient.addColorStop(0.9, 'rgba(3,16,22,.55)');
  gradient.addColorStop(1, 'rgba(3,16,22,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 440, 0, TAU);
  ctx.fill();
}

export function drawRadarSweep({ ctx, palette }: Scene, progress: number) {
  const angle = progress * 2 * TAU;
  const gradient = ctx.createConicGradient(angle, 0, 0);
  gradient.addColorStop(0, rgba(palette.colors.cyan, 0));
  gradient.addColorStop(0.8, rgba(palette.colors.cyan, 0));
  gradient.addColorStop(1, rgba(palette.colors.cyan, 0.28));

  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, 322, 0, TAU);
  ctx.fill();

  ctx.lineWidth = 1.5;
  ctx.strokeStyle = rgba(palette.colors.white, 0.5);
  ctx.beginPath();
  ctx.moveTo(Math.cos(angle) * 280, Math.sin(angle) * 280);
  ctx.lineTo(Math.cos(angle) * 322, Math.sin(angle) * 322);
  ctx.stroke();
}
