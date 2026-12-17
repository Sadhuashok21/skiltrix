import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { FolderGit2, Search, Clock, ArrowRight, CheckCircle2, Code2 } from "lucide-react"
import { getMarketplaceProjects, getEcoTechnologies } from "../api/ecosystem"

export default function ProjectsMarketplace() {
  const [projects, setProjects] = useState<any[]>([])
  const [categories, setCategories] = useState<string[]>(["All"])
  const [technologies, setTechnologies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [category, setCategory] = useState("All")
  const [difficulty, setDifficulty] = useState("All")
  const [tech, setTech] = useState("")
  const [freeFilter, setFreeFilter] = useState("")
  const [search, setSearch] = useState("")

  useEffect(() => {
    void getEcoTechnologies()
      .then((res) => setTechnologies(res?.technologies || []))
      .catch(() => {})
  }, [])

  useEffect(() => {
    setLoading(true)
    void getMarketplaceProjects({
      category: category !== "All" ? category : undefined,
      difficulty: difficulty !== "All" ? difficulty.toLowerCase() : undefined,
      technology: tech || undefined,
      free: freeFilter || undefined,
      q: search || undefined,
    })
      .then((res) => {
        setProjects(res?.projects || [])
        if (Array.isArray(res?.categories)) {
          setCategories(["All", ...res.categories])
        }
      })
      .catch(() => setProjects([]))
      .finally(() => setLoading(false))
  }, [category, difficulty, tech, freeFilter, search])

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-1.5">
            <FolderGit2 className="w-4 h-4" />
            <span>Independent Project Marketplace</span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Build Real-World Projects
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
            Apply what you learn in courses with guided capstone projects, starter code, step-by-step architecture, and GitHub portfolio submissions.
          </p>
        </div>
        <Link
          to="/codelab"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-400"
        >
          <Code2 className="w-4 h-4 text-[#2563EB]" />
          <span>Open CodeLab IDE Sandbox</span>
        </Link>
      </div>

      {/* Category Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              category === cat
                ? "bg-[#2563EB] text-white"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-7">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500"
          />
        </div>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="All">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
        <select
          value={tech}
          onChange={(e) => setTech(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="">All Technologies</option>
          {technologies.map((t) => (
            <option key={t.tech_id} value={t.slug}>{t.name}</option>
          ))}
        </select>
        <select
          value={freeFilter}
          onChange={(e) => setFreeFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <option value="">Free &amp; Premium</option>
          <option value="free">Free Only</option>
          <option value="premium">Premium Only</option>
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <FolderGit2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No projects match your filters</h2>
          <p className="text-sm text-slate-500 mt-1">Try clearing filters or ask an administrator to publish projects in this category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p) => (
            <Link
              key={p.project_id}
              to={`/projects/${p.slug || p.project_id}`}
              className="group flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs hover:shadow-md hover:border-blue-400 transition-all"
            >
              <div className="aspect-video bg-slate-100 dark:bg-slate-800 relative overflow-hidden">
                {p.cover_image ? (
                  <img src={p.cover_image} alt={p.title} className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
                    <FolderGit2 className="w-10 h-10 text-[#2563EB] opacity-75" />
                  </div>
                )}
                <span className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white/95 dark:bg-slate-950/85 text-slate-800 dark:text-slate-100 shadow-xs capitalize">
                  {p.difficulty}
                </span>
                <span className={`absolute top-3 right-3 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${p.is_free ? "bg-emerald-600 text-white" : "bg-amber-500 text-white"}`}>
                  {p.is_free ? "Free" : `₹${p.price}`}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-[11px] font-semibold text-[#2563EB] uppercase tracking-wide">{p.category}</div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#2563EB] mt-1 line-clamp-2">{p.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 line-clamp-2">{p.short_description}</p>
                  {(p.technologies || []).length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {p.technologies.slice(0, 4).map((t: any) => (
                        <span key={t.tech_id} className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                          {t.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {p.estimated_hours}h</span>
                  {p.submission?.status === "completed" ? (
                    <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold"><CheckCircle2 className="w-3.5 h-3.5" /> Completed</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[#2563EB] font-semibold">Build Project <ArrowRight className="w-3.5 h-3.5" /></span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
