import type { AIConfig, Message, ProviderAdapter } from '../types';

export abstract class BaseProvider implements ProviderAdapter {
  abstract chat(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): Promise<string>;

  abstract chatStream(
    messages: Message[],
    config: AIConfig,
    signal?: AbortSignal
  ): AsyncIterable<string>;

  protected async fetchWithError(
    url: string,
    options: RequestInit
  ): Promise<Response> {
    const response = await fetch(url, options);

    if (!response.ok) {
      const errorBody = await response.text();
      let errorMessage: string;

      try {
        const errorJson = JSON.parse(errorBody);
        errorMessage = errorJson.error?.message || errorJson.message || errorBody;
      } catch {
        errorMessage = errorBody;
      }

      throw new Error(`API Error (${response.status}): ${errorMessage}`);
    }

    return response;
  }
}
