import React from 'react';
import { useVideoEditor } from './hooks/useVideoEditor';
import { VideoUpload } from './components/VideoUpload';
import { PromptChat } from './components/PromptChat';
import { VideoPreview } from './components/VideoPreview';
import { DownloadButton } from './components/DownloadButton';

export default function App() {
  const {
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
  } = useVideoEditor();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header
        style={{
          borderBottom: '1px solid #1f2937',
          padding: '14px 24px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: '#0a0a0f',
        }}
      >
        <span style={{ fontSize: '22px' }}>🎬</span>
        <h1 style={{ fontSize: '18px', fontWeight: 700, color: '#f9fafb' }}>
          Twick Prompt Editor
        </h1>
        <span style={{ color: '#374151', fontSize: '14px', marginLeft: 'auto' }}>
          AI-powered video editing
        </span>
      </header>

      {/* Main */}
      <main
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: videoId ? '360px 1fr' : '1fr',
          maxWidth: videoId ? 'none' : '560px',
          margin: '0 auto',
          width: '100%',
          gap: '0',
        }}
      >
        {/* Left panel */}
        <div
          style={{
            borderRight: videoId ? '1px solid #1f2937' : 'none',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            background: '#0a0a0f',
          }}
        >
          {!videoId ? (
            <>
              <h2 style={{ fontSize: '15px', color: '#6b7280', fontWeight: 500 }}>
                Upload a video to get started
              </h2>
              <VideoUpload onUpload={uploadVideo} isUploading={isUploading} />
            </>
          ) : (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ fontSize: '14px', color: '#6b7280', fontWeight: 500 }}>
                  {editHistory.length === 0 ? 'Describe your edit' : `${editHistory.length} edit${editHistory.length > 1 ? 's' : ''} applied`}
                </h2>
                <button
                  onClick={reset}
                  style={{
                    background: 'none',
                    border: '1px solid #374151',
                    color: '#6b7280',
                    borderRadius: '6px',
                    padding: '4px 10px',
                    cursor: 'pointer',
                    fontSize: '12px',
                  }}
                >
                  New Video
                </button>
              </div>

              <div style={{ flex: 1 }}>
                <PromptChat
                  onSendPrompt={sendPrompt}
                  onRender={renderVideo}
                  history={editHistory}
                  isEditing={isEditing}
                  isRendering={isRendering}
                  hasTimeline={!!timeline}
                />
              </div>

              {downloadUrl && <DownloadButton downloadUrl={downloadUrl} />}
            </>
          )}

          {error && (
            <div
              style={{
                background: '#450a0a',
                border: '1px solid #7f1d1d',
                borderRadius: '8px',
                padding: '12px',
                color: '#fca5a5',
                fontSize: '13px',
              }}
            >
              <strong>Error:</strong> {error}
            </div>
          )}
        </div>

        {/* Right panel — video preview */}
        {videoId && (
          <div
            style={{
              padding: '24px',
              background: '#060609',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <VideoPreview
              src={downloadUrl ?? originalSrc}
              metadata={metadata}
              label={downloadUrl ? 'Rendered output' : 'Original video'}
            />

            {timeline && !downloadUrl && (
              <p style={{ color: '#374151', fontSize: '12px', textAlign: 'center' }}>
                Timeline ready — click "Render Video" to export your edited video
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
