import React from 'react';

interface Props {
  downloadUrl: string;
}

export function DownloadButton({ downloadUrl }: Props) {
  return (
    <a
      href={downloadUrl}
      download
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        background: '#0ea5e9',
        color: 'white',
        textAlign: 'center',
        textDecoration: 'none',
        borderRadius: '8px',
        padding: '13px',
        fontWeight: 600,
        fontSize: '15px',
      }}
    >
      ⬇️ Download Rendered Video
    </a>
  );
}
