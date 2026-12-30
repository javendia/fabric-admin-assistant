import type { AssistantState } from '../../types.js';

export interface HologramOptions {
  mode?: AssistantState;
  size?: number;
  tilt?: boolean;
  logo?: string;
}

export interface HologramInstance {
  setMode(next: AssistantState): void;
  destroy(): void;
}

export interface Palette {
  cyan: number[];
  teal: number[];
  lime: number[];
  white: number[];
  level: number;
}

export type ColorName = 'cyan' | 'teal' | 'lime' | 'white';

export interface Ring {
  radius: number;
  width: number;
  color: ColorName;
  alpha: number;
  turns: number;
  segments: [number, number][];
  dash?: number[];
}

export interface Point3D { x: number; y: number; z: number; }

export interface GyroRing {
  radius: number;
  tiltX: number;
  tiltZ: number;
  direction: number;
  electrons: number[];
}

/** Colores del modo actual, mezclados de forma gradual al cambiar de modo. */
export interface PaletteMixer {
  readonly colors: Readonly<Record<ColorName, string>>;
  /** Cambia en cada fotograma: léelo siempre desde aquí, no lo copies. */
  readonly voiceLevel: number;
  setMode(next: AssistantState): void;
  /** Acerca los colores al modo actual: 0 = nada, 1 = del todo. */
  blend(amount: number): void;
}

/** Posición del ratón respecto a la ventana, de -1 a 1. */
export interface Pointer {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
}

/** Lo que comparten todas las capas de un holograma. */
export interface Scene {
  ctx: CanvasRenderingContext2D;
  palette: PaletteMixer;
  pointer: Pointer;
}
