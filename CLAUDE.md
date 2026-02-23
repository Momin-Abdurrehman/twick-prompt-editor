# Twick Prompt Editor

AI-powered video editor where non-technical users type natural language prompts to edit videos.

## Architecture

User uploads video → types prompt → Claude API translates to Twick JSON timeline → Twick renders MP4.

## Tech Stack

- **Backend:** Node.js + Express + TypeScript
- **Frontend:** React + Vite
- **Video Engine:** Twick SDK (@twick/render-server, @twick/timeline, @twick/media-utils)
- **AI:** Anthropic Claude API (claude-sonnet-4-5-20250929)
- **Transcription:** OpenAI Whisper API (optional, for caption features)

## Key Files

- `server/prompts/system-prompt.txt` — Claude system prompt that maps natural language to Twick JSON
- `server/services/claude.ts` — Claude API integration
- `server/services/twickRenderer.ts` — Twick render-server wrapper
- `server/services/mediaAnalysis.ts` — Video metadata extraction
- `server/routes/upload.ts` — Video upload endpoint
- `server/routes/edit.ts` — Prompt → timeline endpoint
- `server/routes/render.ts` — Timeline → MP4 endpoint

## Core Flow

1. POST /api/upload — multer handles file, extract metadata with @twick/media-utils
2. POST /api/edit — takes {videoId, prompt}, calls Claude API with system prompt + metadata, returns Twick JSON
3. POST /api/render — takes Twick JSON, calls @twick/render-server, returns MP4 path

## Twick JSON Structure

The system prompt teaches Claude to output timeline JSON like:
```json
{
  "properties": { "width": 1920, "height": 1080, "fps": 30 },
  "tracks": [
    {
      "id": "track-1",
      "type": "element",
      "elements": [
        { "id": "video-1", "type": "video", "s": 0, "e": 20,
          "props": { "src": "/uploads/video.mp4", "trim": { "from": 0, "to": 20 } } }
      ]
    }
  ]
}
```

Element types: video, text, image, audio, caption, rect, circle.

## Important Notes

- Always validate Claude's JSON output before passing to Twick renderer
- Uploaded videos go to ./uploads/
- Rendered outputs go to ./outputs/
- The system prompt in server/prompts/system-prompt.txt uses {{template}} vars that get replaced with actual video metadata
- Multi-turn editing: pass previous prompt+timeline pairs as conversation history to Claude
