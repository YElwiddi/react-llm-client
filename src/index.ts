// Context and Provider
export { AIProvider, useAIContext, AIContext } from './context/AIProvider';
export type { AIProviderProps } from './context/AIProvider';

// Hooks
export { useAI } from './hooks/useAI';
export { useChat } from './hooks/useChat';

// Provider implementations (for advanced usage)
export { getProvider, OpenAIProvider, AnthropicProvider } from './providers';

// Utilities
export { collectStream, mapStream, createAbortController } from './utils';

// Types
export type {
  Provider,
  Message,
  MessageRole,
  AIConfig,
  AIContextValue,
  SendOptions,
  ChatState,
  UseChatReturn,
  UseAIReturn,
  ProviderAdapter,
  StreamChunk,
  ProviderResponse,
} from './types';
