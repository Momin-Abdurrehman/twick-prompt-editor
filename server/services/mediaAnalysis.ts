import ffmpeg from 'fluent-ffmpeg';
import ffprobeStatic from 'ffprobe-static';

ffmpeg.setFfprobePath(ffprobeStatic.path);

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
}

export function getVideoMetadata(filePath: string): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, data) => {
      if (err) return reject(err);

      const videoStream = data.streams.find(s => s.codec_type === 'video');
      if (!videoStream) return reject(new Error('No video stream found in file'));

      const fpsStr = videoStream.r_frame_rate || '30/1';
      const [num, den] = fpsStr.split('/').map(Number);
      const fps = Math.round(num / (den || 1));

      resolve({
        duration: Number(data.format.duration) || 0,
        width: videoStream.width || 1920,
        height: videoStream.height || 1080,
        fps,
      });
    });
  });
}
