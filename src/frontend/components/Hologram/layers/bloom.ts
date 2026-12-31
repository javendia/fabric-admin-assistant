import { BLOOM } from '../config.js';
import type { Scene } from '../types.js';
import { createCanvas, get2d } from '../utils.js';

// Resplandor general: copia reducida del fotograma sumada encima.
// El canvas de la escena debe tener ya su tamaño definitivo.
export function createBloom({ ctx }: Scene) {
  const { canvas } = ctx;
  const bloomCanvas = createCanvas(Math.round(canvas.width / 8), Math.round(canvas.height / 8));
  const bloomCtx = get2d(bloomCanvas);
  bloomCtx.filter = 'blur(2px)';

  function apply() {
    bloomCtx.clearRect(0, 0, bloomCanvas.width, bloomCanvas.height);
    bloomCtx.drawImage(canvas, 0, 0, bloomCanvas.width, bloomCanvas.height);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = BLOOM;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bloomCanvas, 0, 0, canvas.width, canvas.height);
    ctx.restore();
  }

  return { apply };
}
