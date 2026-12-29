export type MeshRole = 'system' | 'user' | 'assistant';

export interface MeshMessage {
  role: MeshRole;
  content: string;
}

export interface MeshCompletionOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface MeshChoice {
  index: number;
  message: MeshMessage;
  finish_reason: string | null;
}

export interface MeshUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface MeshCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: MeshChoice[];
  usage?: MeshUsage;
}

export interface MeshErrorPayload {
  error?: {
    message?: string;
    type?: string;
    code?: string | null;
  };
}
