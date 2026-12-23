import { createDeepSeek } from '@ai-sdk/deepseek';
import { env } from '@/config/env';

const qubridFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  if (!response.body || !response.headers.get('content-type')?.includes('text/event-stream')) return response;

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let buffer = '';
  const reader = response.body.getReader();

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        if (buffer) controller.enqueue(encoder.encode(buffer));
        controller.close();
        return;
      }
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() ?? '';
      const kept = lines.filter((line) => {
        if (!line.startsWith('data: ')) return true;
        const payload = line.slice(6).trim();
        if (payload === '[DONE]') return true;
        try {
          const parsed = JSON.parse(payload);
          return !(parsed.x_metrics !== undefined && parsed.choices === undefined && parsed.error === undefined);
        } catch {
          return true;
        }
      });
      if (kept.length) controller.enqueue(encoder.encode(`${kept.join('\n')}\n`));
    },
    cancel: (reason) => reader.cancel(reason),
  });

  return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
};

const qubrid = createDeepSeek({
  apiKey: env.qubridApiKey,
  baseURL: 'https://platform.qubrid.com/v1',
  fetch: qubridFetch,
});

export const model = qubrid.languageModel(env.llmModel);

export const providerOptions = { deepseek: { thinking: { type: 'enabled' as const }, reasoningEffort: 'low' as const } };
