import { useState, useCallback } from 'react';
import type {
  VideoMetadata,
  EditHistoryEntry,
  UploadResult,
  EditResult,
  RenderResult,
} from '../types';

export function useVideoEditor() {
  const [videoId, setVideoId] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [originalSrc, setOriginalSrc] = useState<string | null>(null);
  const [timeline, setTimeline] = useState<unknown>(null);
  const [editHistory, setEditHistory] = useState<EditHistoryEntry[]>([]);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const uploadVideo = useCallback(async (file: File) => {
    setIsUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('video', file);

      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(body.error || res.statusText);
      }

      const data: UploadResult = await res.json();
      setVideoId(data.videoId);
      setMetadata(data.metadata);
      setOriginalSrc(data.src);
      setTimeline(null);
      setEditHistory([]);
      setDownloadUrl(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setIsUploading(false);
    }
  }, []);

  const sendPrompt = useCallback(
    async (prompt: string) => {
      if (!videoId) return;
      setIsEditing(true);
      setError(null);
      try {
        const res = await fetch('/api/edit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ videoId, prompt, history: editHistory }),
        });
        if (!res.ok) {
          const body = await res.json().catch(() => ({ error: res.statusText }));
          throw new Error(body.error || res.statusText);
        }

        const data: EditResult = await res.json();
        setTimeline(data.timeline);
        setEditHistory(prev => [...prev, { prompt, timeline: data.timeline }]);
        setDownloadUrl(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Edit failed');
      } finally {
        setIsEditing(false);
      }
    },
    [videoId, editHistory]
  );

  const renderVideo = useCallback(async () => {
    if (!timeline || !videoId) return;
    setIsRendering(true);
    setError(null);
    try {
      const res = await fetch('/api/render', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ timeline, videoId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(body.error || res.statusText);
      }

      const data: RenderResult = await res.json();
      setDownloadUrl(data.downloadUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Render failed');
    } finally {
      setIsRendering(false);
    }
  }, [timeline, videoId]);

  const reset = useCallback(() => {
    setVideoId(null);
    setMetadata(null);
    setOriginalSrc(null);
    setTimeline(null);
    setEditHistory([]);
    setDownloadUrl(null);
    setError(null);
  }, []);

  return {
    videoId,
    metadata,
    originalSrc,
    timeline,
    editHistory,
    downloadUrl,
    isUploading,
    isEditing,
    isRendering,
    error,
    uploadVideo,
    sendPrompt,
    renderVideo,
    reset,
  };
}
