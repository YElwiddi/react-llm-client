# react-llm-client

React hooks and context for interfacing with multiple AI providers (OpenAI, Anthropic/Claude) using your own API keys.

## Installation

```bash
npm install react-llm-client
```

## Quick Start

### 1. Wrap your app with AIProvider

```tsx
import { AIProvider } from 'react-llm-client';

function App() {
  return (
    <AIProvider
      provider="openai"
      apiKey="your-api-key"
      model="gpt-4o" // optional
    >
      <YourComponent />
    </AIProvider>
  );
}
```

### 2. Use the hooks in your components

#### useChat - For conversational interfaces with streaming

```tsx
import { useChat } from 'react-llm-client';

function ChatComponent() {
  const { messages, sendMessage, isStreaming, error, clearHistory } = useChat();
  const [input, setInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setInput('');
    await sendMessage(input);
  };

  return (
    <div>
      <div>
        {messages.map((msg, i) => (
          <div key={i}>
            <strong>{msg.role}:</strong> {msg.content}
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isStreaming}
        />
        <button type="submit" disabled={isStreaming}>
          Send
        </button>
      </form>

      {error && <div>Error: {error.message}</div>}
      <button onClick={clearHistory}>Clear</button>
    </div>
  );
}
```

#### useAI - For single request/response interactions

```tsx
import { useAI } from 'react-llm-client';

function SimpleAI() {
  const { send, isLoading, error } = useAI();
  const [response, setResponse] = useState('');

  const handleClick = async () => {
    const result = await send('Tell me a joke', {
      systemPrompt: 'You are a comedian.',
    });
    setResponse(result);
  };

  return (
    <div>
      <button onClick={handleClick} disabled={isLoading}>
        Get Joke
      </button>
      {response && <p>{response}</p>}
      {error && <p>Error: {error.message}</p>}
    </div>
  );
}
```

## Supported Providers

### OpenAI

```tsx
<AIProvider
  provider="openai"
  apiKey="sk-..."
  model="gpt-4o" // default: gpt-4o
/>
```

### Anthropic (Claude)

```tsx
<AIProvider
  provider="anthropic"
  apiKey="sk-ant-..."
  model="claude-sonnet-4-20250514" // default: claude-sonnet-4-20250514
/>
```

## API Reference

### AIProvider Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `provider` | `'openai' \| 'anthropic'` | Yes | The AI provider to use |
| `apiKey` | `string` | Yes | Your API key |
| `model` | `string` | No | Model to use (provider-specific defaults) |
| `baseUrl` | `string` | No | Custom API endpoint (for proxies) |
| `maxTokens` | `number` | No | Maximum tokens in response |
| `temperature` | `number` | No | Response randomness (0-1) |

### useChat Return Value

| Property | Type | Description |
|----------|------|-------------|
| `messages` | `Message[]` | Array of chat messages |
| `sendMessage` | `(content: string) => Promise<void>` | Send a message |
| `isStreaming` | `boolean` | True while streaming response |
| `error` | `Error \| null` | Any error that occurred |
| `clearHistory` | `() => void` | Clear all messages |
| `setSystemPrompt` | `(prompt: string) => void` | Set system prompt |

### useAI Return Value

| Property | Type | Description |
|----------|------|-------------|
| `send` | `(message: string, options?) => Promise<string>` | Send a single message |
| `sendStream` | `(message: string, options?) => AsyncIterable<string>` | Stream a response |
| `isLoading` | `boolean` | True while loading |
| `error` | `Error \| null` | Any error that occurred |
| `cancel` | `() => void` | Cancel ongoing request |

### SendOptions

```ts
interface SendOptions {
  systemPrompt?: string;
  messages?: Message[];
  maxTokens?: number;
  temperature?: number;
}
```

## Security Considerations

This library makes API calls directly from the browser. While convenient for development and prototyping, exposing API keys in client-side code is not recommended for production.

For production use, consider:

1. **Using a backend proxy**: Set `baseUrl` to your own backend that adds the API key server-side
2. **Environment-based keys**: Use keys with limited permissions/quotas for client-side use

```tsx
// Using a proxy
<AIProvider
  provider="openai"
  apiKey="" // Key added by your proxy
  baseUrl="/api/ai-proxy"
/>
```

## License

MIT
