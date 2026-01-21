import { useState, useCallback, useRef } from 'react';
import { useAIContext } from '../context/AIProvider';
import type { Message, UseChatReturn } from '../types';

export function useChat(initialSystemPrompt?: string): UseChatReturn {
  const { config, cancel } = useAIContext();
  const [messages, setMessages] = useState<Message[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [systemPrompt, setSystemPrompt] = useState<string | undefined>(initialSystemPrompt);
  const abortControllerRef = useRef<AbortController | null>(null);

  const clearHistory = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      if (isStreaming) {
        return;
      }

      setError(null);
      setIsStreaming(true);

      const userMessage: Message = { role: 'user', content };
      setMessages((prev) => [...prev, userMessage]);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const { getProvider } = await import('../providers');
        const provider = getProvider(config.provider);

        const allMessages: Message[] = [];

        if (systemPrompt) {
          allMessages.push({ role: 'system', content: systemPrompt });
        }

        allMessages.push(...messages, userMessage);

        const stream = provider.chatStream(allMessages, config, controller.signal);

        let assistantContent = '';
        const assistantMessage: Message = { role: 'assistant', content: '' };

        setMessages((prev) => [...prev, assistantMessage]);

        for await (const chunk of stream) {
          assistantContent += chunk;
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = { role: 'assistant', content: assistantContent };
            return updated;
          });
        }
      } catch (err) {
        const error = err instanceof Error ? err : new Error(String(err));
        if (error.name !== 'AbortError') {
          setError(error);
          setMessages((prev) => prev.slice(0, -1));
        }
      } finally {
        setIsStreaming(false);
        abortControllerRef.current = null;
      }
    },
    [config, messages, systemPrompt, isStreaming]
  );

  const updateSystemPrompt = useCallback((prompt: string) => {
    setSystemPrompt(prompt);
  }, []);

  return {
    messages,
    sendMessage,
    isStreaming,
    error,
    clearHistory,
    setSystemPrompt: updateSystemPrompt,
  };
}
