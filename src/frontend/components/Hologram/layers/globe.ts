import { GLOBE_POINTS, GLOBE_RADIUS, TAU } from '../config.js';
import type { Point3D, Scene } from '../types.js';
import { rgba, wave } from '../utils.js';

// Esfera de partículas
export function createGlobe({ ctx, palette, pointer }: Scene) {
  // Reparto uniforme de puntos sobre la esfera (espiral de Fibonacci)
  const spherePoints = Array.from({ length: GLOBE_POINTS }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / GLOBE_POINTS;
    const radius = Math.sqrt(1 - y * y);
    const angle = i * Math.PI * (3 - Math.sqrt(5));
    return { x: Math.cos(angle) * radius, y, z: Math.sin(angle) * radius };
  });

  const links: [number, number][] = [];

  // Une puntos vecinos, salteados, para que parezca una red y no una malla
  for (let a = 0; a < GLOBE_POINTS; a++) {
    for (let b = a + 1; b < GLOBE_POINTS; b++) {
      const p = spherePoints[a];
      const q = spherePoints[b];
      const distance = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z);
      if (distance < 0.2 && (a * 7 + b * 13) % 5 < 3) links.push([a, b]);
    }
  }

  function project(progress: number): Point3D[] {
    const spin = progress * TAU + pointer.x * 0.5;
    const tilt = 0.38 - pointer.y * 0.4;
    const radius = GLOBE_RADIUS * (1 + 0.012 * wave(progress, 4));

    return spherePoints.map((point) => {
      const x = point.x * Math.cos(spin) + point.z * Math.sin(spin);
      const depth = -point.x * Math.sin(spin) + point.z * Math.cos(spin);
      const y = point.y * Math.cos(tilt) - depth * Math.sin(tilt);
      const z = point.y * Math.sin(tilt) + depth * Math.cos(tilt); // z > 0: cerca
      const scale = radius * (1 + 0.08 * z);
      return { x: x * scale, y: y * scale, z };
    });
  }

  // front: true = mitad cercana, false = mitad lejana
  function draw(points: Point3D[], front: boolean) {
    // La mitad cercana es más tenue sobre el logo para no taparlo
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = rgba(palette.colors.teal, front ? 0.3 : 0.38);
    ctx.beginPath();
    for (const [a, b] of links) {
      const p = points[a];
      const q = points[b];
      if (p.z + q.z > 0 !== front) continue;
      if (front && Math.hypot(p.x, p.y) < 150) continue;
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
    }
    ctx.stroke();

    for (const point of points) {
      if (point.z > 0 !== front) continue;
      const overLogo = front && Math.hypot(point.x, point.y) < 150;
      const alpha = overLogo ? 0.18 : 0.45 + 0.45 * point.z;
      const size = 1.5 + 1.3 * (point.z + 1) * 0.6;
      ctx.fillStyle = rgba(front ? palette.colors.white : palette.colors.cyan, Math.max(overLogo ? 0 : 0.2, alpha));
      ctx.fillRect(point.x - size / 2, point.y - size / 2, size, size);
    }
  }

  return { project, draw };
}
