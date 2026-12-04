import { getGroqApiKey } from './getGroqKey';

const LIGHTWEIGHT_GROQ_MODELS = [
  'allam-2-7b',
  'openai/gpt-oss-20b',
  'qwen/qwen3.8-27b',
];

export async function callGroqChat({ messages, responseFormat } = {}) {
  const apiKey = await getGroqApiKey();
  if (!apiKey) {
    throw new Error('MISSING_API_KEY');
  }

  let lastError = null;

  for (const model of LIGHTWEIGHT_GROQ_MODELS) {
    try {
      const payload = { model, messages };
      if (responseFormat) {
        payload.response_format = responseFormat;
      }

      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        lastError = new Error(`Groq ${model} returned ${response.status}`);
        continue;
      }

      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (content) {
        return { content, model };
      }
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('All lightweight Groq models failed');
}
