import axios from "axios"
import { API_BASE_URL, API_ORIGIN } from "./client"

export type AiActionType = "assist" | "explain" | "debug" | "improve"

export interface AiSourceRef {
  page_title: string
  source_url: string
  heading?: string
  content_type?: string
  programming_language?: string
  similarity_score?: number
  snippet?: string
}

export interface AiAskPayload {
  prompt: string
  code?: string
  action?: AiActionType
  conversationId?: string
  category?: string
  programming_language?: string
  signal?: AbortSignal
}

export interface AiAskResponse {
  status: boolean
  answer: string
  conversationId?: string
  messageId?: string
  isGrounded?: boolean
  confidenceScore?: number
  sources?: AiSourceRef[]
  followUpQuestions?: string[]
  latencyMs?: number
  model?: string
  error?: string
}

function getAuthHeaders(): Record<string, string> {
  try {
    const token =
      localStorage.getItem("skiltrix_access_token") ||
      localStorage.getItem("access_token")
    return token ? { Authorization: `Bearer ${token}` } : {}
  } catch {
    return {}
  }
}

export async function askSkilTrixAI(payload: AiAskPayload): Promise<AiAskResponse> {
  const headers = {
    "Content-Type": "application/json",
    ...getAuthHeaders(),
  }

  const question = payload.code?.trim()
    ? `${payload.prompt}\n\nCode:\n\`\`\`\n${payload.code.trim()}\n\`\`\``
    : payload.prompt

  const { data } = await axios.post(
    `${API_ORIGIN}/api/ai/chat/`,
    {
      question,
      conversation_id: payload.conversationId || "",
      category: payload.category || "",
      programming_language: payload.programming_language || "",
    },
    { headers, withCredentials: true, timeout: 60000, signal: payload.signal }
  )

  return {
    status: Boolean(data?.status),
    answer: String(data?.answer || ""),
    conversationId: data?.conversation_id,
    messageId: data?.message_id,
    isGrounded: Boolean(data?.is_grounded),
    confidenceScore: data?.confidence_score,
    sources: Array.isArray(data?.sources) ? data.sources : [],
    followUpQuestions: Array.isArray(data?.follow_up_questions) ? data.follow_up_questions : [],
    latencyMs: data?.latency_ms,
    error: data?.error,
  }
}

export async function listAiConversations() {
  const { data } = await axios.get(`${API_ORIGIN}/api/ai/conversations/`, {
    headers: getAuthHeaders(),
    withCredentials: true,
  })
  return (data?.conversations || []) as {
    conversation_id: string
    title: string
    created_at: string
    updated_at: string
  }[]
}

export async function getAiConversation(conversationId: string) {
  const { data } = await axios.get(
    `${API_ORIGIN}/api/ai/conversations/${encodeURIComponent(conversationId)}/`,
    { headers: getAuthHeaders(), withCredentials: true }
  )
  return data?.conversation
}

export async function deleteAiConversation(conversationId: string) {
  const { data } = await axios.delete(
    `${API_ORIGIN}/api/ai/conversations/${encodeURIComponent(conversationId)}/`,
    { headers: getAuthHeaders(), withCredentials: true }
  )
  return Boolean(data?.deleted)
}

export async function sendAiFeedback(messageId: string, rating: "up" | "down", comment = "") {
  const { data } = await axios.post(
    `${API_ORIGIN}/api/ai/feedback/`,
    { message_id: messageId, rating, comment },
    { headers: { "Content-Type": "application/json", ...getAuthHeaders() }, withCredentials: true }
  )
  return Boolean(data?.status)
}

export async function runAiCodeSnippet(language: string, code: string, stdin = "") {
  const { data } = await axios.post(
    `${API_BASE_URL}/actions/execute-code/`,
    { language, code, stdin },
    { headers: { "Content-Type": "application/json", ...getAuthHeaders() }, withCredentials: true, timeout: 30000 }
  )
  return data as {
    status?: boolean
    success?: boolean
    stdout?: string
    stderr?: string
    output?: string
    runtime?: string
    error?: string
    compile_error?: string
  }
}

// Keep backward compatibility for AIAssistantDrawer
export async function askAiAssistant(payload: AiAskPayload): Promise<AiAskResponse> {
  return askSkilTrixAI(payload)
}
