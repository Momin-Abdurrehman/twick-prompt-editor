import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { VideoMetadata } from './mediaAnalysis';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT_TEMPLATE = readFileSync(
  join(process.cwd(), 'server/prompts/system-prompt.txt'),
  'utf-8'
);

export interface TranscriptEntry {
  start: number;
  end: number;
  text: string;
}

export interface EditHistoryEntry {
  prompt: string;
  timeline: unknown;
}

interface FullMetadata extends VideoMetadata {
  src: string;
  transcript?: TranscriptEntry[];
}

function buildSystemPrompt(metadata: FullMetadata): string {
  let prompt = SYSTEM_PROMPT_TEMPLATE
    .replace('{{duration}}', String(metadata.duration))
    .replace('{{width}}', String(metadata.width))
    .replace('{{height}}', String(metadata.height))
    .replace('{{fps}}', String(metadata.fps))
    .replace('{{videoSrc}}', metadata.src);

  if (metadata.transcript) {
    prompt = prompt
      .replace('{{#if transcript}}', '')
      .replace('{{/if}}', '')
      .replace('{{transcript}}', JSON.stringify(metadata.transcript, null, 2));
  } else {
    prompt = prompt.replace(/\{\{#if transcript\}\}[\s\S]*?\{\{\/if\}\}/g, '');
  }

  // Strip assets block (not used in MVP)
  prompt = prompt.replace(/\{\{#if assets\}\}[\s\S]*?\{\{\/if\}\}/g, '');

  return prompt;
}

function parseTimelineFromText(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?\n?/m, '')
    .replace(/\n?```$/m, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function promptToTimeline(
  userPrompt: string,
  metadata: FullMetadata,
  editHistory: EditHistoryEntry[] = []
): Promise<{ timeline: unknown; explanation: string }> {
  const systemPrompt = buildSystemPrompt(metadata);

  const messages: Anthropic.MessageParam[] = [];

  for (const edit of editHistory) {
    messages.push({ role: 'user', content: edit.prompt });
    messages.push({ role: 'assistant', content: JSON.stringify(edit.timeline) });
  }
  messages.push({ role: 'user', content: userPrompt });

  const response = await client.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 4096,
    system: systemPrompt,
    messages,
  });

  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map(block => block.text)
    .join('');

  let timeline: unknown;
  try {
    timeline = parseTimelineFromText(text);
  } catch {
    // Retry once with error context
    const retryMessages: Anthropic.MessageParam[] = [
      ...messages,
      { role: 'assistant', content: text },
      {
        role: 'user',
        content: `Your response could not be parsed as JSON. Please respond with ONLY valid JSON — no markdown, no explanation.`,
      },
    ];

    const retryResponse = await client.messages.create({
      model: 'claude-sonnet-4-5-20250929',
      max_tokens: 4096,
      system: systemPrompt,
      messages: retryMessages,
    });

    const retryText = retryResponse.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map(block => block.text)
      .join('');

    timeline = parseTimelineFromText(retryText);
  }

  return { timeline, explanation: `Applied: "${userPrompt}"` };
}
