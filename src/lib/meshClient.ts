import { MeshCompletionOptions, MeshCompletionResponse, MeshMessage } from './meshTypes';

const DEFAULT_BASE_URL = 'https://api.meshapi.ai/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';

export interface MeshClientConfig {
  apiKey: string;
  baseUrl: string;
}

export function getMeshConfig(): MeshClientConfig {
  const apiKey = process.env.MESH_API_KEY ?? '';
  const rawBaseUrl = process.env.MESH_BASE_URL ?? DEFAULT_BASE_URL;
  const baseUrl = rawBaseUrl.replace(/\/+$/, '');

  return { apiKey, baseUrl };
}

export async function createChatCompletion(
  messages: MeshMessage[],
  options: MeshCompletionOptions = {}
): Promise<MeshCompletionResponse> {
  const { apiKey, baseUrl } = getMeshConfig();
  const model = options.model ?? DEFAULT_MODEL;

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: options.temperature ?? 0.2,
      max_tokens: options.maxTokens,
    }),
  });

  return (await response.json()) as MeshCompletionResponse;
}

export async function completePrompt(
  prompt: string,
  options: MeshCompletionOptions = {}
): Promise<string> {
  const result = await createChatCompletion([{ role: 'user', content: prompt }], options);
  return result.choices[0]?.message?.content ?? '';
}
