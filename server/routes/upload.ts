import { Router } from 'express';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { getVideoMetadata } from '../services/mediaAnalysis';
import type { VideoMetadata } from '../services/mediaAnalysis';

const router = Router();

const storage = multer.diskStorage({
  destination: './uploads/',
  filename: (_req, file, cb) => {
    const id = uuidv4();
    const ext = path.extname(file.originalname);
    cb(null, `${id}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB
});

export interface StoredVideo {
  metadata: VideoMetadata;
  src: string;
  filename: string;
}

export const videoStore = new Map<string, StoredVideo>();

router.post('/', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No video file provided' });
    }

    const filename = req.file.filename;
    const videoId = path.parse(filename).name; // the UUID
    const src = `/uploads/${filename}`;

    const metadata = await getVideoMetadata(req.file.path);
    videoStore.set(videoId, { metadata, src, filename });

    res.json({ videoId, metadata, src });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: String(err) });
  }
});

export default router;
