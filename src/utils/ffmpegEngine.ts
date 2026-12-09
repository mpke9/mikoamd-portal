import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;

export async function getFFmpegInstance(
  onProgress?: (ratio: number) => void
): Promise<FFmpeg> {
  if (typeof window !== 'undefined' && !window.crossOriginIsolated) {
    throw new Error(
      'Browser belum dalam mode Cross-Origin Isolated. Pastikan header COOP/COEP aktif di next.config.ts.'
    );
  }

  if (!ffmpegInstance) {
    const ffmpeg = new FFmpeg();
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';

    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });

    ffmpegInstance = ffmpeg;
  }

  if (onProgress) {
    ffmpegInstance.on('progress', ({ progress }) => {
      onProgress(Math.min(1, Math.max(0, progress)));
    });
  }

  return ffmpegInstance;
}

export async function convertMp4ToMp3(
  videoFile: File,
  onProgress?: (ratio: number) => void
): Promise<{ blob: Blob; url: string }> {
  const ffmpeg = await getFFmpegInstance(onProgress);
  const inputName = `input_${Date.now()}.mp4`;
  const outputName = `output_${Date.now()}.mp3`;

  try {
    await ffmpeg.writeFile(inputName, await fetchFile(videoFile));
    await ffmpeg.exec(['-i', inputName, '-vn', '-ab', '192k', '-ar', '44100', '-y', outputName]);

    const data = await ffmpeg.readFile(outputName);
    const payload = typeof data === 'string' ? data : new Uint8Array(data);
    const blob = new Blob([payload], { type: 'audio/mpeg' });
    return { blob, url: URL.createObjectURL(blob) };
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(outputName).catch(() => {});
  }
}

export async function convertVideoToGif(
  videoFile: File,
  fps = 12,
  width = 480,
  onProgress?: (ratio: number) => void
): Promise<{ blob: Blob; url: string }> {
  const ffmpeg = await getFFmpegInstance(onProgress);
  const inputName = `vid_${Date.now()}.mp4`;
  const outputName = `out_${Date.now()}.gif`;

  try {
    await ffmpeg.writeFile(inputName, await fetchFile(videoFile));
    await ffmpeg.exec([
      '-i',
      inputName,
      '-vf',
      `fps=${fps},scale=${width}:-1:flags=lanczos`,
      '-y',
      outputName,
    ]);

    const data = await ffmpeg.readFile(outputName);
    const payload = typeof data === 'string' ? data : new Uint8Array(data);
    const blob = new Blob([payload], { type: 'image/gif' });
    return { blob, url: URL.createObjectURL(blob) };
  } finally {
    await ffmpeg.deleteFile(inputName).catch(() => {});
    await ffmpeg.deleteFile(outputName).catch(() => {});
  }
}
