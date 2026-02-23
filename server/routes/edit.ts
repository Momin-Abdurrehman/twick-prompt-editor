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
    const result = await promptToTimeline(
      prompt,
      { ...video.metadata, src: video.src },
      history
    );
    res.json(result);
  } catch (err) {
    console.error('Edit error:', err);
    res.status(500).json({ error: String(err) });
  }
});

export default router;
