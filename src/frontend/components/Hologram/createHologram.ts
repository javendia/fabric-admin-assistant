import { BOOT_SECONDS, HALF, LOOP_SECONDS, MAX_TILT, SCENE_SIZE } from './config.js';
import DEFAULT_LOGO from './fabric-logo.svg';
import { drawBackdrop, drawRadarSweep } from './layers/backdrop.js';
import { createBloom } from './layers/bloom.js';
import { createGlobe } from './layers/globe.js';
import { drawGyroRings } from './layers/gyro.js';
import { createLogo } from './layers/logo.js';
import { drawDegreeScale, drawRings, drawVoiceRing } from './layers/rings.js';
import { createPalette } from './palette.js';
import type { HologramInstance, HologramOptions, Scene } from './types.js';
import { clamp, easeOut, get2d } from './utils.js';

export type { HologramInstance, HologramOptions } from './types.js';

export function createHologram(canvas: HTMLCanvasElement, options: HologramOptions = {}): HologramInstance {
  const { mode: initialMode = 'idle', size = 940, tilt = true, logo = DEFAULT_LOGO } = options;

  // ---------------------------------------------------------------------
  // Canvas
  // ---------------------------------------------------------------------

  // Lo que comparten todas las capas
  const scene: Scene = {
    ctx: get2d(canvas),
    palette: createPalette(initialMode),
    pointer: { x: 0, y: 0, targetX: 0, targetY: 0 },
  };
  const { ctx, palette, pointer } = scene;

  const canvasSize = size;
  canvas.width = canvasSize;
  canvas.height = canvasSize;

  // Capas que preparan datos una sola vez por instancia
  const globe = createGlobe(scene);
  const logoLayer = createLogo(scene);
  const bloom = createBloom(scene);

  // ---------------------------------------------------------------------
  // Fotograma y arranque
  // ---------------------------------------------------------------------

  // Dibuja una capa con su entrada durante el arranque: aparece, crece y gira.
  // `delay` indica cuándo empieza (0 a 1 dentro de BOOT_SECONDS).
  function drawLayer(boot: number, delay: number, spin: number, draw: () => void) {
    const amount = easeOut(clamp((boot - delay) / 0.35));
    if (amount === 0) return;
    ctx.save();
    ctx.globalAlpha = amount;
    ctx.scale(0.75 + 0.25 * amount, 0.75 + 0.25 * amount);
    ctx.rotate((1 - amount) * spin);
    draw();
    ctx.restore();
  }

  // boot: 0 = apagado, 1 = arranque completado
  function drawFrame(seconds: number, boot: number = 1) {
    const progress = (seconds / LOOP_SECONDS) % 1;
    const scale = canvasSize / SCENE_SIZE;
    const globePoints = globe.project(progress);

    ctx.setTransform(scale, 0, 0, scale, canvasSize / 2, canvasSize / 2);
    ctx.clearRect(-HALF, -HALF, SCENE_SIZE, SCENE_SIZE);

    ctx.globalCompositeOperation = 'source-over';
    drawLayer(boot, 0, 0, () => drawBackdrop(scene));

    ctx.globalCompositeOperation = 'lighter'; // las luces se suman al cruzarse
    drawLayer(boot, 0.45, 0, () => drawRadarSweep(scene, progress));
    drawLayer(boot, 0.3, -2, () => drawRings(scene, progress));
    drawLayer(boot, 0.4, 1.5, () => drawDegreeScale(scene, progress));
    drawLayer(boot, 0.5, 0, () => drawVoiceRing(scene, progress));

    // Mitad lejana, logo y mitad cercana
    drawLayer(boot, 0.15, 0, () => globe.draw(globePoints, false));
    drawLayer(boot, 0.25, 1, () => drawGyroRings(scene, progress, false));

    // Antes del logo, para que el resplandor no queme sus colores
    bloom.apply();

    drawLayer(boot, 0.05, 0, () => logoLayer.draw(progress));
    drawLayer(boot, 0.15, 0, () => globe.draw(globePoints, true));
    drawLayer(boot, 0.25, 1, () => drawGyroRings(scene, progress, true));
  }

  let lastTransform = '';

  function followPointer() {
    pointer.x += (pointer.targetX - pointer.x) * 0.06;
    pointer.y += (pointer.targetY - pointer.y) * 0.06;

    const rotateY = (pointer.x * MAX_TILT).toFixed(1);
    const rotateX = (-pointer.y * MAX_TILT).toFixed(1);
    const transform = `rotateY(${rotateY}deg) rotateX(${rotateX}deg)`;
    if (transform === lastTransform) return;

    lastTransform = transform;
    canvas.style.transform = transform;
  }

  let frameId = 0;
  let destroyed = false;
  let drawStill: (() => void) | null = null; // solo con «reducir movimiento»: repinta la imagen fija

  function animate(startTime: number) {
    const tick = (now: number) => {
      const seconds = Math.max(0, now - startTime) / 1000;
      if (canvas.offsetParent) { // solo dibuja si se ve
        if (tilt) followPointer();
        palette.blend(0.06);
        drawFrame(seconds, clamp(seconds / BOOT_SECONDS));
      }
      frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
  }

  function onPointerMove(event: PointerEvent) {
    pointer.targetX = (event.clientX / innerWidth) * 2 - 1;
    pointer.targetY = (event.clientY / innerHeight) * 2 - 1;
  }

  function onPointerLeave() {
    pointer.targetX = 0;
    pointer.targetY = 0;
  }

  function start() {
    if (destroyed) return;
    logoLayer.prepareHalo();

    // Quien prefiere menos movimiento ve una imagen fija
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      drawStill = () => {
        palette.blend(1);
        drawFrame(1);
      };
      drawStill();
      return;
    }

    if (tilt) {
      addEventListener('pointermove', onPointerMove);
      document.documentElement.addEventListener('pointerleave', onPointerLeave);
    }
    animate(performance.now());
  }

  logoLayer.load(logo, start);

  return {
    // 'idle', 'listening', 'thinking', 'speaking'
    setMode(next) {
      palette.setMode(next);
      if (drawStill) drawStill();
    },

    // Llámalo al desmontar el componente
    destroy() {
      destroyed = true;
      cancelAnimationFrame(frameId);
      removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    },
  };
}
