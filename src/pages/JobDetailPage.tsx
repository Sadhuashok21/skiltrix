import { useEffect, useMemo, useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  MapPin,
  Sparkles,
} from "lucide-react"
import { getInternshipPrograms, type ApiInternship } from "../api/internships"
import { useSkiltrixData } from "../context/SkilTrixDataContext"
import { slugifySeo } from "../utils/seo"
import { useDocumentTitle } from "../hooks/useDocumentTitle"

export function buildJobSeoPath(job: ApiInternship): string {
  const company = slugifySeo(job.company_name || job.company?.name || "company")
  const title = slugifySeo(job.name || "role")
  const parts = [company, title, job.internship_id].filter(Boolean)
  return `/jobs-internships/${parts.join("-")}`
}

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

function getCompanyName(item: ApiInternship): string {
  return (item.company_name || item.company?.name || "Partner Company").trim()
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

function splitLines(text?: string): string[] {
  if (!text) return []
  return text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
}

export default function JobDetailPage() {
  const { jobSlug = "" } = useParams()
  const { internships: ctxInternships } = useSkiltrixData()
  const [liveJobs, setLiveJobs] = useState<ApiInternship[] | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    void getInternshipPrograms()
      .then((rows) => {
        if (active && Array.isArray(rows)) {
          setLiveJobs(rows)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [jobSlug])

  const jobs = liveJobs ?? ctxInternships

  const job = useMemo(() => {
    const clean = jobSlug.toLowerCase().trim()
    return (
      jobs.find((j) => clean.endsWith(j.internship_id.toLowerCase())) ||
      jobs.find((j) => buildJobSeoPath(j).toLowerCase().endsWith(`/${clean}`)) ||
      null
    )
  }, [jobs, jobSlug])

  useDocumentTitle(
    job
      ? `${job.name} at ${getCompanyName(job)} | Jobs & Internships | SkilTrix`
      : "Job Details | SkilTrix"
  )

  if (loading && !job) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-14 text-sm text-slate-500">
        Loading job details...
      </div>
    )
  }

  if (!job) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <Briefcase className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Job or internship not found</h1>
        <Link
          to="/jobs-internships"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] mt-3 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Jobs &amp; Internships
        </Link>
      </div>
    )
  }

  const compName = getCompanyName(job)
  const compImg = getCompanyImage(job)
  const roleLabel =
    job.role_type === "fresher"
      ? "Fresher"
      : job.role_type === "full_time"
      ? "Full-Time Job"
      : "Internship"

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-500">
        <Link to="/" className="hover:text-[#2563EB]">Home</Link>
        <span>/</span>
        <Link to="/jobs-internships" className="hover:text-[#2563EB]">Jobs &amp; Internships</Link>
        <span>/</span>
        <span className="text-slate-700 dark:text-slate-300 truncate">{compName} — {job.name}</span>
      </nav>

      {/* Main Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="flex items-start gap-4">
            {compImg ? (
              <img
                src={compImg}
                alt={compName}
                className="w-14 h-14 rounded-2xl object-contain border border-slate-200 dark:border-slate-700 bg-white p-1.5 shrink-0"
                onError={(e) => {
                  e.currentTarget.style.display = "none"
                }}
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 flex items-center justify-center text-[#2563EB] shrink-0">
                <Building2 className="w-7 h-7" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                  <Building2 className="w-4 h-4" />
                  {compName}
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/60 text-[#2563EB]">
                  {roleLabel}
                </span>
                {job.eligibility && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-300">
                    <GraduationCap className="w-3.5 h-3.5" />
                    {job.eligibility}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
                {job.name}
              </h1>
            </div>
          </div>

          <a
            href={job.apply_link && job.apply_link !== "#" ? job.apply_link : "#"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-bold transition-colors shrink-0"
          >
            <span>Apply Now</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>

        {/* Key Details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Package</div>
            <div className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
              {formatPackage(job)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Location</div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5 inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              {job.location || "Remote"}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Work Mode</div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 capitalize mt-0.5">
              {job.type || "remote"}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-800">
            <div className="text-[11px] font-semibold uppercase text-slate-400">Deadline</div>
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5 inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              {job.deadline || "Open"}
            </div>
          </div>
        </div>

        {/* Skills */}
        {Array.isArray(job.skills) && job.skills.length > 0 && (
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Skills Required
            </h2>
            <div className="flex flex-wrap gap-2">
              {job.skills.map((sk, idx) => (
                <span
                  key={idx}
                  className="px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-xs font-semibold text-[#2563EB]"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Company Details */}
        {job.company?.description && (
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
              About {compName}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {job.company.description}
            </p>
          </div>
        )}

        {/* Job Description */}
        {job.description && (
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">
              Job Description &amp; Responsibilities
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {job.description}
            </p>
          </div>
        )}

        {/* Basic Qualities */}
        {splitLines(job.basic_qualities).length > 0 && (
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Basic Qualities</span>
            </h2>
            <ul className="space-y-1.5">
              {splitLines(job.basic_qualities).map((line, i) => (
                <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <span className="text-emerald-600 font-bold">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Preferred Qualities */}
        {splitLines(job.preferred_qualities).length > 0 && (
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#2563EB]" />
              <span>Preferred Qualities</span>
            </h2>
            <ul className="space-y-1.5">
              {splitLines(job.preferred_qualities).map((line, i) => (
                <li key={i} className="text-sm text-slate-600 dark:text-slate-300 flex items-start gap-2">
                  <span className="text-[#2563EB] font-bold">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <Link
            to="/jobs-internships"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#2563EB]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Jobs &amp; Internships
          </Link>
          <a
            href={job.apply_link && job.apply_link !== "#" ? job.apply_link : "#"}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-bold transition-colors"
          >
            <span>Apply Now</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  )
}
