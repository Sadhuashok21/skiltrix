import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Search,
} from "lucide-react"
import { useSkiltrixData } from "../context/SkilTrixDataContext"
import { getInternshipPrograms, type ApiInternship } from "../api/internships"
import { useDocumentTitle } from "../hooks/useDocumentTitle"
import { buildJobSeoPath } from "./JobDetailPage"

type JobFilter = "all" | "10k_30k" | "30k_40k" | "100k" | "interns" | "fresher" | "degree_students"

const FILTER_TABS: { key: JobFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "10k_30k", label: "10k - 30k Salary" },
  { key: "30k_40k", label: "30k - 40k Salary" },
  { key: "100k", label: "100k+ Salary" },
  { key: "interns", label: "Interns" },
  { key: "fresher", label: "Fresher" },
  { key: "degree_students", label: "Degree Students" },
]

function formatPackage(item: ApiInternship): string {
  const pkg = (item.salary_package || "").trim()
  if (pkg) {
    if (/^\d+(?:\.\d+)?$/.test(pkg)) {
      return `₹${Number(pkg).toLocaleString("en-IN")} / mo`
    }
    return pkg
  }
  const num = Number(item.price || 0)
  if (num > 0) {
    return `₹${num.toLocaleString("en-IN")} / mo`
  }
  return item.is_paid ? "Paid Stipend" : "Unpaid / Training"
}

function getCompanyImage(item: ApiInternship): string {
  return (
    item.company_image_url ||
    item.company_image ||
    (item.company as { image_url?: string } | undefined)?.image_url ||
    item.company?.image ||
    ""
  ).trim()
}

function getCompanyName(item: ApiInternship): string {
  return (item.company_name || item.company?.name || "Partner Company").trim()
}

function splitLines(text?: string): string[] {
  if (!text) return []
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function parseNumericSalary(item: ApiInternship): number {
  const raw = Number(item.price || 0)
  if (raw > 0) return raw
  const pkg = String(item.salary_package || "").trim().toLowerCase()
  if (!pkg) return 0
  const m = pkg.match(/(\d+(?:\.\d+)?)/)
  if (!m) return 0
  let val = parseFloat(m[1])
  if (pkg.includes("lpa")) return (val * 100000) / 12
  if (pkg.includes("k") && val < 1000) val *= 1000
  return val
}

export default function Internships() {
  useDocumentTitle("Jobs & Internships | SkilTrix")
  const { internships: ctxInternships } = useSkiltrixData()
  const [liveInternships, setLiveInternships] = useState<ApiInternship[] | null>(null)
  const [activeFilter, setActiveFilter] = useState<JobFilter>("all")
  const [search, setSearch] = useState("")

  useEffect(() => {
    let active = true
    void getInternshipPrograms()
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setLiveInternships(rows)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const internships = liveInternships ?? ctxInternships

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (internships || []).filter((item) => {
      const salary = parseNumericSalary(item)
      const role = String(item.role_type || "internship").toLowerCase()

      if (activeFilter === "10k_30k" && !(salary >= 10000 && salary <= 30000)) return false
      if (activeFilter === "30k_40k" && !(salary > 30000 && salary <= 40000)) return false
      if (activeFilter === "100k" && !(salary >= 100000)) return false
      if (activeFilter === "interns" && role !== "internship") return false
      if (activeFilter === "fresher" && role !== "fresher") return false
      if (activeFilter === "degree_students") {
        const elig = String(item.eligibility || "").toLowerCase()
        if (!elig.includes("degree") && !elig.includes("student") && !elig.includes("graduate")) return false
      }

      if (!q) return true
      const skillsText = Array.isArray(item.skills) ? item.skills.join(" ") : ""
      const hay = `${item.name} ${getCompanyName(item)} ${item.location} ${item.eligibility || ""} ${skillsText}`.toLowerCase()
      return hay.includes(q)
    })
  }, [internships, activeFilter, search])

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-1">
            <Briefcase className="w-4 h-4" />
            <span>Careers Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            Jobs &amp; Internships
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Browse active roles by salary range, experience level, skills, and location. Click any role to view full company details and apply.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, company, skills, location..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-slate-100 outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Salary & Role Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6">
        {FILTER_TABS.map((tab) => {
          const active = activeFilter === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? "bg-[#2563EB] text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Portal Grid: Skills, Package, Company, Deadline, Location */}
      {filteredJobs.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <Briefcase className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No jobs or internships match your filter</h2>
          <p className="text-sm text-slate-500 mt-1">Try selecting another salary tier or clearing your search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredJobs.map((job) => {
            const compName = getCompanyName(job)
            const compImg = getCompanyImage(job)
            const pkg = formatPackage(job)
            const skillsList = Array.isArray(job.skills) ? job.skills : []
            const basicList = splitLines(job.basic_qualities)
            const roleLabel =
              job.role_type === "fresher"
                ? "Fresher"
                : job.role_type === "full_time"
                ? "Full-Time"
                : "Intern"

            return (
              <Link
                key={job.internship_id}
                to={buildJobSeoPath(job)}
                className="group rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md hover:border-[#2563EB] transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {compImg ? (
                        <img
                          src={compImg}
                          alt={compName}
                          className="w-10 h-10 rounded-xl object-contain border border-slate-200 dark:border-slate-700 bg-white p-1 shrink-0"
                          onError={(e) => {
                            e.currentTarget.style.display = "none"
                          }}
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 flex items-center justify-center text-[#2563EB] shrink-0">
                          <Building2 className="w-5 h-5" />
                        </div>
                      )}
                      <span className="text-xs font-semibold text-[#2563EB] truncate">
                        {compName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-[#2563EB]">
                        {roleLabel}
                      </span>
                      {job.type && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium capitalize bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          {job.type}
                        </span>
                      )}
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-[#2563EB] line-clamp-2">
                    {job.name}
                  </h3>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <span className="uppercase tracking-wide text-[10px] text-slate-400">Package:</span>
                      <span className="text-sm font-bold text-slate-900 dark:text-white">{pkg}</span>
                    </span>
                    {job.eligibility && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-xs font-semibold text-amber-800 dark:text-amber-300">
                        <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                        {job.eligibility}
                      </span>
                    )}
                  </div>

                  {skillsList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {skillsList.slice(0, 5).map((sk, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-300"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}

                  {basicList.length > 0 && (
                    <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3 space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        Basic Qualities
                      </div>
                      <ul className="space-y-1">
                        {basicList.slice(0, 3).map((q, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-1.5 text-xs text-slate-700 dark:text-slate-300"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                            <span className="line-clamp-1">{q.replace(/^[-•*]\s*/, "")}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      {job.location || job.type || "Remote"}
                    </span>
                    {job.deadline && (
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Calendar className="w-3.5 h-3.5 shrink-0" />
                        {job.deadline}
                      </span>
                    )}
                  </div>
                  <span className="font-semibold text-[#2563EB] shrink-0">Details →</span>
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
