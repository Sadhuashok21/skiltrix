import { useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, FolderGit2, Send } from "lucide-react"
import Prism from "prismjs"
import "prismjs/themes/prism-tomorrow.css"
import "prismjs/components/prism-clike"
import "prismjs/components/prism-markup"
import "prismjs/components/prism-c"
import "prismjs/components/prism-cpp"
import "prismjs/components/prism-java"
import "prismjs/components/prism-kotlin"
import "prismjs/components/prism-python"
import "prismjs/components/prism-javascript"
import "prismjs/components/prism-typescript"
import "prismjs/components/prism-sql"
import "prismjs/components/prism-bash"
import "prismjs/components/prism-json"
import "prismjs/components/prism-css"
import "prismjs/components/prism-yaml"
import { getMarketplaceProjectDetail, submitMarketplaceProject } from "../api/ecosystem"
import { getGlobalSignInUrl } from "../api/auth"
import { useAuth } from "../auth"
import { transformFaqAccordions } from "../utils/faqAccordion"

function detectProjectCodeLang(rawCode: string, classHint: string): string {
  const trimmed = rawCode.trim()
  if (/^<\?xml|<androidx\.|<LinearLayout|<RelativeLayout|<ConstraintLayout|<manifest|<resources|<\/[a-zA-Z0-9_.:-]+>/i.test(trimmed)) {
    return "markup"
  }
  const m = classHint.match(/language-([a-z0-9_+-]+)/i)
  if (m && m[1]) {
    const c = m[1].toLowerCase()
    if (c === "xml" || c === "html") return "markup"
    if (Prism.languages[c]) return c
  }
  if (/^\s*[\[{]/.test(trimmed) && /"\w+"\s*:/.test(trimmed)) return "json"
  if (/\b(fun\s+\w+|val\s+\w+|var\s+\w+)\b/.test(trimmed)) return "kotlin"
  if (/\b(public\s+class|System\.out\.println|@Override|implements|extends)\b/.test(trimmed)) return "java"
  if (/\b(def\s+\w+|import\s+\w+|print\s*\()\b/.test(trimmed)) return "python"
  if (/\b(SELECT|INSERT|CREATE\s+TABLE|UPDATE|DELETE\s+FROM)\b/i.test(trimmed)) return "sql"
  if (/\b(const|let|function|=>|console\.log)\b/.test(trimmed)) return "javascript"
  return "clike"
}

export default function ProjectDetailPage() {
  const { projectKey = "" } = useParams()
  const { isAuthenticated } = useAuth()
  const [project, setProject] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [githubUrl, setGithubUrl] = useState("")
  const [demoUrl, setDemoUrl] = useState("")
  const [notes, setNotes] = useState("")
  const [markCompleted, setMarkCompleted] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState("")
  const contentRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setLoading(true)
    void getMarketplaceProjectDetail(projectKey)
      .then((res) => {
        if (res?.status && res.project) {
          setProject(res.project)
          if (res.project.submission) {
            setGithubUrl(res.project.submission.github_url || "")
            setDemoUrl(res.project.submission.live_demo_url || "")
            setNotes(res.project.submission.notes || "")
          }
        }
      })
      .finally(() => setLoading(false))
  }, [projectKey])

  useEffect(() => {
    const root = contentRef.current
    if (!root || !project?.content_html) return
    transformFaqAccordions(root)
    const pres = root.querySelectorAll("pre")
    pres.forEach((pre) => {
      let codeEl = pre.querySelector("code")
      if (!codeEl) {
        codeEl = document.createElement("code")
        codeEl.innerHTML = pre.innerHTML
        pre.textContent = ""
        pre.appendChild(codeEl)
      }
      const rawCode = (codeEl.textContent || "").replace(/\u00A0/g, " ")
      const classHint = `${pre.className || ""} ${codeEl.className || ""}`
      const lang = detectProjectCodeLang(rawCode, classHint)
      const langClass = `language-${lang}`
      codeEl.className = langClass
      pre.className = `${pre.className.replace(/\blanguage-[a-z0-9_+-]+/gi, "").trim()} ${langClass}`.trim()
      const grammar = Prism.languages[lang] || Prism.languages.clike
      if (grammar) {
        codeEl.innerHTML = Prism.highlight(rawCode, grammar, lang)
      }
      const wrapper = pre.closest(".cms-code-block, .cms-code-block-wrapper")
      const copyBtn = wrapper?.querySelector(".copy-code-btn") as HTMLButtonElement | null
      if (copyBtn && !copyBtn.dataset.bound) {
        copyBtn.dataset.bound = "1"
        copyBtn.addEventListener("click", () => {
          void navigator.clipboard.writeText(rawCode)
          const orig = copyBtn.textContent
          copyBtn.textContent = "Copied!"
          setTimeout(() => {
            copyBtn.textContent = orig || "Copy"
          }, 1500)
        })
      }
    })
  }, [project?.content_html])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isAuthenticated && !localStorage.getItem("skiltrix_access_token")) {
      window.location.assign(getGlobalSignInUrl(window.location.pathname))
      return
    }
    setSubmitting(true)
    setStatusMsg("")
    try {
      const res = await submitMarketplaceProject(projectKey, {
        github_url: githubUrl,
        live_demo_url: demoUrl,
        notes,
        mark_completed: markCompleted,
      })
      if (res?.status) {
        setProject((prev: any) => (prev ? { ...prev, submission: res.submission } : prev))
        setStatusMsg("Project submitted to your portfolio!")
      }
    } catch {
      setStatusMsg("Failed to submit project. Please verify your GitHub URL.")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-sm text-slate-500">Loading project...</div>
  }

  if (!project) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <h1 className="text-xl font-bold text-slate-900">Project not found</h1>
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm text-[#2563EB] mt-3">
          <ArrowLeft className="w-4 h-4" /> Back to Projects
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#2563EB]">
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Project Marketplace
      </Link>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-[#2563EB]">{project.category}</span>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 capitalize">{project.difficulty}</span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500"><Clock className="w-3.5 h-3.5" /> {project.estimated_hours} hours</span>
          {project.submission?.status === "completed" && (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" /> Completed
            </span>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">{project.title}</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">{project.short_description}</p>

        {((project.technologies || []).length > 0 || (project.connected_courses || []).length > 0 || project.primary_course) && (
          <div className="flex flex-wrap items-center gap-2 mt-4">
            {(project.technologies || []).map((t: any) => (
              <Link
                key={t.tech_id}
                to={t.course_url || `/courses?search=${encodeURIComponent(t.name)}`}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-[#2563EB] hover:border-blue-300 transition-colors"
                title={`Go to ${t.name} course`}
              >
                {t.name}
              </Link>
            ))}
            {project.primary_course?.url && (
              <Link
                to={project.primary_course.url}
                className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 transition-colors"
              >
                Course: {project.primary_course.title} →
              </Link>
            )}
            {(project.connected_courses || []).map((c: any) => (
              <Link
                key={c.course_id}
                to={c.url || `/courses/${c.course_id}`}
                className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 text-xs font-semibold text-[#2563EB] hover:bg-blue-100 transition-colors"
              >
                {c.name} →
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 items-start">
        <div className="min-w-0 space-y-6">
          {project.content_html && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 overflow-hidden">
              <div
                ref={contentRef}
                className="generated-content prose prose-slate dark:prose-invert max-w-none [&_.cms-code-block]:w-full [&_.cms-code-block]:max-w-full [&_.cms-code-block]:overflow-hidden [&_.cms-code-block-wrapper]:w-full [&_.cms-code-block-wrapper]:max-w-full [&_.cms-code-block-wrapper]:overflow-hidden [&_pre]:max-h-[420px] [&_pre]:w-full [&_pre]:max-w-full [&_pre]:overflow-auto [&_pre]:rounded-xl"
                dangerouslySetInnerHTML={{ __html: project.content_html }}
              />
            </div>
          )}

          {(project.implementation_steps || []).length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Step-by-Step Implementation</h2>
              <ol className="space-y-3">
                {project.implementation_steps.map((step: string, i: number) => (
                  <li key={i} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-300">
                    <span className="w-6 h-6 shrink-0 rounded-full bg-blue-50 text-[#2563EB] font-bold text-xs flex items-center justify-center">{i + 1}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {project.starter_code && (() => {
            const lang = detectProjectCodeLang(project.starter_code, `language-${project.starter_language || "text"}`)
            const grammar = Prism.languages[lang] || Prism.languages.clike
            const highlighted = grammar ? Prism.highlight(project.starter_code, grammar, lang) : project.starter_code
            return (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-3">Starter Code ({project.starter_language})</h2>
                <pre className={`p-4 rounded-xl bg-slate-950 text-slate-100 text-xs max-h-[420px] w-full overflow-auto font-mono language-${lang}`}>
                  <code className={`language-${lang}`} dangerouslySetInnerHTML={{ __html: highlighted }} />
                </pre>
              </div>
            )
          })()}

          {project.expected_output && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Expected Output</h2>
              <pre className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 text-xs text-slate-800 dark:text-slate-200 overflow-x-auto font-mono">{project.expected_output}</pre>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FolderGit2 className="w-4 h-4 text-[#2563EB]" /> Submit Your Project
            </h2>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">GitHub Repository URL *</label>
              <input
                type="url"
                required
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Live Demo URL (optional)</label>
              <input
                type="url"
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Implementation Notes</label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={markCompleted} onChange={(e) => setMarkCompleted(e.target.checked)} />
              Mark project as completed
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-semibold py-2.5 rounded-xl cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? "Submitting..." : "Submit Project"}</span>
            </button>
            {statusMsg && <p className="text-xs text-emerald-600 font-medium">{statusMsg}</p>}
          </form>

          {project.demo_url && (
            <a
              href={project.demo_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:border-blue-400"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Project Demo
            </a>
          )}
        </div>
      </div>
    </div>
  )
}
