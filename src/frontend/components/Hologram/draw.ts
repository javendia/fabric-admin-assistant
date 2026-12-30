import { TAU } from './config.js';
import { rgba } from './utils.js';

export function drawGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  alpha: number,
) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, rgba(color, alpha));
  gradient.addColorStop(0.35, rgba(color, alpha * 0.35));
  gradient.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

export function strokeArc(
  ctx: CanvasRenderingContext2D,
  radius: number,
  startAngle: number,
  endAngle: number,
  width: number,
  color: string,
  alpha: number,
) {
  ctx.lineWidth = width;
  ctx.strokeStyle = rgba(color, alpha);
  ctx.beginPath();
  ctx.arc(0, 0, radius, startAngle, endAngle);
  ctx.stroke();
}

// Marcas radiales entre dos radios
export function strokeTicks(
  ctx: CanvasRenderingContext2D,
  count: number,
  innerRadius: number,
  getOuterRadius: (i: number) => number | null,
  rotation: number = 0
) {
  ctx.beginPath();
  for (let i = 0; i < count; i++) {
    const outerRadius = getOuterRadius(i);
    if (outerRadius === null) continue;
    const angle = (i / count) * TAU + rotation;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.moveTo(cos * innerRadius, sin * innerRadius);
    ctx.lineTo(cos * outerRadius, sin * outerRadius);
  }
  ctx.stroke();
}
