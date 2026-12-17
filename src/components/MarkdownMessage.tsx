import { useMemo, useState } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"
import Prism from "prismjs"
import "prismjs/components/prism-python"
import "prismjs/components/prism-java"
import "prismjs/components/prism-c"
import "prismjs/components/prism-cpp"
import "prismjs/components/prism-javascript"
import "prismjs/components/prism-typescript"
import "prismjs/components/prism-sql"
import "prismjs/components/prism-bash"
import { Check, Copy, Play } from "lucide-react"
import { runAiCodeSnippet } from "../api/aiAssistant"

const RUNNABLE_LANGS = new Set(["python", "py", "java", "c", "cpp", "c++", "javascript", "js", "sql"])

function sanitizeUrl(url: string): string {
  const trimmed = (url || "").trim()
  if (!trimmed) return "#"
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed
  try {
    const parsed = new URL(trimmed, "https://skiltrix.local")
    if (parsed.protocol === "http:" || parsed.protocol === "https:" || parsed.protocol === "mailto:") {
      return trimmed
    }
  } catch {
    return "#"
  }
  return "#"
}

function CodeBlockCard({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false)
  const [running, setRunning] = useState(false)
  const [output, setOutput] = useState<string | null>(null)
  const [errOut, setErrOut] = useState<string | null>(null)

  const normalizedLang = (lang || "").toLowerCase().trim()
  const canRun = RUNNABLE_LANGS.has(normalizedLang)

  const highlightedHtml = useMemo(() => {
    const prismLang =
      normalizedLang === "c++" ? "cpp" : normalizedLang === "py" ? "python" : normalizedLang === "js" ? "javascript" : normalizedLang
    const grammar = Prism.languages[prismLang] || Prism.languages.javascript
    if (!grammar) return ""
    try {
      return Prism.highlight(code, grammar, prismLang || "text")
    } catch {
      return ""
    }
  }, [code, normalizedLang])

  const handleCopy = () => {
    navigator.clipboard.writeText(code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  const handleRun = async () => {
    setRunning(true)
    setOutput(null)
    setErrOut(null)
    try {
      const res = await runAiCodeSnippet(normalizedLang, code)
      if (res.success) {
        setOutput(res.output || "(no output)")
      } else {
        setErrOut(res.output || "Execution failed.")
      }
    } catch (err: any) {
      setErrOut(err?.response?.data?.error || err?.message || "Failed to execute code.")
    } finally {
      setRunning(false)
    }
  }

  return (
    <div className="my-3 rounded-xl overflow-hidden border border-[#E5E7EB] dark:border-slate-700 bg-slate-950 text-slate-100">
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-xs">
        <span className="font-mono uppercase text-slate-400 font-semibold">{lang || "code"}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
          {canRun && (
            <button
              type="button"
              onClick={handleRun}
              disabled={running}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-medium disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{running ? "Running..." : "Run Code"}</span>
            </button>
          )}
        </div>
      </div>
      {highlightedHtml ? (
        <pre className="p-3.5 overflow-x-auto text-[14px] font-mono leading-relaxed">
          <code dangerouslySetInnerHTML={{ __html: highlightedHtml }} />
        </pre>
      ) : (
        <pre className="p-3.5 overflow-x-auto text-[14px] font-mono leading-relaxed">{code}</pre>
      )}
      {(output !== null || errOut !== null) && (
        <div className="px-3.5 py-2.5 bg-slate-900/90 border-t border-slate-800 text-xs font-mono">
          <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">Execution Output</div>
          {output && <pre className="text-emerald-300 whitespace-pre-wrap">{output}</pre>}
          {errOut && <pre className="text-red-400 whitespace-pre-wrap">{errOut}</pre>}
        </div>
      )}
    </div>
  )
}

export default function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="skiltrix-markdown type-interface text-[15px] sm:text-base font-normal text-[#202124] dark:text-slate-200 leading-[1.65] space-y-2">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={sanitizeUrl}
        components={{
          h1: ({ children }) => <h1 className="font-editorial text-[24px] font-semibold text-[#202124] dark:text-white mt-3 mb-1.5 leading-snug">{children}</h1>,
          h2: ({ children }) => <h2 className="font-editorial text-[20px] font-semibold text-[#202124] dark:text-white mt-3 mb-1.5 leading-snug">{children}</h2>,
          h3: ({ children }) => <h3 className="font-editorial text-[17px] font-semibold text-[#202124] dark:text-white mt-2.5 mb-1 leading-snug">{children}</h3>,
          h4: ({ children }) => <h4 className="text-[15px] font-semibold text-[#374151] dark:text-slate-200 mt-2 mb-1">{children}</h4>,
          p: ({ children }) => <p className="my-1.5 leading-[1.65]">{children}</p>,
          ul: ({ children }) => <ul className="list-disc pl-5 my-1.5 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-1.5 space-y-1">{children}</ol>,
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          strong: ({ children }) => <strong className="font-semibold text-[#111827] dark:text-white">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-[#2563EB] pl-3 py-0.5 my-2 text-[#4B5563] dark:text-slate-300 bg-[#EFF6FF]/60 dark:bg-slate-800/40 rounded-r">
              {children}
            </blockquote>
          ),
          a: ({ href, children }) => (
            <a
              href={sanitizeUrl(href || "")}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2563EB] hover:underline font-medium"
            >
              {children}
            </a>
          ),
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-lg border border-[#E5E7EB] dark:border-slate-700">
              <table className="w-full text-left border-collapse text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => <thead className="bg-[#F5F5F5] dark:bg-slate-800 text-[#202124] dark:text-slate-200">{children}</thead>,
          th: ({ children }) => <th className="px-3 py-2 font-semibold border-b border-[#E5E7EB] dark:border-slate-700">{children}</th>,
          td: ({ children }) => <td className="px-3 py-1.5 border-b border-[#E5E7EB] dark:border-slate-800">{children}</td>,
          code: ({ className, children, ...props }) => {
            const match = /language-([a-zA-Z0-9_+#-]+)/.exec(className || "")
            const raw = String(children || "").replace(/\n$/, "")
            if (match || raw.includes("\n")) {
              return <CodeBlockCard lang={match?.[1] || "code"} code={raw} />
            }
            return (
              <code
                className="px-1.5 py-0.5 rounded bg-[#EEF2FF] dark:bg-slate-800 text-[#1E40AF] dark:text-blue-300 font-mono text-[13.5px]"
                {...props}
              >
                {children}
              </code>
            )
          },
          pre: ({ children }) => <>{children}</>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
