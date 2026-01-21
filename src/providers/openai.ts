import { BaseProvider } from './base';
import type { AIConfig, Message } from '../types';

const DEFAULT_MODEL = 'gpt-4o';
const DEFAULT_BASE_URL = 'https://api.openai.com/v1';

interface OpenAIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
    delta?: {
      content?: string;
    };
    finish_reason: string | null;
  }>;
}

export class OpenAIProvider extends BaseProvider {
  async chat(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): Promise<string> {
    const baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    const model = config.model || DEFAULT_MODEL;

    const openaiMessages: OpenAIMessage[] = messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const response = await this.fetchWithError(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: openaiMessages,
        max_tokens: config.maxTokens,
        temperature: config.temperature,
      }),
      signal,
    });

    const data: OpenAIResponse = await response.json();
    return data.choices[0]?.message?.content || '';
  }

  async *chatStream(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): AsyncIterable<string> {
    const baseUrl = config.baseUrl || DEFAULT_BASE_URL;
    const model = config.model || DEFAULT_MODEL;

    const openaiMessages: OpenAIMessage[] = messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const response = await this.fetchWithError(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: openaiMessages,
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        stream: true,
      }),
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
          if (data === '[DONE]') return;

          try {
            const parsed: OpenAIResponse = JSON.parse(data);
            const content = parsed.choices[0]?.delta?.content;
            if (content) {
              yield content;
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
