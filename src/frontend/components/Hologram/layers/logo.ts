import { HALO_MARGIN, LOGO_PX, LOGO_WIDTH } from '../config.js';
import type { Scene } from '../types.js';
import { createCanvas, get2d, wave, wrap } from '../utils.js';

// Logo holográfico
export function createLogo({ ctx }: Scene) {
  const image = new Image();
  const logoCanvas = createCanvas(LOGO_PX.width, LOGO_PX.height);
  const logoCtx = get2d(logoCanvas);
  const haloCanvas = createCanvas(LOGO_PX.width + HALO_MARGIN * 2, LOGO_PX.height + HALO_MARGIN * 2);

  // Centra la imagen en su hueco sin deformarla, tenga la proporción que tenga
  function drawImage(target: CanvasRenderingContext2D, x: number, y: number) {
    const { width, height } = LOGO_PX;
    const imageWidth = image.naturalWidth || width;
    const imageHeight = image.naturalHeight || height;
    const scale = Math.min(width / imageWidth, height / imageHeight);
    const w = imageWidth * scale;
    const h = imageHeight * scale;
    target.drawImage(image, x + (width - w) / 2, y + (height - h) / 2, w, h);
  }

  // Solo hace falta una vez, con la imagen ya cargada
  function prepareHalo() {
    const haloCtx = get2d(haloCanvas);
    haloCtx.filter = 'blur(28px)';
    drawImage(haloCtx, HALO_MARGIN, HALO_MARGIN);
    haloCtx.filter = 'none';
    haloCtx.globalCompositeOperation = 'source-in';
    haloCtx.fillStyle = 'rgb(40,245,215)';
    haloCtx.fillRect(0, 0, haloCanvas.width, haloCanvas.height);
  }

  // Logo + líneas de barrido + banda de luz que lo recorre de arriba abajo
  function compose(progress: number) {
    const { width, height } = LOGO_PX;
    const lineGap = 14;

    logoCtx.globalCompositeOperation = 'source-over';
    logoCtx.clearRect(0, 0, width, height);
    drawImage(logoCtx, 0, 0);
    logoCtx.globalCompositeOperation = 'source-atop';

    const offset = wrap(progress * 24) * lineGap;
    logoCtx.fillStyle = 'rgba(0,30,40,.2)';
    for (let y = offset - lineGap; y < height; y += lineGap) {
      logoCtx.fillRect(0, y, width, 5);
    }

    const scanY = -150 + (height + 300) * wrap(progress * 2);
    const gradient = logoCtx.createLinearGradient(0, scanY - 120, 0, scanY + 12);
    gradient.addColorStop(0, 'rgba(255,255,255,0)');
    gradient.addColorStop(0.9, 'rgba(255,255,255,.5)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    logoCtx.fillStyle = gradient;
    logoCtx.fillRect(0, scanY - 120, width, 132);
  }

  function draw(progress: number) {
    const width = LOGO_WIDTH;
    const height = (width * LOGO_PX.height) / LOGO_PX.width;
    const swing = Math.cos(0.4 * wave(progress, 1));
    const pulse = 1 + 0.015 * wave(progress, 4);
    const alpha = ctx.globalAlpha;

    compose(progress);

    ctx.save();
    ctx.transform(swing * pulse, 0.05 * wave(progress, 1), 0, pulse, 0, 4 * wave(progress, 1, 0.25));
    ctx.globalAlpha = alpha * (0.7 + 0.2 * wave(progress, 4));
    ctx.drawImage(haloCanvas, -width * 0.625, -height * 0.63, width * 1.25, height * 1.26);
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logoCanvas, -width / 2, -height / 2, width, height);
    ctx.restore();
  }

  function load(url: string, onLoad: () => void) {
    image.onload = onLoad;
    image.src = url;
  }

  return { load, prepareHalo, draw };
}
