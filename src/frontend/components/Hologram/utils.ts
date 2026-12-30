import { TAU } from './config.js';

export const rgba = (color: string, alpha: number) => `rgba(${color},${alpha})`;
export const wrap = (value: number) => ((value % 1) + 1) % 1;
export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const easeOut = (value: number) => 1 - Math.pow(1 - value, 3);
export const wave = (progress: number, cycles: number, phase: number = 0) => Math.sin((progress * cycles + phase) * TAU);

export function createCanvas(width: number, height: number) {
  const element = document.createElement('canvas');
  element.width = width;
  element.height = height;
  return element;
}

export function get2d(target: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = target.getContext('2d');

  if (!ctx) throw new Error('No se pudo obtener el contexto 2D del canvas');

  return ctx;
}
