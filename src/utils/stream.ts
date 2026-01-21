export async function collectStream(stream: AsyncIterable<string>): Promise<string> {
  let result = '';
  for await (const chunk of stream) {
    result += chunk;
  }
  return result;
}

export async function* mapStream<T, U>(
  stream: AsyncIterable<T>,
  fn: (value: T) => U
): AsyncIterable<U> {
  for await (const value of stream) {
    yield fn(value);
  }
}

export function createAbortController(): {
  controller: AbortController;
  signal: AbortSignal;
  abort: () => void;
} {
  const controller = new AbortController();
  return {
    controller,
    signal: controller.signal,
    abort: () => controller.abort(),
  };
}
