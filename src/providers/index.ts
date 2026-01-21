import type { Provider, ProviderAdapter } from '../types';
import { OpenAIProvider } from './openai';
import { AnthropicProvider } from './anthropic';

const providers: Record<Provider, ProviderAdapter> = {
  openai: new OpenAIProvider(),
  anthropic: new AnthropicProvider(),
};

export function getProvider(provider: Provider): ProviderAdapter {
  const adapter = providers[provider];
  if (!adapter) {
    throw new Error(`Unknown provider: ${provider}`);
  }
  return adapter;
}

export { OpenAIProvider, AnthropicProvider };
