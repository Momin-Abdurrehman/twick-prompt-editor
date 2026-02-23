import { Router } from 'express';
import { promptToTimeline } from '../services/claude';
import type { EditHistoryEntry } from '../services/claude';
import { videoStore } from './upload';

const router = Router();

router.post('/', async (req, res) => {
  const { videoId, prompt, history = [] } = req.body as {
    videoId: string;
    prompt: string;
    history?: EditHistoryEntry[];
  };

  if (!videoId || !prompt) {
    return res.status(400).json({ error: 'videoId and prompt are required' });
  }

  const video = videoStore.get(videoId);
  if (!video) {
    return res.status(404).json({ error: 'Video not found. Please re-upload.' });
  }

  try {
    // Render-server launches its own internal Vite server, so the video src
    // must be an absolute URL pointing back to our Express server.
    const serverBase = `http://localhost:${process.env.PORT ?? 3001}`;
    const result = await promptToTimeline(
      prompt,
      { ...video.metadata, src: `${serverBase}${video.src}` },
      history
    );
    res.json(result);
  } catch (err) {
    console.error('Edit error:', err);
    res.status(500).json({ error: String(err) });
  }
});

export default router;
