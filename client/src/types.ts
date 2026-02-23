export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
}

export interface EditHistoryEntry {
  prompt: string;
  timeline: unknown;
}

export interface UploadResult {
  videoId: string;
  metadata: VideoMetadata;
  src: string;
}

export interface EditResult {
  timeline: unknown;
  explanation: string;
}

export interface RenderResult {
  status: string;
  downloadUrl: string;
}
