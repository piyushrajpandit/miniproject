import Tesseract from 'tesseract.js';

export interface OcrResult {
  preprocessedDataUrl: string;
  rawText: string;
  durationMs: number;
}

/**
 * Loads an image Blob/DataURL into an HTMLImageElement on-device.
 */
function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image on device'));
    img.src = src;
  });
}

/**
 * On-device preprocessing (Rule R5: never leaves browser):
 * - Scales to readable OCR resolution
 * - Converts to luminance grayscale
 * - Stretches contrast and suppresses background glare on blister packs
 */
export async function preprocessStripImage(imageSrc: string): Promise<string> {
  const img = await loadImageElement(imageSrc);
  const maxDim = 1400;
  const minWidth = 900;

  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;
  if (width < minWidth) {
    const scale = minWidth / Math.max(1, width);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }
  if (Math.max(width, height) > maxDim) {
    const scale = maxDim / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return imageSrc;
  }

  ctx.drawImage(img, 0, 0, width, height);
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;

  // Grayscale pass + min/max histogram bounds for adaptive contrast stretch
  let minLum = 255;
  let maxLum = 0;
  const lumArr = new Uint8ClampedArray(width * height);

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const lum = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    lumArr[p] = lum;
    if (lum < minLum) minLum = lum;
    if (lum > maxLum) maxLum = lum;
  }

  const range = Math.max(1, maxLum - minLum);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    let norm = ((lumArr[p] - minLum) * 255) / range;
    // Gentle S-curve boost to separate printed ink from foil/cardboard
    norm = norm < 128 ? norm * 0.85 : Math.min(255, norm * 1.12);
    const val = Math.max(0, Math.min(255, Math.round(norm)));
    data[i] = val;
    data[i + 1] = val;
    data[i + 2] = val;
    data[i + 3] = 255;
  }

  ctx.putImageData(frame, 0, 0);
  return canvas.toDataURL('image/png');
}

/**
 * Runs Tesseract.js OCR strictly on-device.
 */
export async function runOnDeviceOcr(imageSrc: string): Promise<OcrResult> {
  const start = performance.now();
  const preprocessedDataUrl = await preprocessStripImage(imageSrc);
  const result = await Tesseract.recognize(preprocessedDataUrl, 'eng');
  const durationMs = Math.round(performance.now() - start);
  return {
    preprocessedDataUrl,
    rawText: (result.data?.text || '').trim(),
    durationMs,
  };
}

/**
 * Renders a realistic synthetic blister-strip label image locally on Canvas
 * so users/evaluators can test real preprocessing + OCR without a physical strip.
 */
export function renderSampleStripDataUrl(lines: string[]): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 420;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle metallic blister strip frame
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(lines[0] || '', 64, 130);

  ctx.fillStyle = '#1e293b';
  ctx.font = '600 34px sans-serif';
  if (lines[1]) ctx.fillText(lines[1], 64, 210);

  ctx.fillStyle = '#334155';
  ctx.font = '500 28px sans-serif';
  if (lines[2]) ctx.fillText(lines[2], 64, 285);
  if (lines[3]) ctx.fillText(lines[3], 64, 340);

  return canvas.toDataURL('image/png');
}
