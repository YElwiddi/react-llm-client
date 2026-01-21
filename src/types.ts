export type Provider = 'openai' | 'anthropic';

export type MessageRole = 'user' | 'assistant' | 'system';

export interface Message {
  role: MessageRole;
  content: string;
}

export interface AIConfig {
  provider: Provider;
  apiKey: string;
  model?: string;
  baseUrl?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface AIContextValue {
  config: AIConfig;
  send: (message: string, options?: SendOptions) => Promise<string>;
  sendStream: (message: string, options?: SendOptions) => AsyncIterable<string>;
  isLoading: boolean;
  error: Error | null;
  cancel: () => void;
}

export interface SendOptions {
  systemPrompt?: string;
  messages?: Message[];
  maxTokens?: number;
  temperature?: number;
}

export interface ChatState {
  messages: Message[];
  isStreaming: boolean;
  error: Error | null;
}

export interface UseChatReturn {
  messages: Message[];
  sendMessage: (content: string) => Promise<void>;
  isStreaming: boolean;
  error: Error | null;
  clearHistory: () => void;
  setSystemPrompt: (prompt: string) => void;
}

export interface UseAIReturn {
  send: (message: string, options?: SendOptions) => Promise<string>;
  sendStream: (message: string, options?: SendOptions) => AsyncIterable<string>;
  isLoading: boolean;
  error: Error | null;
  cancel: () => void;
}

export interface ProviderAdapter {
  chat(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): Promise<string>;

  chatStream(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): AsyncIterable<string>;
}

export interface StreamChunk {
  content: string;
  done: boolean;
}

export interface ProviderResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}
