import { GYRO_RINGS, TAU } from '../config.js';
import { drawGlow } from '../draw.js';
import type { GyroRing, Point3D, Scene } from '../types.js';
import { rgba, wave, wrap } from '../utils.js';

function getGyroPoint({ pointer }: Scene, ring: GyroRing, position: number, progress: number): Point3D {
  const angle = position * TAU;
  const tiltX = ring.tiltX + 0.14 * wave(progress, 1, ring.tiltZ) + pointer.y * 0.15;
  const tiltZ = ring.tiltZ + 0.08 * wave(progress, 1, 0.25) + pointer.x * 0.12;

  const x = Math.cos(angle) * ring.radius;
  const flatY = Math.sin(angle) * ring.radius;
  const y = flatY * Math.cos(tiltX);
  const z = (flatY * Math.sin(tiltX)) / ring.radius; // z > 0: cerca
  const scale = 1 + 0.1 * z;

  return {
    x: (x * Math.cos(tiltZ) - y * Math.sin(tiltZ)) * scale,
    y: (x * Math.sin(tiltZ) + y * Math.cos(tiltZ)) * scale,
    z,
  };
}

function strokeGyroSection(
  scene: Scene,
  ring: GyroRing,
  from: number,
  to: number,
  steps: number,
  progress: number,
) {
  const { ctx } = scene;

  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const point = getGyroPoint(scene, ring, from + ((to - from) * i) / steps, progress);
    if (i === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  }
  ctx.stroke();
}

// front: true = mitad cercana, false = mitad lejana
export function drawGyroRings(scene: Scene, progress: number, front: boolean) {
  const { ctx, palette } = scene;
  const start = front ? 0 : 0.5;

  for (const ring of GYRO_RINGS) {
    ctx.lineWidth = front ? 1.8 : 1.1;
    ctx.strokeStyle = rgba(palette.colors.cyan, front ? 0.7 : 0.3);
    strokeGyroSection(scene, ring, start, start + 0.5, 60, progress);

    // Banda graduada paralela
    ctx.setLineDash([1.5, 6]);
    ctx.lineWidth = 6;
    ctx.strokeStyle = rgba(palette.colors.teal, front ? 0.45 : 0.2);
    strokeGyroSection(scene, { ...ring, radius: ring.radius - 8 }, start, start + 0.5, 60, progress);
    ctx.setLineDash([]);

    for (const electron of ring.electrons) {
      drawElectron(scene, ring, electron + ring.direction * progress * 2, progress, front);
    }
  }
}

function drawElectron(
  scene: Scene,
  ring: GyroRing,
  electronPosition: number,
  progress: number,
  front: boolean,
) {
  const { ctx, palette } = scene;
  const steps = 30;

  for (let i = steps; i > 0; i--) {
    const position = wrap(electronPosition - ring.direction * i * 0.005);
    if (position < 0.5 !== front) continue;
    const strength = 1 - i / steps;
    ctx.lineWidth = 1 + 4 * strength;
    ctx.strokeStyle = rgba(palette.colors.white, strength * strength * 0.8);
    strokeGyroSection(scene, ring, position, position + ring.direction * 0.0052, 1, progress);
  }

  const position = wrap(electronPosition);
  if (position < 0.5 !== front) return;
  const { x, y, z } = getGyroPoint(scene, ring, position, progress);
  const scale = 1 + 0.3 * z;
  drawGlow(ctx, x, y, 30 * scale, palette.colors.teal, 0.9);
  drawGlow(ctx, x, y, 12 * scale, palette.colors.white, 1);
}
