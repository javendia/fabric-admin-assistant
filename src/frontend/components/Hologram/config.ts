import type { AssistantState } from '../../types.js';
import type { ColorName, GyroRing, Palette, Ring } from './types.js';

export const LOOP_SECONDS = 8;    // duración del bucle
export const BOOT_SECONDS = 2.6;  // duración de la secuencia de arranque
export const SCENE_SIZE = 1000;   // tamaño lógico; el origen está en el centro
export const LOGO_WIDTH = 316;    // incluye el margen que trae el SVG
export const GLOBE_RADIUS = 212;
export const GLOBE_POINTS = 420;
export const BLOOM = 0.55;        // intensidad del resplandor general (0 a 1)
export const MAX_TILT = 10;       // grados de inclinación al mover el ratón
export const FONT = 'ui-monospace, "Cascadia Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace';

export const TAU = Math.PI * 2;
export const HALF = SCENE_SIZE / 2;
export const LOGO_PX = { width: 800, height: 800 }; // lienzo donde se dibuja el logo
export const HALO_MARGIN = 100; // margen alrededor del logo para que quepa el halo

export const COLOR_NAMES: ColorName[] = ['cyan', 'teal', 'lime', 'white'];

// Paletas por estado; el holograma pasa de una a otra de forma gradual
export const PALETTES: Record<AssistantState, Palette> = {
  speaking:  { cyan: [80, 235, 240],  teal: [20, 215, 180], lime: [185, 250, 150], white: [228, 255, 250], level: 1 },
  listening: { cyan: [110, 235, 200], teal: [40, 200, 140], lime: [185, 250, 150], white: [228, 255, 250], level: 0.35 },
  thinking:  { cyan: [255, 190, 90],  teal: [225, 130, 30], lime: [255, 230, 150], white: [255, 246, 225], level: 0.7 },
  idle:      { cyan: [110, 140, 145], teal: [60, 85, 92],   lime: [130, 150, 150], white: [190, 205, 205], level: 0.05 },
};

/**
 * Anillos planos.
 *
 * turns: vueltas por bucle (entero, para que el bucle no salte)
 * segments: tramos [inicio, longitud] en vueltas · dash: trazo discontinuo
 */
export const RINGS: Ring[] = [
  { radius: 280, width: 1,   color: 'teal', alpha: 0.55, turns: 0,  segments: [[0, 1]] },
  { radius: 322, width: 1,   color: 'cyan', alpha: 0.5,  turns: 0,  segments: [[0, 1]] },
  { radius: 352, width: 15,  color: 'teal', alpha: 0.42, turns: 1,  segments: [[0, 0.17], [0.25, 0.06], [0.5, 0.21], [0.8, 0.04]] },
  { radius: 352, width: 15,  color: 'cyan', alpha: 0.8,  turns: 1,  segments: [[0.18, 0.012], [0.32, 0.012], [0.72, 0.012]] },
  { radius: 365, width: 1.5, color: 'cyan', alpha: 0.8,  turns: -1, segments: [[0.05, 0.3], [0.55, 0.12]] },
  { radius: 404, width: 5,   color: 'cyan', alpha: 0.4,  turns: -1, segments: [[0, 0.3], [0.42, 0.38]], dash: [2, 7] },
  { radius: 418, width: 2,   color: 'cyan', alpha: 0.75, turns: 1,  segments: [[0.02, 0.14], [0.36, 0.1], [0.66, 0.2]] },
  { radius: 418, width: 5,   color: 'lime', alpha: 0.85, turns: 1,  segments: [[0.17, 0.035], [0.87, 0.02]] },
];

/**
 * Anillos en 3D (giroscopio), cada uno con sus electrones.
 * tiltX / tiltZ: orientación en radianes · electrons: posición inicial (0 a 1)
 */
export const GYRO_RINGS: GyroRing[] = [
  { radius: 262, tiltX: 1.25,  tiltZ: 0.5,   direction: 1,  electrons: [0, 0.5] },
  { radius: 262, tiltX: 1.25,  tiltZ: -0.55, direction: -1, electrons: [0.2, 0.7] },
  { radius: 268, tiltX: 1.38,  tiltZ: 1.57,  direction: 1,  electrons: [0.35] },
];
