import { BaseProvider } from './base';
import type { AIConfig, Message } from '../types';

const DEFAULT_MODEL = 'claude-sonnet-4-20250514';
const DEFAULT_BASE_URL = 'https://api.anthropic.com';
const API_VERSION = '2023-06-01';

interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AnthropicResponse {
  content: Array<{
    type: 'text';
    text: string;
  }>;
}

interface AnthropicStreamEvent {
  type: string;
  delta?: {
    type?: string;
    text?: string;
  };
}

export class AnthropicProvider extends BaseProvider {
  async chat(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): Promise<string> {
    const baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    const model = config.model || DEFAULT_MODEL;

    const systemMessage = messages.find((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    const anthropicMessages: AnthropicMessage[] = nonSystemMessages.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    }));

    const body: Record<string, unknown> = {
      model,
      messages: anthropicMessages,
      max_tokens: config.maxTokens || 4096,
    };

    if (systemMessage) {
      body.system = systemMessage.content;
    }

    if (config.temperature !== undefined) {
      body.temperature = config.temperature;
    }

    const response = await this.fetchWithError(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': API_VERSION,
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
      signal,
    });

    const data: AnthropicResponse = await response.json();
    const textContent = data.content.find((c) => c.type === 'text');
    return textContent?.text || '';
  }

  async *chatStream(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): AsyncIterable<string> {
    const baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    const model = config.model || DEFAULT_MODEL;

    const systemMessage = messages.find((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    const anthropicMessages: AnthropicMessage[] = nonSystemMessages.map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    }));

    const body: Record<string, unknown> = {
      model,
      messages: anthropicMessages,
      max_tokens: config.maxTokens || 4096,
      stream: true,
    };

    if (systemMessage) {
      body.system = systemMessage.content;
    }

    if (config.temperature !== undefined) {
      body.temperature = config.temperature;
    }

    const response = await this.fetchWithError(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': API_VERSION,
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
      signal,
    });

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('Response body is not readable');
    }

    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data: ')) continue;

          const data = trimmed.slice(6);

          try {
            const event: AnthropicStreamEvent = JSON.parse(data);

            if (event.type === 'content_block_delta' && event.delta?.text) {
              yield event.delta.text;
            }

            if (event.type === 'message_stop') {
              return;
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}
