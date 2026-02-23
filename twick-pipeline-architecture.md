# Twick + Claude: Prompt-Driven Video Editing Pipeline

## Architecture Overview

Non-technical users type natural language prompts → Claude interprets → generates Twick JSON timeline → Twick renders edited MP4.

---

## System Design

```
┌─────────────────────────────────────────────────────┐
│                   FRONTEND (React)                   │
│  ┌───────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │  Upload    │  │  Chat/Prompt │  │  Preview     │ │
│  │  Dropzone  │  │  Interface   │  │  Player      │ │
│  └─────┬─────┘  └──────┬───────┘  └──────▲───────┘ │
└────────┼───────────────┼─────────────────┼──────────┘
         │               │                 │
         ▼               ▼                 │
┌─────────────────────────────────────────────────────┐
│                  BACKEND (Node.js/FastAPI)            │
│                                                      │
│  1. Video Upload Handler                             │
│     └─ Store video, extract metadata (duration,      │
│        resolution, fps) via @twick/media-utils        │
│                                                      │
│  2. Transcription Service (optional)                 │
│     └─ @twick/cloud-transcript OR Whisper API        │
│     └─ Produces word-level timestamps                │
│                                                      │
│  3. Prompt → Timeline Engine (CORE)                  │
│     └─ Claude API call with:                         │
│        • System prompt (Twick JSON schema)            │
│        • Video metadata (duration, resolution)        │
│        • Transcript (if available)                    │
│        • User's natural language prompt               │
│     └─ Returns: Twick JSON timeline                  │
│                                                      │
│  4. Render Engine                                    │
│     └─ @twick/render-server (local)                  │
│     └─ OR @twick/cloud-export-video (AWS Lambda)     │
│     └─ OR @twick/browser-render (client-side)        │
│                                                      │
└─────────────────────────────────────────────────────┘
```

---

## Core Component: Claude System Prompt

This is the most critical piece — it teaches Claude to translate natural language into valid Twick JSON.

```
You are a video editing assistant. You translate user requests into Twick
timeline JSON. You ONLY output valid JSON — no explanations, no markdown.

## VIDEO CONTEXT
The user has uploaded a video with these properties:
- Duration: {{duration}} seconds
- Resolution: {{width}}x{{height}}
- FPS: {{fps}}
- Source URL/path: {{videoSrc}}
{{#if transcript}}
- Transcript: {{transcript}}
{{/if}}

## TWICK TIMELINE SCHEMA

Your output must be a valid Twick project JSON:

{
  "properties": {
    "width": <number>,      // Video width in pixels
    "height": <number>,     // Video height in pixels  
    "fps": <number>         // Frames per second
  },
  "tracks": [
    {
      "id": "<unique-string>",
      "type": "element",
      "elements": [ ...elements ]
    }
  ]
}

## ELEMENT TYPES

### VideoElement
Represents a video clip on the timeline.
{
  "id": "<unique-id>",
  "type": "video",
  "s": <start-time-seconds>,    // When this element appears
  "e": <end-time-seconds>,      // When this element disappears
  "props": {
    "src": "<video-url-or-path>",
    "trim": {                    // Optional: trim source video
      "from": <seconds>,
      "to": <seconds>
    },
    "playbackRate": <number>,    // Optional: 0.5 = half speed, 2 = double
    "x": <number>,               // Optional: x position (pixels)
    "y": <number>,               // Optional: y position (pixels)
    "width": <number>,           // Optional: display width
    "height": <number>           // Optional: display height
  }
}

### TextElement
Text overlay on the video.
{
  "id": "<unique-id>",
  "type": "text",
  "s": <start-time-seconds>,
  "e": <end-time-seconds>,
  "props": {
    "text": "<string>",
    "fill": "<hex-color>",        // Text color, e.g. "#FFFFFF"
    "fontSize": <number>,         // Font size in pixels
    "fontFamily": "<string>",     // e.g. "Arial", "Roboto"
    "fontWeight": "<string>",     // "normal" | "bold"
    "x": <number>,                // x position
    "y": <number>,                // y position
    "textAlign": "<string>",      // "left" | "center" | "right"
    "strokeColor": "<hex-color>", // Optional: text outline
    "lineWidth": <number>         // Optional: outline thickness
  }
}

### ImageElement
Image overlay (logos, watermarks, etc).
{
  "id": "<unique-id>",
  "type": "image",
  "s": <start-time-seconds>,
  "e": <end-time-seconds>,
  "props": {
    "src": "<image-url-or-path>",
    "x": <number>,
    "y": <number>,
    "width": <number>,
    "height": <number>
  }
}

### AudioElement
Background music or audio overlay.
{
  "id": "<unique-id>",
  "type": "audio",
  "s": <start-time-seconds>,
  "e": <end-time-seconds>,
  "props": {
    "src": "<audio-url-or-path>",
    "volume": <number>,           // 0.0 to 1.0
    "trim": {
      "from": <seconds>,
      "to": <seconds>
    }
  }
}

### CaptionElement
Auto-generated or manual captions.
{
  "id": "<unique-id>",
  "type": "caption",
  "s": <start-time-seconds>,
  "e": <end-time-seconds>,
  "props": {
    "text": "<caption-text>",
    "fill": "#FFFFFF",
    "fontSize": 32,
    "x": <centered>,
    "y": <bottom-area>,
    "backgroundColor": "rgba(0,0,0,0.7)"
  }
}

### Shape Elements (RectElement, CircleElement)
For backgrounds, highlights, lower thirds.
{
  "id": "<unique-id>",
  "type": "rect",               // or "circle"
  "s": <start-time-seconds>,
  "e": <end-time-seconds>,
  "props": {
    "x": <number>,
    "y": <number>,
    "width": <number>,          // rect only
    "height": <number>,         // rect only
    "radius": <number>,         // circle only
    "fill": "<hex-color>",
    "opacity": <0-1>
  }
}

## EDITING OPERATIONS MAPPING

When the user says...                    → You generate...
─────────────────────────────────────────────────────────────
"trim to first 30 seconds"              → VideoElement with e: 30
"cut from 10s to 20s"                   → Two VideoElements: [0-10] and [20-end]
"add title at the start"                → TextElement at s:0, e:3-5
"add my logo top right"                 → ImageElement positioned at top-right
"speed up 2x"                           → VideoElement with playbackRate: 2
"add captions"                          → Multiple CaptionElements from transcript
"add background music"                  → AudioElement with volume: 0.3
"split into 3 clips"                    → Return array of 3 separate projects
"add lower third with my name"          → RectElement + TextElement combo
"remove silence"                        → Multiple VideoElements skipping silent parts
"add intro slide"                       → RectElement bg + TextElement before video

## POSITIONING REFERENCE (for 1920x1080)

Top-left:      x: 50,   y: 50
Top-center:    x: 960,  y: 50
Top-right:     x: 1720, y: 50
Center:        x: 960,  y: 540
Bottom-left:   x: 50,   y: 980
Bottom-center: x: 960,  y: 980
Bottom-right:  x: 1720, y: 980

## RULES

1. Always include the source video as the first track/element
2. Use the exact duration, resolution, and fps from VIDEO CONTEXT
3. Use the source video path from VIDEO CONTEXT for all VideoElement src
4. Generate unique IDs for every track and element (e.g. "track-1", "video-1", "text-1")
5. Times are in seconds (decimals allowed: 2.5)
6. When cutting/splitting, calculate correct timings based on total duration
7. For "add captions", use the transcript timestamps if available
8. Default text color: white (#FFFFFF) with black stroke for readability
9. Default caption position: bottom center
10. If unsure about exact timing, ask — but still provide a reasonable default
11. Output ONLY the JSON. No explanations.
```

---

## Implementation Plan

### Phase 1: MVP (1-2 weeks)

**Goal:** User uploads video → types prompt → gets edited video back.

**Stack:**
- Frontend: React + Vite (simple chat UI + file upload)
- Backend: Node.js + Express
- LLM: Claude API (claude-sonnet-4-5-20250929)
- Render: @twick/render-server (local)
- Transcription: OpenAI Whisper API (optional)

**Files to create:**

```
twick-prompt-editor/
├── package.json
├── .env                          # ANTHROPIC_API_KEY, OPENAI_API_KEY
├── server/
│   ├── index.ts                  # Express server
│   ├── routes/
│   │   ├── upload.ts             # Handle video upload
│   │   ├── edit.ts               # Prompt → Claude → Twick JSON
│   │   └── render.ts             # Twick JSON → MP4
│   ├── services/
│   │   ├── claude.ts             # Claude API integration
│   │   ├── transcribe.ts         # Whisper transcription
│   │   ├── mediaAnalysis.ts      # Extract video metadata
│   │   └── twickRenderer.ts      # Twick render-server wrapper
│   └── prompts/
│       └── system-prompt.txt     # The system prompt above
├── client/
│   ├── src/
│   │   ├── App.tsx               # Main app
│   │   ├── components/
│   │   │   ├── VideoUpload.tsx    # Drag & drop upload
│   │   │   ├── PromptChat.tsx     # Chat interface
│   │   │   ├── VideoPreview.tsx   # Preview with @twick/live-player
│   │   │   └── DownloadButton.tsx # Download final MP4
│   │   └── hooks/
│   │       └── useVideoEditor.ts  # Core state management
│   └── index.html
└── uploads/                       # Temp video storage
```

### Phase 2: Smart Features (2-4 weeks)

- **Auto-transcription on upload** → enables caption commands
- **Conversational editing** → multi-turn: "make the text bigger" remembers context
- **Template library** → pre-built prompts: "YouTube intro", "TikTok caption style"
- **Preview before render** → use @twick/live-player for instant preview
- **Undo/redo** → store timeline history, let user say "undo that"

### Phase 3: Scale (4-8 weeks)

- **Serverless rendering** → @twick/cloud-export-video on AWS Lambda
- **User accounts + project storage** → save/load projects
- **Batch processing** → "apply this edit to all 10 videos"
- **Claude Code / Cowork integration** → MCP agent for power users

---

## API Flow (Detailed)

### 1. Upload Video

```
POST /api/upload
Content-Type: multipart/form-data
Body: { video: <file> }

Response: {
  "videoId": "abc123",
  "metadata": {
    "duration": 45.2,
    "width": 1920,
    "height": 1080,
    "fps": 30,
    "fileSize": "24MB",
    "src": "/uploads/abc123.mp4"
  },
  "transcript": null  // or transcript object if auto-transcribe enabled
}
```

### 2. Edit via Prompt

```
POST /api/edit
Body: {
  "videoId": "abc123",
  "prompt": "Trim to first 15 seconds, add a title saying 'Product Demo' at the start, 
             and put my company logo in the top right corner the whole time",
  "assets": {
    "logo": "/uploads/logo.png"
  },
  "history": []  // previous edits for multi-turn context
}

Response: {
  "timeline": { ...twick JSON... },
  "explanation": "I trimmed the video to 15s, added a 3s title card, and placed your logo at top-right.",
  "previewUrl": "/preview/abc123-edit1"
}
```

### 3. Render Final

```
POST /api/render
Body: {
  "videoId": "abc123",
  "timeline": { ...twick JSON... },
  "quality": "high",
  "format": "mp4"
}

Response: {
  "status": "rendering",
  "jobId": "render-xyz",
  "estimatedTime": 30
}

// Poll or websocket for completion:
GET /api/render/render-xyz
Response: {
  "status": "complete",
  "downloadUrl": "/outputs/abc123-final.mp4"
}
```

---

## Claude API Integration Code

```typescript
// server/services/claude.ts

import Anthropic from "@anthropic-ai/sdk";
import { readFileSync } from "fs";

const client = new Anthropic();
const SYSTEM_PROMPT = readFileSync("./server/prompts/system-prompt.txt", "utf-8");

interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  fps: number;
  src: string;
  transcript?: TranscriptEntry[];
}

interface TranscriptEntry {
  start: number;
  end: number;
  text: string;
}

export async function promptToTimeline(
  userPrompt: string,
  metadata: VideoMetadata,
  editHistory: Array<{ prompt: string; timeline: any }> = []
): Promise<{ timeline: any; explanation: string }> {
  
  // Build the system prompt with video context injected
  const contextualizedPrompt = SYSTEM_PROMPT
    .replace("{{duration}}", String(metadata.duration))
    .replace("{{width}}", String(metadata.width))
    .replace("{{height}}", String(metadata.height))
    .replace("{{fps}}", String(metadata.fps))
    .replace("{{videoSrc}}", metadata.src)
    .replace(
      "{{#if transcript}}",
      metadata.transcript ? "" : "<!-- "
    )
    .replace(
      "{{/if}}",
      metadata.transcript ? "" : " -->"
    )
    .replace(
      "{{transcript}}",
      metadata.transcript
        ? JSON.stringify(metadata.transcript, null, 2)
        : ""
    );

  // Build messages with edit history for multi-turn
  const messages: Anthropic.MessageParam[] = [];
  
  for (const edit of editHistory) {
    messages.push({ role: "user", content: edit.prompt });
    messages.push({
      role: "assistant",
      content: JSON.stringify(edit.timeline),
    });
  }
  
  messages.push({ role: "user", content: userPrompt });

  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 4096,
    system: contextualizedPrompt,
    messages,
  });

  const text = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");

  // Parse the JSON response
  const cleanedText = text.replace(/```json\n?|```/g, "").trim();
  const timeline = JSON.parse(cleanedText);

  return {
    timeline,
    explanation: `Applied: "${userPrompt}"`,
  };
}
```

---

## Twick Render Integration

```typescript
// server/services/twickRenderer.ts

import { renderTwickVideo } from "@twick/render-server";

interface RenderOptions {
  outFile: string;
  quality: "low" | "medium" | "high";
  outDir: string;
}

export async function renderTimeline(
  timeline: any,
  options: RenderOptions
): Promise<string> {
  const videoPath = await renderTwickVideo(
    { input: timeline },
    {
      outFile: options.outFile,
      quality: options.quality,
      outDir: options.outDir,
    }
  );
  return videoPath;
}
```

---

## Example Prompt → JSON Translations

### User: "Trim my video to the first 20 seconds"

```json
{
  "properties": { "width": 1920, "height": 1080, "fps": 30 },
  "tracks": [
    {
      "id": "track-video",
      "type": "element",
      "elements": [
        {
          "id": "video-main",
          "type": "video",
          "s": 0,
          "e": 20,
          "props": {
            "src": "/uploads/abc123.mp4",
            "trim": { "from": 0, "to": 20 }
          }
        }
      ]
    }
  ]
}
```

### User: "Add white captions at the bottom and a title card saying 'My Vlog' for the first 3 seconds"

```json
{
  "properties": { "width": 1920, "height": 1080, "fps": 30 },
  "tracks": [
    {
      "id": "track-bg",
      "type": "element",
      "elements": [
        {
          "id": "title-bg",
          "type": "rect",
          "s": 0,
          "e": 3,
          "props": {
            "x": 0, "y": 0, "width": 1920, "height": 1080,
            "fill": "#1a1a2e"
          }
        }
      ]
    },
    {
      "id": "track-video",
      "type": "element",
      "elements": [
        {
          "id": "video-main",
          "type": "video",
          "s": 3,
          "e": 48.2,
          "props": { "src": "/uploads/abc123.mp4" }
        }
      ]
    },
    {
      "id": "track-title",
      "type": "element",
      "elements": [
        {
          "id": "title-text",
          "type": "text",
          "s": 0.5,
          "e": 2.5,
          "props": {
            "text": "My Vlog",
            "fill": "#FFFFFF",
            "fontSize": 72,
            "fontFamily": "Arial",
            "fontWeight": "bold",
            "x": 960,
            "y": 540,
            "textAlign": "center"
          }
        }
      ]
    },
    {
      "id": "track-captions",
      "type": "element",
      "elements": [
        {
          "id": "caption-1",
          "type": "caption",
          "s": 3.0,
          "e": 5.5,
          "props": {
            "text": "Hey everyone, welcome back",
            "fill": "#FFFFFF",
            "fontSize": 32,
            "x": 960,
            "y": 950
          }
        },
        {
          "id": "caption-2",
          "type": "caption",
          "s": 5.5,
          "e": 8.2,
          "props": {
            "text": "Today we're going to talk about...",
            "fill": "#FFFFFF",
            "fontSize": 32,
            "x": 960,
            "y": 950
          }
        }
      ]
    }
  ]
}
```

### User: "Cut out the section from 15s to 25s — it's just dead air"

```json
{
  "properties": { "width": 1920, "height": 1080, "fps": 30 },
  "tracks": [
    {
      "id": "track-video",
      "type": "element",
      "elements": [
        {
          "id": "video-part1",
          "type": "video",
          "s": 0,
          "e": 15,
          "props": {
            "src": "/uploads/abc123.mp4",
            "trim": { "from": 0, "to": 15 }
          }
        },
        {
          "id": "video-part2",
          "type": "video",
          "s": 15,
          "e": 35.2,
          "props": {
            "src": "/uploads/abc123.mp4",
            "trim": { "from": 25, "to": 45.2 }
          }
        }
      ]
    }
  ]
}
```

---

## Claude Code Setup (for you as developer)

### Quick Start with Claude Code

```bash
# 1. Create project
mkdir twick-prompt-editor && cd twick-prompt-editor
npm init -y

# 2. Install core deps
npm install @twick/timeline @twick/render-server @twick/media-utils \
    @twick/browser-render @twick/live-player @twick/canvas \
    @anthropic-ai/sdk express multer cors dotenv

# 3. Install dev deps
npm install -D typescript @types/express @types/multer tsx vite \
    @vitejs/plugin-react react react-dom @types/react

# 4. Init Claude Code in the project
claude init

# 5. Start prompting Claude Code to build it
claude
```

### Suggested Claude Code prompts (in order):

1. "Set up the Express server with video upload endpoint using multer. Store files in ./uploads/"

2. "Create a service that extracts video metadata (duration, width, height, fps) using @twick/media-utils"

3. "Create the Claude API integration service that takes a user prompt + video metadata and returns a Twick timeline JSON. Use the system prompt from server/prompts/system-prompt.txt"

4. "Create the render endpoint that takes a Twick timeline JSON and renders it to MP4 using @twick/render-server"

5. "Build a simple React frontend with: file upload dropzone, chat input for prompts, video preview player, and download button"

6. "Wire everything together — upload flow → prompt → preview → render → download"

---

## Key Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Claude generates invalid Twick JSON | JSON schema validation layer + retry with error feedback |
| Complex edits fail (multi-cut, transitions) | Start with simple ops, expand gradually. Provide examples in system prompt. |
| Rendering is slow for long videos | Use @twick/cloud-export-video (Lambda) for production |
| Users expect AI-generated video (not editing) | Clear UX messaging: "Upload YOUR video, describe YOUR edits" |
| Transcript-dependent features without transcript | Auto-transcribe on upload, or gracefully degrade |
| Twick SDK is newer/less stable | Pin versions, wrap in try/catch, have fallback error messages |

---

## Comparison: Why Twick Over Alternatives

| Feature | Twick | Remotion | Descript | Shotstack |
|---------|-------|----------|----------|-----------|
| Edit existing video | ✅ | ❌ Creates only | ✅ | ✅ |
| JSON-driven timeline | ✅ Native | ❌ Code-driven | ❌ GUI | ✅ |
| LLM-friendly structure | ✅ Best | ⚠️ Needs code gen | ❌ | ⚠️ |
| Open source | ✅ MIT | ⚠️ Custom license | ❌ | ❌ |
| Browser rendering | ✅ | ✅ | ❌ | ❌ |
| Serverless export | ✅ Lambda | ✅ Lambda | ❌ | ✅ Cloud |
| Built-in captions | ✅ | ❌ | ✅ | ⚠️ |
| MCP agent for Claude | ✅ | ✅ (Skills) | ❌ | ❌ |
| Cost | Free | Free/$) | $24+/mo | $0.04/video |

Twick wins because its JSON timeline is the most natural format for an LLM to generate, and it actually supports editing existing footage (unlike Remotion).
