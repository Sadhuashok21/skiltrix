import { useEffect, useRef, useState } from "react"
import {
  Sparkles,
  Send,
  Plus,
  Trash2,
  Copy,
  Check,
  Play,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Square,
  ExternalLink,
  Loader2,
  MessageSquare,
  ShieldCheck,
  Terminal,
} from "lucide-react"
import {
  askSkilTrixAI,
  deleteAiConversation,
  getAiConversation,
  listAiConversations,
  runAiCodeSnippet,
  sendAiFeedback,
  type AiSourceRef,
} from "../api/aiAssistant"
import { useDocumentTitle } from "../hooks/useDocumentTitle"
import MarkdownMessage from "../components/MarkdownMessage"

const logoImg = "https://cdn.ascentracoresolutions.com/skiltrix_logo.png"

const SUGGESTED_PROMPTS = [
  "Explain Java inheritance.",
  "What is RecyclerView?",
  "Explain binary search.",
  "How does Python exception handling work?",
  "Explain SQL joins.",
  "Help me understand this compiler error.",
]

const RUNNABLE_LANGS = new Set(["python", "py", "java", "c", "cpp", "c++", "javascript", "js"])

interface ChatMsg {
  id: string
  messageId?: string
  role: "user" | "assistant" | "error"
  content: string
  isGrounded?: boolean
  sources?: AiSourceRef[]
  followUps?: string[]
  feedback?: "up" | "down"
}

interface ContentBlock {
  type: "text" | "code"
  lang?: string
  value: string
}

function splitMarkdownBlocks(text: string): ContentBlock[] {
  const blocks: ContentBlock[] = []
  const regex = /```([a-zA-Z0-9_+#-]*)\n([\s\S]*?)```/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      blocks.push({ type: "text", value: text.slice(lastIndex, match.index) })
    }
    blocks.push({
      type: "code",
      lang: (match[1] || "text").toLowerCase(),
      value: match[2].replace(/\n$/, ""),
    })
    lastIndex = regex.lastIndex
  }
  if (lastIndex < text.length) {
    blocks.push({ type: "text", value: text.slice(lastIndex) })
  }
  return blocks
}

function CodeFenceCard({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const [running, setRunning] = useState(false)
  const [output, setOutput] = useState<string | null>(null)
  const [errOut, setErrOut] = useState<string | null>(null)

  const canRun = RUNNABLE_LANGS.has(lang.toLowerCase())

  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleRun = async () => {
    setRunning(true)
    setOutput(null)
    setErrOut(null)
    const normalizedLang = lang === "py" ? "python" : lang === "js" ? "javascript" : lang === "c++" ? "cpp" : lang
    try {
      const res = await runAiCodeSnippet(normalizedLang, code)
      if (res.compile_error || res.stderr || res.error) {
        setErrOut(res.compile_error || res.stderr || res.error || "Execution error")
      }
      if (res.stdout || res.output) {
        setOutput(res.stdout || res.output || "")
      } else if (!res.compile_error && !res.stderr && !res.error) {
        setOutput("(Program finished with no output)")
      }
    } catch (err: any) {
      setErrOut(err?.response?.data?.error || err?.message || "Failed to execute code.")
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-slate-700 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3.5 py-2 bg-slate-900 border-b border-slate-800 text-xs">
        <span className="font-mono uppercase text-slate-400 font-semibold">{lang || "code"}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          {canRun && (
            <button
              type="button"
              onClick={handleRun}
              disabled={running}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold disabled:opacity-50 cursor-pointer"
            >
              {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? "Running..." : "Run Code"}</span>
            </button>
          )}
        </div>
      </div>
      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed">{code}</pre>
      {(output !== null || errOut !== null) && (
        <div className="border-t border-slate-800 bg-black/50 p-3 text-xs font-mono">
          <div className="flex items-center gap-1.5 text-slate-400 mb-1">
            <Terminal className="w-3.5 h-3.5" />
            <span>Output</span>
          </div>
          {output && <pre className="text-emerald-300 whitespace-pre-wrap">{output}</pre>}
          {errOut && <pre className="text-red-400 whitespace-pre-wrap">{errOut}</pre>}
        </div>
      )}
    </div>
  )
}

export default function SkilTrixAI() {
  useDocumentTitle("SkilTrix AI — Website-Grounded Learning Assistant")

  const [conversations, setConversations] = useState<
    { conversation_id: string; title: string; updated_at: string }[]
  >([])
  const [activeConvId, setActiveConvId] = useState<string>("")
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const refreshConversations = async () => {
    try {
      const list = await listAiConversations()
      setConversations(list)
    } catch {
      // ignore if guest
    }
  }

  useEffect(() => {
    void refreshConversations()
  }, [])

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
    })
    return () => cancelAnimationFrame(id)
  }, [messages, loading])

  const loadConversation = async (convId: string) => {
    try {
      const conv = await getAiConversation(convId)
      if (!conv) return
      setActiveConvId(conv.conversation_id)
      setMessages(
        (conv.messages || []).map((m: any) => ({
          id: m.message_id,
          messageId: m.message_id,
          role: m.role,
          content: m.content,
          isGrounded: m.is_grounded,
          sources: m.sources || [],
        }))
      )
    } catch {
      // ignore
    }
  }

  const handleNewChat = () => {
    abortRef.current?.abort()
    setActiveConvId("")
    setMessages([])
    setLoading(false)
  }

  const handleSend = async (customText?: string) => {
    const text = (customText ?? input).trim()
    if (!text || loading) return

    const userMsg: ChatMsg = { id: `u_${Date.now()}`, role: "user", content: text }
    setMessages((prev) => [...prev, userMsg])
    if (!customText) setInput("")
    setLoading(true)

    const ctrl = new AbortController()
    abortRef.current = ctrl

    try {
      const res = await askSkilTrixAI({
        prompt: text,
        conversationId: activeConvId || undefined,
        signal: ctrl.signal,
      })

      if (res.conversationId && res.conversationId !== activeConvId) {
        setActiveConvId(res.conversationId)
        void refreshConversations()
      }

      setMessages((prev) => [
        ...prev,
        {
          id: res.messageId || `a_${Date.now()}`,
          messageId: res.messageId,
          role: "assistant",
          content: res.answer,
          isGrounded: res.isGrounded,
          sources: res.sources || [],
          followUps: res.followUpQuestions || [],
        },
      ])
    } catch (err: any) {
      if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
        setMessages((prev) => [
          ...prev,
          { id: `e_${Date.now()}`, role: "error", content: "Generation stopped." },
        ])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: "error",
            content: err?.response?.data?.error || err?.message || "Failed to reach SkilTrix AI.",
          },
        ])
      }
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }

  const handleRegenerate = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === "user")
    if (lastUser) void handleSend(lastUser.content)
  }

  const handleFeedback = async (msg: ChatMsg, rating: "up" | "down") => {
    if (!msg.messageId) return
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, feedback: rating } : m))
    )
    try {
      await sendAiFeedback(msg.messageId, rating)
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-white dark:bg-[#0f0f0f]">
      {/* Left Conversation History Rail */}
      <aside className="hidden md:flex w-64 flex-col border-r border-[#E5E7EB] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-950 p-3">
        <button
          type="button"
          onClick={handleNewChat}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer mb-3"
        >
          <Plus className="w-4 h-4" />
          <span>New Conversation</span>
        </button>

        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#606060] dark:text-slate-400 px-2 mb-1.5">
          Recent Conversations
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          {conversations.length === 0 ? (
            <p className="text-xs text-[#606060] dark:text-slate-500 px-2 py-4">
              Your SkilTrix AI chat history will appear here.
            </p>
          ) : (
            conversations.map((c) => (
              <div
                key={c.conversation_id}
                className={`group flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs cursor-pointer ${
                  activeConvId === c.conversation_id
                    ? "bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E40AF] dark:text-blue-300 font-semibold"
                    : "text-[#202124] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
                onClick={() => void loadConversation(c.conversation_id)}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate flex-1">{c.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    void deleteAiConversation(c.conversation_id).then(() => {
                      if (activeConvId === c.conversation_id) handleNewChat()
                      void refreshConversations()
                    })
                  }}
                  className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-500"
                  aria-label="Delete conversation"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
          {messages.length === 0 ? (
            <div className="max-w-3xl mx-auto pt-8 sm:pt-14 text-center space-y-6">
              <div className="inline-flex items-center gap-3 px-4 py-2 rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/50 border border-[#2563EB]/20">
                <img src={logoImg} alt="SkilTrix AI" className="w-8 h-8 rounded-lg object-contain" />
                <span className="text-sm font-bold text-[#1E40AF] dark:text-blue-300">
                  SkilTrix AI — Website Knowledge Assistant
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold text-[#202124] dark:text-white tracking-tight">
                What would you like to learn today?
              </h1>
              <p className="text-sm text-[#606060] dark:text-slate-400 max-w-xl mx-auto">
                Answers are grounded strictly in official SkilTrix tutorials, courses, FAQs, and compiler documentation with verified page citations.
              </p>

              <div className="grid sm:grid-cols-2 gap-2.5 text-left pt-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void handleSend(p)}
                    className="p-3.5 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#2563EB] text-sm font-medium text-[#202124] dark:text-slate-200 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <span>{p}</span>
                    <Sparkles className="w-4 h-4 text-[#2563EB] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="max-w-3xl mx-auto space-y-6">
              {messages.map((msg) => (
                <div key={msg.id} className={msg.role === "user" ? "flex justify-end" : ""}>
                  {msg.role === "user" ? (
                    <div className="max-w-[85%] px-4 py-3 rounded-2xl bg-[#2563EB] text-white text-sm leading-relaxed">
                      {msg.content}
                    </div>
                  ) : msg.role === "error" ? (
                    <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-sm text-red-700 dark:text-red-300">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="p-5 rounded-2xl bg-[#F8FAFC] dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1.5 font-bold text-[#2563EB]">
                          <ShieldCheck className="w-4 h-4" />
                          <span>
                            {msg.isGrounded
                              ? "Grounded in SkilTrix Knowledge Base"
                              : "SkilTrix Knowledge Base Notice"}
                          </span>
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleFeedback(msg, "up")}
                            className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer ${
                              msg.feedback === "up" ? "text-[#2563EB]" : "text-slate-400"
                            }`}
                            title="Helpful"
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleFeedback(msg, "down")}
                            className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer ${
                              msg.feedback === "down" ? "text-red-500" : "text-slate-400"
                            }`}
                            title="Not helpful"
                          >
                            <ThumbsDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={handleRegenerate}
                            className="p-1 rounded text-slate-400 hover:text-[#2563EB] hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                            title="Regenerate response"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <MarkdownMessage content={msg.content} />

                      {/* Verified SkilTrix Source Links */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="pt-3 border-t border-[#E5E7EB] dark:border-slate-800">
                          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#606060] dark:text-slate-400 mb-2">
                            SkilTrix Sources
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {msg.sources.map((src, sIdx) => (
                              <a
                                key={sIdx}
                                href={src.source_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-[#2563EB] hover:border-[#2563EB] transition-colors"
                              >
                                <span className="truncate max-w-[220px]">{src.page_title}</span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </a>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Follow-up suggestions */}
                      {msg.followUps && msg.followUps.length > 0 && (
                        <div className="pt-2 flex flex-wrap gap-2">
                          {msg.followUps.map((fq) => (
                            <button
                              key={fq}
                              type="button"
                              onClick={() => void handleSend(fq)}
                              className="px-3 py-1 rounded-full text-xs bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E40AF] dark:text-blue-300 hover:bg-[#DBEAFE] transition-colors cursor-pointer"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#606060] dark:text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                  <span>Searching SkilTrix knowledge base...</span>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {/* Input Composer */}
        <div className="border-t border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-[#0f0f0f] p-3 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void handleSend()
            }}
            className="max-w-3xl mx-auto flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SkilTrix AI anything from our tutorials, courses, or compilers..."
              className="flex-1 rounded-full border border-[#E5E7EB] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-4 py-3 text-sm text-[#202124] dark:text-white focus:outline-none focus:border-[#2563EB]"
            />
            {loading ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                className="p-3 rounded-full bg-red-500 hover:bg-red-600 text-white cursor-pointer"
                title="Stop generation"
              >
                <Square className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="p-3 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-40 cursor-pointer"
                aria-label="Send question"
              >
                <Send className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
