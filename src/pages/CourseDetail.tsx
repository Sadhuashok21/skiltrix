import { useEffect, useState } from "react"
import { Link, useParams, useNavigate } from "react-router-dom"
import { BookOpen, Check, Clock, Lock, Play, UserRound, ShieldCheck, CreditCard, Sparkles, AlertCircle } from "lucide-react"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { enrollCourse, verifyEnrollmentPayment, cancelEnrollmentPayment } from "../api/courses"
import { getCourseEcosystemMeta } from "../api/ecosystem"
import { getGlobalSignInUrl } from "../api/auth"
import { getStImageUrl } from "../utils/cdn"
import { renderInlineMarkdown } from "../utils/markdownRenderer"
import { recordWatchHistory } from "../utils/learningStore"

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, any>) => { open: () => void; on: (event: string, callback: (event: any) => void) => void }
  }
}

export default function CourseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { courses, enrollments, videos, refresh, loading } = useSkiltrixData()
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")
  const [enrolling, setEnrolling] = useState(false)
  const [ecoMeta, setEcoMeta] = useState<any | null>(null)
  const course = courses.find((item) => item.course_id === id)
  const enrollment = enrollments.find((item) => item.course.course_id === id)

  useEffect(() => {
    if (!course?.course_id) return
    void getCourseEcosystemMeta(course.course_id)
      .then((res) => {
        if (res?.status && res.meta) setEcoMeta(res.meta)
      })
      .catch(() => {})
  }, [course?.course_id])

  useEffect(() => {
    if (!course?.course_id) return
    recordWatchHistory({
      key: `course:${course.course_id}`,
      kind: "course",
      id: course.course_id,
      title: course.name,
      subtitle: `${course.instructor_name || "SkilTrix Faculty"} • ${course.type || "Course"}`,
      to: `/courses/${course.course_id}`,
      thumb: course.image,
    })
  }, [course?.course_id, course?.name, course?.instructor_name, course?.type, course?.image])

  // Assigned videos fallback if explicit course modules are not defined
  const assignedVideos = (course as any)?.videos?.length
    ? (course as any).videos
    : videos.filter(
        (v) => v.course === id || v.course === course?.course_id
      )

  const hasModuleLessons = (course?.modules ?? []).some((m) => m.lessons?.length > 0)
  const displayModules = hasModuleLessons
    ? course!.modules
    : assignedVideos.length > 0
    ? [
        {
          module_id: `mod_${course?.course_id || id}_videos`,
          title: "Course Curriculum & Video Lessons",
          description: `Video lectures and walkthroughs for ${course?.name || "this course"}`,
          order: 1,
          lessons: assignedVideos.map((v: any, idx: number) => {
            const sec = v.duration_seconds || 0
            const durMin = sec > 0 ? Math.max(1, Math.round(sec / 60)) : (v.duration_minutes || 2)
            return {
              lesson_id: v.video_id,
              title: v.title,
              lesson_type: "video",
              duration_seconds: sec,
              duration_minutes: durMin,
              duration: v.duration || (sec > 0 ? `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` : `${durMin} min`),
              is_free_preview: !course?.is_paid,
              order: idx + 1,
              video_url: v.video_url,
            }
          }),
        },
      ]
    : (course?.modules ?? [])

  const lessons = displayModules.flatMap((module) => module.lessons ?? [])

  const enroll = async () => {
    if (!course) return
    const token = localStorage.getItem("skiltrix_access_token") || localStorage.getItem("access_token")
    const userId = localStorage.getItem("user_id")
    if (!token && !userId) {
      window.location.assign(getGlobalSignInUrl(`/courses/${course.course_id}`))
      return
    }

    setEnrolling(true)
    setError("")
    setSuccessMessage("")

    try {
      const res = await enrollCourse(course.course_id)

      // Free course or already enrolled
      if (!res.requires_payment) {
        setSuccessMessage(res.message || "Enrolled successfully!")
        refresh()
        setEnrolling(false)
        return
      }

      // Paid course -> Launch Razorpay Account Checkout Modal
      const scriptUrl = "https://checkout.razorpay.com/v1/checkout.js"
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script")
          script.src = scriptUrl
          script.async = true
          script.onload = () => resolve()
          script.onerror = () => reject(new Error("Razorpay Checkout script could not be loaded."))
          document.body.appendChild(script)
        })
      }
      if (!window.Razorpay) throw new Error("Razorpay Checkout is unavailable.")

      const checkout = new window.Razorpay({
        key: res.key_id,
        amount: res.amount_paise,
        currency: res.currency || "INR",
        name: "SkilTrix",
        description: `Enrollment in ${course.name}`,
        image: "https://cdn.ascentracoresolutions.com/skiltrix_logo.png",
        order_id: res.order_id,
        prefill: {
          name: res.user_name || "",
          email: res.user_email || "",
        },
        theme: {
          color: "#4f46e5",
        },
        handler: async (paymentResult: any) => {
          try {
            setEnrolling(true)
            const verified = await verifyEnrollmentPayment({
              razorpay_order_id: paymentResult.razorpay_order_id || res.order_id!,
              razorpay_payment_id: paymentResult.razorpay_payment_id,
              razorpay_signature: paymentResult.razorpay_signature,
              course_id: course.course_id,
            })
            setSuccessMessage(verified.message || `Payment verified! You are now enrolled in ${course.name}.`)
            refresh()
          } catch (verErr: any) {
            setError(verErr?.response?.data?.message || "Payment processed. Confirming enrollment with server…")
            refresh()
          } finally {
            setEnrolling(false)
          }
        },
        modal: {
          ondismiss: () => {
            if (res.order_id) {
              cancelEnrollmentPayment(res.order_id).catch(() => undefined)
            }
            setEnrolling(false)
          },
        },
      })

      checkout.open()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not initiate enrollment.")
      setEnrolling(false)
    }
  }

  if (!course) {
    if (loading) return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">Loading course…</div>
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-500">Course not found or not available yet.</div>
  }

  const isPaid = Boolean(course.is_paid && course.price > 0)
  const comparePrice = Number(course.compare_price) || 0
  const discountPercent =
    (Number(course.discount_percent) || 0) > 0
      ? Number(course.discount_percent)
      : isPaid && comparePrice > course.price
        ? Math.round(((comparePrice - course.price) / comparePrice) * 100)
        : 0

  return (
    <main className="max-w-[1200px] mx-auto px-4 lg:px-8 py-8">
      <nav className="flex items-center gap-2 text-xs text-slate-400 mb-6">
        <Link to="/" className="hover:text-indigo-600">Home</Link><span>/</span>
        <Link to="/courses" className="hover:text-indigo-600">Courses</Link><span>/</span>
        <span className="text-slate-700">{course.name}</span>
      </nav>

      {successMessage && (
        <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="font-medium text-sm">{successMessage}</span>
        </div>
      )}

      <section className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">
        <div>
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 overflow-hidden shadow-xs">
            {getStImageUrl(course.image) && <img src={getStImageUrl(course.image)} alt={course.name} className="w-full h-64 object-cover" />}
            <div className="p-6 md:p-8">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs uppercase tracking-widest text-[#1E40AF] dark:text-blue-300 font-bold bg-[#EFF6FF] dark:bg-blue-950/60 px-2.5 py-1 rounded-full">{course.type || "Course"}</span>
                {isPaid ? (
                  <span className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 rounded-full border border-amber-200/60 dark:border-amber-800/50 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-600 dark:text-amber-400" /> Premium Course
                  </span>
                ) : (
                  <span className="text-xs font-bold text-[#1E40AF] dark:text-blue-300 bg-[#EFF6FF] dark:bg-blue-950/50 px-2.5 py-1 rounded-full border border-[#2563EB]/30">Free Access</span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124] dark:text-white mb-4" style={{ fontFamily: "var(--font-interface)" }}>{course.name}</h1>
              {course.modules?.some((module) => module.description) && (
                <p className="text-[#606060] dark:text-slate-300 leading-relaxed">{renderInlineMarkdown(course.modules.map((module) => module.description).filter(Boolean).join(" "))}</p>
              )}
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#606060] dark:text-slate-400 mt-6 pt-6 border-t border-[#E5E7EB] dark:border-slate-800">
                <span className="inline-flex items-center gap-2"><BookOpen className="w-4 h-4 text-[#2563EB]" />{lessons.length} lessons</span>
                <span className="inline-flex items-center gap-2"><Clock className="w-4 h-4 text-[#2563EB]" />{Math.round(lessons.reduce((seconds, lesson: any) => seconds + (lesson.duration_seconds || (lesson.duration_minutes ? lesson.duration_minutes * 60 : 0)), 0) / 60)} minutes</span>
                {course.instructor_name && <span className="inline-flex items-center gap-2"><UserRound className="w-4 h-4 text-[#2563EB]" />{course.instructor_name}</span>}
              </div>
            </div>
          </div>

          <section className="mt-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#202124] dark:text-white">Course Syllabus &amp; Modules</h2>
              <span className="text-xs text-[#606060] dark:text-slate-400 font-medium">{displayModules.length} modules &bull; {lessons.length} lessons</span>
            </div>
            {displayModules.length ? (
              <div className="space-y-4">
                {displayModules.map((module, mIdx) => (
                  <article key={module.module_id} className="bg-white dark:bg-slate-900 rounded-xl border border-[#E5E7EB] dark:border-slate-800 overflow-hidden shadow-xs">
                    <div className="p-4 bg-[#F5F5F5]/70 dark:bg-slate-800/50 border-b border-[#E5E7EB] dark:border-slate-800">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-semibold text-[#202124] dark:text-white text-sm">
                          <span className="text-[#2563EB] mr-2 font-mono">Module {mIdx + 1}:</span>
                          {module.title}
                        </h3>
                        <span className="text-xs text-[#606060] dark:text-slate-400 font-medium">{module.lessons?.length ?? 0} lessons</span>
                      </div>
                      {module.description && <p className="text-xs text-[#606060] dark:text-slate-400 mt-1">{renderInlineMarkdown(module.description)}</p>}
                    </div>
                    {module.lessons?.length ? (
                      <ul className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                        {module.lessons.map((lesson: any) => {
                          const canAccess = enrollment || lesson.is_free_preview || !isPaid
                          return (
                            <li
                              key={lesson.lesson_id}
                              onClick={() => {
                                if (canAccess) {
                                  navigate(`/videos?video_id=${lesson.lesson_id}`)
                                } else {
                                  setError("Enroll and complete payment to unlock full course videos.")
                                }
                              }}
                              className={`px-4 py-3 flex items-center gap-3 text-sm transition-colors ${
                                canAccess
                                  ? "cursor-pointer hover:bg-[#EFF6FF]/60 dark:hover:bg-blue-950/30 group"
                                  : "opacity-80"
                              }`}
                            >
                              {canAccess ? (
                                <Play className="w-4 h-4 text-[#2563EB] shrink-0 group-hover:scale-110 transition-transform" />
                              ) : (
                                <Lock className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <span className={`flex-1 ${canAccess ? "text-[#202124] dark:text-slate-200 font-medium group-hover:text-[#2563EB]" : "text-slate-500"}`}>{lesson.title}</span>
                              {lesson.duration ? (
                                <span className="text-xs text-[#606060] dark:text-slate-400 font-mono font-medium">{lesson.duration}</span>
                              ) : lesson.duration_minutes > 0 ? (
                                <span className="text-xs text-[#606060] dark:text-slate-400">{lesson.duration_minutes} min</span>
                              ) : null}
                              {lesson.is_free_preview && !enrollment && isPaid && (
                                <span className="text-[10px] uppercase tracking-wide bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E40AF] dark:text-blue-300 font-semibold px-2 py-0.5 rounded">Preview</span>
                              )}
                              {!canAccess && (
                                <span className="text-[10px] text-slate-400 font-medium">Locked</span>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <p className="p-4 text-sm text-[#606060] dark:text-slate-400">No lessons published in this module.</p>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-dashed border-[#E5E7EB] dark:border-slate-700 rounded-xl p-8 text-center text-[#606060] dark:text-slate-400">Course modules have not been published yet.</div>
            )}
          </section>

          {/* Ecosystem Connections & Next-Step Recommendations */}
          {ecoMeta && (
            (ecoMeta.technologies?.length > 0 ||
              ecoMeta.prerequisites?.length > 0 ||
              ecoMeta.learning_paths?.length > 0 ||
              ecoMeta.projects?.length > 0 ||
              ecoMeta.recommended_next_courses?.length > 0) && (
              <section className="rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
                {(enrollment?.progress_percent || 0) >= 100 && ecoMeta.recommended_next_courses?.length > 0 && (
                  <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 space-y-2">
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      Congratulations! You completed {course.name}.
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Ready for the next step? Continue with {ecoMeta.recommended_next_courses[0].name} or build a related project.
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Link
                        to={`/courses/${ecoMeta.recommended_next_courses[0].course_id}`}
                        className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold"
                      >
                        Start {ecoMeta.recommended_next_courses[0].name}
                      </Link>
                      {ecoMeta.projects?.[0] && (
                        <Link
                          to={`/projects/${ecoMeta.projects[0].slug}`}
                          className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold"
                        >
                          View Related Projects
                        </Link>
                      )}
                    </div>
                  </div>
                )}

                {ecoMeta.technologies?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Technologies Covered</h3>
                    <div className="flex flex-wrap gap-2">
                      {ecoMeta.technologies.map((t: any) => (
                        <span key={t.tech_id} className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200">
                          {t.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {ecoMeta.projects?.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">What You Can Build</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {ecoMeta.projects.map((pr: any) => (
                        <Link key={pr.project_id} to={`/projects/${pr.slug}`} className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-blue-400 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200">
                          <span>{pr.title}</span>
                          <span className="text-[#2563EB] capitalize">{pr.difficulty}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )
          )}
        </div>

        {/* Enrollment & Checkout Aside Card */}
        <aside className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-6 lg:sticky lg:top-20 shadow-xs">
          <div className="border-b border-[#E5E7EB] dark:border-slate-800 pb-4 mb-4">
            <span className="text-xs text-[#606060] dark:text-slate-400 uppercase tracking-wider font-semibold">Course Access</span>
            <div className="mt-1 flex items-baseline flex-wrap gap-2">
              <h2 className="font-extrabold text-[#202124] dark:text-white text-3xl">
                {isPaid ? `₹${course.price.toLocaleString("en-IN")}` : "Free"}
              </h2>
              {isPaid && comparePrice > course.price && (
                <span className="text-base text-slate-400 line-through font-semibold">
                  ₹{comparePrice.toLocaleString("en-IN")}
                </span>
              )}
              {isPaid && discountPercent > 0 && (
                <span className="text-xs text-blue-700 font-bold bg-emerald-100 px-2 py-0.5 rounded-full">
                  {Math.round(discountPercent)}% OFF
                </span>
              )}
              {isPaid && (
                <span className="text-xs text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded">
                  One-time payment
                </span>
              )}
            </div>
            {isPaid && comparePrice > course.price && (
              <p className="text-xs text-emerald-600 font-medium mt-1">
                You save ₹{(comparePrice - course.price).toLocaleString("en-IN")}
              </p>
            )}
            <p className="text-xs text-slate-500 mt-1">
              {isPaid ? "Lifetime full access · Certificate upon completion" : "Free access for all registered SkilTrix students"}
            </p>
          </div>

          <div className="space-y-2 text-xs text-slate-600 mb-5">
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Full curriculum: {lessons.length} video lessons</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Interactive coding practice &amp; quizzes</span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Accessible on mobile and desktop</span>
            </div>
          </div>

          <div>
            {enrollment ? (
              <div className="w-full inline-flex items-center justify-center gap-2 bg-emerald-50 border border-emerald-200 text-blue-700 font-semibold py-3.5 rounded-xl text-sm">
                <Check className="w-4 h-4" /> Enrolled &bull; {enrollment.progress_percent}% completed
              </div>
            ) : (
              <button
                onClick={() => void enroll()}
                disabled={enrolling}
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-bold py-3.5 rounded-xl transition-all shadow-md hover:shadow-indigo-500/25 flex items-center justify-center gap-2 text-sm"
              >
                {enrolling ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing Enrollment…</span>
                  </>
                ) : isPaid ? (
                  <>
                    <CreditCard className="w-4 h-4" />
                    <span>Pay ₹{course.price.toLocaleString("en-IN")} &amp; Enroll Now</span>
                  </>
                ) : (
                  <span>Enroll in Free Course</span>
                )}
              </button>
            )}
          </div>

          {error && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {isPaid && !enrollment && (
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px] justify-center mb-2">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                <span>100% Secure Checkout powered by <strong>Razorpay</strong></span>
              </div>
              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-400 uppercase font-semibold">
                <span className="bg-slate-100 px-1.5 py-0.5 rounded">UPI</span>
                <span className="bg-slate-100 px-1.5 py-0.5 rounded">Cards</span>
                <span className="bg-slate-100 px-1.5 py-0.5 rounded">NetBanking</span>
                <span className="bg-slate-100 px-1.5 py-0.5 rounded">Wallets</span>
              </div>
            </div>
          )}
        </aside>
      </section>
    </main>
  )
}
