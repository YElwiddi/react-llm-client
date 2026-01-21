import { useAIContext } from '../context/AIProvider';
import type { UseAIReturn } from '../types';

export function useAI(): UseAIReturn {
  const { send, sendStream, isLoading, error, cancel } = useAIContext();

  return {
    send,
    sendStream,
    isLoading,
    error,
    cancel,
  };
}
