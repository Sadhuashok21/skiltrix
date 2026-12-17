import { Link } from "react-router-dom"
import { Award, ArrowRight, CheckCircle2 } from "lucide-react"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { getGlobalSignInUrl } from "../api/auth"
import { useAuth } from "../auth"

export default function CertificatesPage() {
  const { enrollments } = useSkiltrixData()
  const { isAuthenticated } = useAuth()
  const isSignedIn = isAuthenticated || Boolean(localStorage.getItem("skiltrix_access_token"))
  const completed = enrollments.filter((e) => (e.progress_percent || 0) >= 100)

  if (!isSignedIn) {
    return (
      <main className="min-h-[60vh] grid place-items-center px-4 py-12">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Award className="w-10 h-10 text-[#2563EB] mx-auto mb-3" />
          <h1 className="text-xl font-bold text-slate-900">Sign in to view your certificates</h1>
          <p className="mt-2 text-sm text-slate-600">Complete courses and tracks to earn verified SkilTrix certificates.</p>
          <a href={getGlobalSignInUrl("/certificates")} className="mt-5 inline-flex rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            Sign in
          </a>
        </section>
      </main>
    )
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-1.5">
          <Award className="w-4 h-4" />
          <span>Verified Credentials</span>
        </div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">My Certificates</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Certificates earned from completed SkilTrix courses and tutorial tracks.
        </p>
      </div>

      {completed.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center">
          <Award className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">No certificates earned yet</h2>
          <p className="text-sm text-slate-500 mt-1 mb-5">Complete any course 100% to unlock your certificate and next-step learning recommendations.</p>
          <Link to="/courses" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-semibold">
            Explore Courses <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {completed.map((enr) => (
            <div key={enr.course.course_id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-4 shadow-xs">
              <div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 mb-2">
                  <CheckCircle2 className="w-4 h-4" /> Completed 100%
                </span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">{enr.course.name}</h2>
              </div>
              <Link to={`/courses/${enr.course.course_id}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                View Course &amp; Next Steps <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
