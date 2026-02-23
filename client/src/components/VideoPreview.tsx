import React from 'react';
import type { VideoMetadata } from '../types';

interface Props {
  src: string | null;
  metadata: VideoMetadata | null;
  label?: string;
}

export function VideoPreview({ src, metadata, label }: Props) {
  if (!src) {
    return (
      <div
        style={{
          background: '#0f172a',
          borderRadius: '12px',
          height: '400px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: '1px solid #1e293b',
        }}
      >
        <p style={{ color: '#1e293b', fontSize: '14px' }}>Video preview</p>
      </div>
    );
  }

  return (
    <div style={{ borderRadius: '12px', overflow: 'hidden', background: '#000', border: '1px solid #1e293b' }}>
      {label && (
        <div style={{
          background: '#1f2937',
          padding: '6px 14px',
          fontSize: '12px',
          color: '#6b7280',
          borderBottom: '1px solid #374151',
        }}>
          {label}
        </div>
      )}
      <video
        key={src}
        src={src}
        controls
        style={{ width: '100%', display: 'block', maxHeight: '65vh' }}
      />
      {metadata && (
        <div
          style={{
            background: '#0f172a',
            padding: '8px 16px',
            display: 'flex',
            gap: '16px',
            fontSize: '12px',
            color: '#475569',
          }}
        >
          <span>⏱ {metadata.duration.toFixed(1)}s</span>
          <span>📐 {metadata.width}×{metadata.height}</span>
          <span>🎞 {metadata.fps}fps</span>
        </div>
      )}
    </div>
  );
}
