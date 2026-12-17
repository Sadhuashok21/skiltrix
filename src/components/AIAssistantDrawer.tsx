import { useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import {
  Sparkles,
  X,
  Send,
  Code2,
  Loader2,
  RotateCcw,
  Bug,
  BookOpen,
  HelpCircle,
  Lightbulb,
} from "lucide-react"
import { askAiAssistant, type AiActionType } from "../api/aiAssistant"
import MarkdownMessage from "./MarkdownMessage"

interface AIAssistantDrawerProps {
  open: boolean
  onClose: () => void
}

interface ChatMessage {
  id: string
  role: "user" | "assistant" | "error"
  text: string
  model?: string
}

const QUICK_PROMPTS: { label: string; prompt: string; action: AiActionType; icon: React.ReactNode }[] = [
  {
    label: "Explain Concept",
    prompt: "Explain this programming concept clearly with a simple example.",
    action: "explain",
    icon: <Lightbulb className="w-3.5 h-3.5" />,
  },
  {
    label: "Debug Code",
    prompt: "Find any bugs in my code and explain how to fix them.",
    action: "debug",
    icon: <Bug className="w-3.5 h-3.5" />,
  },
  {
    label: "Summarize Lesson",
    prompt: "Summarize the key takeaways from this lesson in bullet points.",
    action: "assist",
    icon: <BookOpen className="w-3.5 h-3.5" />,
  },
  {
    label: "Practice Questions",
    prompt: "Create 3 short coding practice questions with hints on this topic.",
    action: "assist",
    icon: <HelpCircle className="w-3.5 h-3.5" />,
  },
]

export default function AIAssistantDrawer({ open, onClose }: AIAssistantDrawerProps) {
  const { pathname } = useLocation()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [prompt, setPrompt] = useState("")
  const [codeSnippet, setCodeSnippet] = useState("")
  const [showCodeBox, setShowCodeBox] = useState(false)
  const [action, setAction] = useState<AiActionType>("assist")
  const [conversationId, setConversationId] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const id = requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
    })
    return () => cancelAnimationFrame(id)
  }, [messages, loading, open])

  if (!open) return null

  const sendMessage = async (customPrompt?: string, customAction?: AiActionType) => {
    const text = (customPrompt ?? prompt).trim()
    const activeAction = customAction ?? action
    if (!text || loading) return

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text,
    }
    setMessages((prev) => [...prev, userMsg])
    if (!customPrompt) setPrompt("")
    setLoading(true)

    try {
      const contextualPrompt =
        pathname && pathname !== "/"
          ? `[Page context: ${pathname}] ${text}`
          : text

      const res = await askAiAssistant({
        prompt: contextualPrompt,
        code: codeSnippet.trim() || undefined,
        action: activeAction,
        conversationId,
      })

      if (res.conversationId) {
        setConversationId(res.conversationId)
      }

      if (!res.status || !res.answer) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: "error",
            text: res.error || "The AI service returned an empty response.",
          },
        ])
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: "assistant",
            text: res.answer,
            model: res.model,
          },
        ])
      }
    } catch (err: any) {
      const serverErr =
        err?.response?.data?.error ||
        err?.message ||
        "Unable to reach SkilTrix AI backend (/api/asai/)."
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: "error",
          text: String(serverErr),
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative w-full max-w-md h-full bg-white dark:bg-[#0f0f0f] border-l border-[#E5E7EB] dark:border-slate-800 shadow-2xl flex flex-col z-10">
        {/* Header */}
        <div className="h-16 px-4 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] dark:bg-blue-950/70 text-[#2563EB] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#202124] dark:text-white leading-none">
                SkilTrix AI Assistant
              </h2>
              <p className="text-[11px] text-[#606060] dark:text-slate-400 mt-0.5">
                Powered by ASAI Backend
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([])
                  setConversationId(undefined)
                }}
                className="p-2 rounded-full text-[#606060] hover:bg-[#F5F5F5] dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                title="Reset conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-[#606060] hover:bg-[#F5F5F5] dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Close AI Assistant"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="px-4 py-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q.label}
              type="button"
              onClick={() => {
                setAction(q.action)
                void sendMessage(q.prompt, q.action)
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#F5F5F5] dark:bg-slate-800 text-[#202124] dark:text-slate-200 hover:bg-[#EFF6FF] hover:text-[#1E40AF] dark:hover:bg-blue-950/60 whitespace-nowrap transition-colors cursor-pointer"
            >
              {q.icon}
              <span>{q.label}</span>
            </button>
          ))}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Sparkles className="w-10 h-10 text-[#2563EB] mx-auto mb-3 opacity-80" />
              <h3 className="text-sm font-bold text-[#202124] dark:text-white">
                Ask anything about your lesson or code
              </h3>
              <p className="text-xs text-[#606060] dark:text-slate-400 mt-1 leading-relaxed">
                Get concept explanations, debug snippets, generate examples, or create practice questions using live SkilTrix AI.
              </p>
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className={`p-3 rounded-2xl text-sm leading-relaxed ${
                  m.role === "user"
                    ? "ml-8 bg-[#2563EB] text-white whitespace-pre-wrap"
                    : m.role === "error"
                    ? "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900 whitespace-pre-wrap"
                    : "mr-4 bg-[#F5F5F5] dark:bg-slate-900 text-[#202124] dark:text-slate-200 border border-[#E5E7EB] dark:border-slate-800"
                }`}
              >
                {m.role === "assistant" ? <MarkdownMessage content={m.text} /> : m.text}
                {m.model && (
                  <div className="mt-1.5 text-[10px] opacity-60">{m.model}</div>
                )}
              </div>
            ))
          )}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#606060] dark:text-slate-400 px-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
              <span>Thinking...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Optional Code Box */}
        {showCodeBox && (
          <div className="px-4 py-2 border-t border-[#E5E7EB] dark:border-slate-800 bg-[#F5F5F5] dark:bg-slate-900/80">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-semibold text-[#606060] dark:text-slate-400">
                Code Context (Optional)
              </span>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as AiActionType)}
                className="text-[11px] bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 rounded px-2 py-0.5 text-[#202124] dark:text-slate-200"
              >
                <option value="assist">Assist</option>
                <option value="explain">Explain</option>
                <option value="debug">Debug</option>
                <option value="improve">Improve</option>
              </select>
            </div>
            <textarea
              rows={4}
              value={codeSnippet}
              onChange={(e) => setCodeSnippet(e.target.value)}
              placeholder="Paste code here to debug, explain, or optimize..."
              className="w-full rounded-lg border border-[#E5E7EB] dark:border-slate-700 bg-white dark:bg-slate-950 p-2 text-xs font-mono text-[#202124] dark:text-slate-100 focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void sendMessage()
          }}
          className="p-3 border-t border-[#E5E7EB] dark:border-slate-800 flex items-center gap-2 shrink-0"
        >
          <button
            type="button"
            onClick={() => setShowCodeBox((prev) => !prev)}
            className={`p-2 rounded-full border transition-colors cursor-pointer ${
              showCodeBox || codeSnippet.trim()
                ? "bg-[#EFF6FF] border-[#2563EB] text-[#1E40AF]"
                : "border-[#E5E7EB] dark:border-slate-700 text-[#606060] dark:text-slate-400 hover:bg-[#F5F5F5] dark:hover:bg-slate-800"
            }`}
            title="Attach code snippet"
          >
            <Code2 className="w-4 h-4" />
          </button>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask SkilTrix AI..."
            className="flex-1 rounded-full border border-[#E5E7EB] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-4 py-2 text-sm text-[#202124] dark:text-white focus:outline-none focus:border-[#2563EB]"
          />

          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="p-2.5 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white disabled:opacity-40 transition-colors cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </aside>
    </div>
  )
}
