import React, { useState, useRef, useEffect } from 'react';
import type { EditHistoryEntry } from '../types';

interface Props {
  onSendPrompt: (prompt: string) => void;
  onRender: () => void;
  history: EditHistoryEntry[];
  isEditing: boolean;
  isRendering: boolean;
  hasTimeline: boolean;
}

const EXAMPLE_PROMPTS = [
  'Trim to the first 30 seconds',
  'Add a title card saying "My Video" at the start',
  'Speed up 2x',
  'Cut out the section from 10s to 20s',
];

export function PromptChat({
  onSendPrompt,
  onRender,
  history,
  isEditing,
  isRendering,
  hasTimeline,
}: Props) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, isEditing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isEditing) return;
    onSendPrompt(input.trim());
    setInput('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px' }}>
      {/* Chat history */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          minHeight: '120px',
          maxHeight: '340px',
        }}
      >
        {history.length === 0 && !isEditing && (
          <div>
            <p style={{ color: '#4b5563', fontSize: '13px', marginBottom: '12px' }}>
              Try one of these:
            </p>
            {EXAMPLE_PROMPTS.map(p => (
              <button
                key={p}
                onClick={() => setInput(p)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  background: '#1f2937',
                  border: '1px solid #374151',
                  borderRadius: '6px',
                  padding: '8px 12px',
                  color: '#9ca3af',
                  fontSize: '13px',
                  cursor: 'pointer',
                  marginBottom: '6px',
                }}
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {history.map((entry, i) => (
          <div
            key={i}
            style={{
              background: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '8px',
              padding: '10px 14px',
            }}
          >
            <p style={{ color: '#818cf8', fontSize: '11px', marginBottom: '4px', fontWeight: 600 }}>
              Edit {i + 1}
            </p>
            <p style={{ color: '#e5e7eb', fontSize: '14px' }}>{entry.prompt}</p>
          </div>
        ))}

        {isEditing && (
          <div
            style={{
              background: '#1f2937',
              border: '1px solid #374151',
              borderRadius: '8px',
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <span style={{ color: '#818cf8', fontSize: '14px' }}>✦</span>
            <p style={{ color: '#6b7280', fontSize: '14px' }}>Claude is generating timeline...</p>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px' }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Describe your edit..."
          disabled={isEditing}
          style={{
            flex: 1,
            background: '#1f2937',
            border: '1px solid #374151',
            borderRadius: '8px',
            padding: '10px 14px',
            color: '#f9fafb',
            fontSize: '14px',
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={isEditing || !input.trim()}
          style={{
            background: '#6366f1',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 18px',
            cursor: isEditing || !input.trim() ? 'not-allowed' : 'pointer',
            opacity: isEditing || !input.trim() ? 0.5 : 1,
            fontWeight: 600,
            fontSize: '14px',
            whiteSpace: 'nowrap',
          }}
        >
          Apply
        </button>
      </form>

      {/* Render button */}
      {hasTimeline && (
        <button
          onClick={onRender}
          disabled={isRendering || isEditing}
          style={{
            background: isRendering ? '#374151' : '#059669',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            padding: '13px',
            cursor: isRendering || isEditing ? 'wait' : 'pointer',
            fontSize: '15px',
            fontWeight: 600,
            opacity: isEditing ? 0.5 : 1,
          }}
        >
          {isRendering ? '⏳ Rendering… (may take a minute)' : '🎬 Render Video'}
        </button>
      )}
    </div>
  );
}
