import {
  MeshCompletionOptions,
  MeshCompletionResponse,
  MeshErrorPayload,
  MeshMessage,
} from './meshTypes';

const DEFAULT_BASE_URL = 'https://api.meshapi.ai/v1';
const DEFAULT_MODEL = 'gpt-4o-mini';
const DEFAULT_TIMEOUT_MS = 15000;

export type MeshErrorCode =
  | 'INVALID_INPUT'
  | 'MISSING_API_KEY'
  | 'TIMEOUT'
  | 'HTTP_ERROR'
  | 'NETWORK_ERROR'
  | 'INVALID_RESPONSE';

export class MeshClientError extends Error {
  public readonly code: MeshErrorCode;
  public readonly status?: number;

  constructor(message: string, code: MeshErrorCode, status?: number) {
    super(message);
    this.name = 'MeshClientError';
    this.code = code;
    this.status = status;
  }
}

export interface MeshClientConfig {
  apiKey: string;
  baseUrl: string;
}

export function getMeshConfig(): MeshClientConfig {
  const apiKey = (process.env.MESH_API_KEY ?? '').trim();
  if (!apiKey) {
    throw new MeshClientError('MESH_API_KEY environment variable is missing.', 'MISSING_API_KEY');
  }

  const rawBaseUrl = (process.env.MESH_BASE_URL ?? DEFAULT_BASE_URL).trim() || DEFAULT_BASE_URL;
  const baseUrl = rawBaseUrl.replace(/\/+$/, '');

  return { apiKey, baseUrl };
}

async function extractErrorDetail(response: Response): Promise<string> {
  try {
    const payload = (await response.json()) as MeshErrorPayload;
    if (payload?.error?.message) {
      return payload.error.message;
    }
  } catch {
    // Fall back to statusText if body is not valid JSON.
  }

  return response.statusText || 'Unknown error';
}

export function sanitizeMessages(messages: MeshMessage[]): MeshMessage[] {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new MeshClientError('Messages list must contain at least one message.', 'INVALID_INPUT');
  }

  return messages.map((msg) => {
    const content = typeof msg.content === 'string' ? msg.content.trim() : '';
    if (!content) {
      throw new MeshClientError('Each message must have non-empty content.', 'INVALID_INPUT');
    }

    return {
      role: msg.role,
      content,
    };
  });
}

export async function createChatCompletion(
  messages: MeshMessage[],
  options: MeshCompletionOptions = {}
): Promise<MeshCompletionResponse> {
  const sanitizedMessages = sanitizeMessages(messages);
  const { apiKey, baseUrl } = getMeshConfig();
  const model = options.model?.trim() || DEFAULT_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new MeshClientError('Request timeoutMs must be a positive number.', 'INVALID_INPUT');
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: sanitizedMessages,
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const detail = await extractErrorDetail(response);
      throw new MeshClientError(
        `Mesh API request failed (${response.status}): ${detail}`,
        'HTTP_ERROR',
        response.status
      );
    }

    const data = (await response.json()) as MeshCompletionResponse;
    if (!Array.isArray(data?.choices)) {
      throw new MeshClientError(
        'Mesh API returned an unexpected response structure.',
        'INVALID_RESPONSE'
      );
    }

    return data;
  } catch (error: unknown) {
    if (error instanceof MeshClientError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new MeshClientError(`Mesh API request timed out after ${timeoutMs}ms.`, 'TIMEOUT');
    }
    const reason = error instanceof Error ? error.message : 'Unknown network failure';
    throw new MeshClientError(`Mesh API network error: ${reason}`, 'NETWORK_ERROR');
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function completePrompt(
  prompt: string,
  options: MeshCompletionOptions = {}
): Promise<string> {
  const sanitizedPrompt = typeof prompt === 'string' ? prompt.trim() : '';
  if (!sanitizedPrompt) {
    throw new MeshClientError('Prompt must not be blank.', 'INVALID_INPUT');
  }

  const result = await createChatCompletion([{ role: 'user', content: sanitizedPrompt }], options);
  return result.choices[0]?.message?.content ?? '';
}
