export interface ImageProcessOptions {
  width?: number;
  height?: number;
  format: 'image/png' | 'image/jpeg' | 'image/webp';
  quality: number;
  filterCss?: string;
  watermarkText?: string;
}

export async function processImageFile(
  file: File,
  options: ImageProcessOptions
): Promise<{ blob: Blob; url: string; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const targetWidth = options.width || bitmap.width;
  const targetHeight = options.height || bitmap.height;

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia di browser ini.');

  if (options.filterCss) {
    ctx.filter = options.filterCss;
  }

  ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
  ctx.filter = 'none';

  if (options.watermarkText && options.watermarkText.trim()) {
    const fontSize = Math.max(16, Math.round(targetWidth * 0.03));
    ctx.font = `600 ${fontSize}px sans-serif`;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.lineWidth = 3;
    const text = options.watermarkText.trim();
    const metrics = ctx.measureText(text);
    const x = targetWidth - metrics.width - 20;
    const y = targetHeight - 20;
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('Gagal mengonversi gambar.'));
        resolve({
          blob,
          url: URL.createObjectURL(blob),
          width: targetWidth,
          height: targetHeight,
        });
      },
      options.format,
      options.quality
    );
  });
}

export async function generatePhotoCollage(
  files: File[],
  columns: number,
  gap: number,
  bgColor: string,
  cellSize = 400
): Promise<string> {
  if (files.length === 0) throw new Error('Pilih minimal 1 gambar untuk kolase.');

  const bitmaps = await Promise.all(files.map((f) => createImageBitmap(f)));
  const rows = Math.ceil(bitmaps.length / columns);

  const canvas = document.createElement('canvas');
  canvas.width = columns * cellSize + (columns + 1) * gap;
  canvas.height = rows * cellSize + (rows + 1) * gap;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak didukung.');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  bitmaps.forEach((bmp, index) => {
    const col = index % columns;
    const row = Math.floor(index / columns);
    const x = gap + col * (cellSize + gap);
    const y = gap + row * (cellSize + gap);

    const scale = Math.max(cellSize / bmp.width, cellSize / bmp.height);
    const sw = cellSize / scale;
    const sh = cellSize / scale;
    const sx = (bmp.width - sw) / 2;
    const sy = (bmp.height - sh) / 2;

    ctx.drawImage(bmp, sx, sy, sw, sh, x, y, cellSize, cellSize);
  });

  return canvas.toDataURL('image/png');
}
