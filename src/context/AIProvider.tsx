import React, { createContext, useContext, useMemo, useRef, useState, useCallback } from 'react';
import type { AIConfig, AIContextValue, Message, SendOptions, Provider } from '../types';
import { getProvider } from '../providers';

const AIContext = createContext<AIContextValue | null>(null);

export interface AIProviderProps {
  provider: Provider;
  apiKey: string;
  model?: string;
  baseUrl?: string;
  maxTokens?: number;
  temperature?: number;
  children: React.ReactNode;
}

export function AIProvider({
  provider,
  apiKey,
  model,
  baseUrl,
  maxTokens,
  temperature,
  children,
}: AIProviderProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const config: AIConfig = useMemo(
    () => ({
      provider,
      apiKey,
      model,
      baseUrl,
      maxTokens,
      temperature,
    }),
    [provider, apiKey, model, baseUrl, maxTokens, temperature]
  );

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const send = useCallback(
    async (message: string, options?: SendOptions): Promise<string> => {
      setIsLoading(true);
      setError(null);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const providerAdapter = getProvider(config.provider);

        const messages: Message[] = [];

        if (options?.systemPrompt) {
          messages.push({ role: 'system', content: options.systemPrompt });
        }

        if (options?.messages) {
          messages.push(...options.messages);
        }

        messages.push({ role: 'user', content: message });

        const mergedConfig: AIConfig = {
          ...config,
          maxTokens: options?.maxTokens ?? config.maxTokens,
          temperature: options?.temperature ?? config.temperature,
        };

        const response = await providerAdapter.chat(messages, mergedConfig, controller.signal);
        return response;
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        if (error.name !== 'AbortError') {
          setError(error);
        }
        throw error;
      } finally {
        setIsLoading(false);
        abortControllerRef.current = null;
      }
    },
    [config]
  );

  const sendStream = useCallback(
    (message: string, options?: SendOptions): AsyncIterable<string> => {
      const createStream = async function* (): AsyncGenerator<string> {
        setIsLoading(true);
        setError(null);

        const controller = new AbortController();
        abortControllerRef.current = controller;

        try {
          const providerAdapter = getProvider(config.provider);

          const messages: Message[] = [];

          if (options?.systemPrompt) {
            messages.push({ role: 'system', content: options.systemPrompt });
          }

          if (options?.messages) {
            messages.push(...options.messages);
          }

          messages.push({ role: 'user', content: message });

          const mergedConfig: AIConfig = {
            ...config,
            maxTokens: options?.maxTokens ?? config.maxTokens,
            temperature: options?.temperature ?? config.temperature,
          };

          const stream = providerAdapter.chatStream(messages, mergedConfig, controller.signal);

          for await (const chunk of stream) {
            yield chunk;
          }
        } catch (err) {
          const error = err instanceof Error ? err : new Error(String(err));
          if (error.name !== 'AbortError') {
            setError(error);
          }
          throw error;
        } finally {
          setIsLoading(false);
          abortControllerRef.current = null;
        }
      };

      return createStream();
    },
    [config]
  );

  const value: AIContextValue = useMemo(
    () => ({
      config,
      send,
      sendStream,
      isLoading,
      error,
      cancel,
    }),
    [config, send, sendStream, isLoading, error, cancel]
  );

  return <AIContext.Provider value={value}>{children}</AIContext.Provider>;
}

export function useAIContext(): AIContextValue {
  const context = useContext(AIContext);
  if (!context) {
    throw new Error('useAIContext must be used within an AIProvider');
  }
  return context;
}

export { AIContext };
