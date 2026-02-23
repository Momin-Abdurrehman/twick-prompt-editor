import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { renderTimeline } from '../services/twickRenderer';

const router = Router();

router.post('/', async (req, res) => {
  const { timeline } = req.body as { timeline: unknown; videoId?: string };

  if (!timeline) {
    return res.status(400).json({ error: 'timeline is required' });
  }

  try {
    const outFile = `output-${uuidv4()}.mp4`;
    const outDir = path.join(process.cwd(), 'outputs');

    await renderTimeline(timeline, outFile, outDir);

    res.json({
      status: 'complete',
      downloadUrl: `/outputs/${outFile}`,
    });
  } catch (err) {
    console.error('Render error:', err);
    res.status(500).json({ error: String(err) });
  }
});

export default router;
