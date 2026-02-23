import { renderTwickVideo } from '@twick/render-server';

export async function renderTimeline(
  timeline: unknown,
  outFile: string,
  outDir: string
): Promise<string> {
  const videoPath = await renderTwickVideo(
    { input: timeline },
    { outFile, quality: 'medium', outDir }
  );
  return videoPath as string;
}
