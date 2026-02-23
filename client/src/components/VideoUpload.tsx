import React, { useRef, useState } from 'react';

interface Props {
  onUpload: (file: File) => void;
  isUploading: boolean;
}

export function VideoUpload({ onUpload, isUploading }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file: File) => {
    if (file.type.startsWith('video/')) {
      onUpload(file);
    }
  };

  return (
    <div
      onClick={() => !isUploading && inputRef.current?.click()}
      onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={e => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
      }}
      style={{
        border: `2px dashed ${isDragging ? '#6366f1' : '#374151'}`,
        borderRadius: '12px',
        padding: '64px 24px',
        textAlign: 'center',
        cursor: isUploading ? 'wait' : 'pointer',
        background: isDragging ? '#1e1b4b' : '#111827',
        transition: 'all 0.2s',
        userSelect: 'none',
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
      <div style={{ fontSize: '56px', marginBottom: '16px' }}>🎬</div>
      {isUploading ? (
        <p style={{ color: '#9ca3af', fontSize: '16px' }}>Uploading & analyzing...</p>
      ) : (
        <>
          <p style={{ color: '#f9fafb', fontWeight: 600, fontSize: '18px' }}>
            Drop your video here
          </p>
          <p style={{ color: '#6b7280', marginTop: '8px', fontSize: '14px' }}>
            or click to browse · MP4, MOV, AVI, MKV
          </p>
        </>
      )}
    </div>
  );
}
