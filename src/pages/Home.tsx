import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  PlaySquare,
  BookOpen,
  Code2,
  Map as MapIcon,
  Briefcase,
  Terminal,
  ArrowRight,
  Flame,
  Sparkles,
  Award,
  CheckCircle2,
  Building2,
  Calendar,
  GraduationCap,
  MapPin,
} from "lucide-react"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { useAuth } from "../auth"
import { VideoMediaCard, CourseMediaCard, MediaCardSkeleton } from "../components/MediaCard"
import { getAllRoadmapsWithLocalProgress } from "../data/roadmapData"
import { useDocumentTitle } from "../hooks/useDocumentTitle"
import { getEcoTechnologies } from "../api/ecosystem"
import { buildJobSeoPath } from "./JobDetailPage"

function matchesCategory(textParts: (string | undefined)[], category: string): boolean {
  if (category === "All") return true
  const haystack = textParts.filter(Boolean).join(" ").toLowerCase()
  const cat = category.toLowerCase()
  if (cat === "programming") {
    return /python|java|c\+\+|javascript|code|program|backend|frontend|sql|php|rust|go|abap|django/.test(haystack)
  }
  if (cat === "web development") {
    return /web|html|css|javascript|react|node|django|php|frontend|fullstack/.test(haystack)
  }
  if (cat === "android development") {
    return /android|kotlin|mobile|flutter|app/.test(haystack)
  }
  if (cat === "ai & machine learning") {
    return /ai|ml|machine learning|deep learning|data science|neural|llm/.test(haystack)
  }
  if (cat === "dsa") {
    return /dsa|data structure|algorithm|tree|graph|dp|leetcode|array|linked list/.test(haystack)
  }
  if (cat === "database") {
    return /sql|mysql|postgres|database|dbms|mongo/.test(haystack)
  }
  if (cat === "cloud computing") {
    return /cloud|aws|azure|docker|kubernetes|devops/.test(haystack)
  }
  if (cat === "interview preparation") {
    return /interview|placement|aptitude|coding round|system design/.test(haystack)
  }
  return haystack.includes(cat)
}

export default function Home() {
  useDocumentTitle("SkilTrix — Learn Programming, Video Courses & Coding Practice")

  const { courses, videos, enrollments, problems, internships, profile, loading } = useSkiltrixData()
  const { user: authUser, isAuthenticated } = useAuth()
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [ecoTechNames, setEcoTechNames] = useState<string[]>([])
  const [cmsCategories, setCmsCategories] = useState<string[]>([])

  useEffect(() => {
    let mounted = true
    void getEcoTechnologies()
      .then((res) => {
        if (!mounted) return
        const names = (res?.technologies || [])
          .map((t: any) => String(t?.name || "").trim())
          .filter(Boolean)
        setEcoTechNames(names)
      })
      .catch(() => {})

    fetch(`${import.meta.env.VITE_API_URL || ""}/api/cms/courses/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!mounted || !data?.courses) return
        const cats = data.courses
          .map((c: any) => String(c?.category || "").trim())
          .filter((c: string) => c && c.toLowerCase() !== "general")
        setCmsCategories(cats)
      })
      .catch(() => {})

    return () => {
      mounted = false
    }
  }, [])

  const categoryChips = useMemo(() => {
    const seen = new Set<string>(["all"])
    const chips: string[] = ["All"]
    const addChip = (raw?: string | null) => {
      const val = String(raw || "").trim()
      if (!val) return
      const key = val.toLowerCase()
      if (seen.has(key) || key === "all" || key === "beginner" || key === "intermediate" || key === "advanced") return
      seen.add(key)
      chips.push(val)
    }

    ecoTechNames.forEach(addChip)
    cmsCategories.forEach(addChip)
    ;(courses || []).forEach((c) => addChip(c.name))
    ;(videos || []).forEach((v) => {
      addChip(v.course_name)
      addChip(v.code_language)
    })
    ;(problems || []).forEach((p) => addChip(p.category))

    return chips
  }, [ecoTechNames, cmsCategories, courses, videos, problems])

  const roadmaps = useMemo(() => getAllRoadmapsWithLocalProgress(), [])

  const profileUser = profile?.user as Record<string, unknown> | undefined
  const displayName =
    [profileUser?.name, profileUser?.lastname].filter(Boolean).join(" ") ||
    authUser?.name ||
    ""

  const enrollmentProgressMap = useMemo(() => {
    const map = new globalThis.Map<string, number>()
    ;(enrollments || []).forEach((e) => {
      if (e.course?.course_id) {
        map.set(e.course.course_id, Number(e.progress_percent || 0))
      }
    })
    return map
  }, [enrollments])

  const filteredVideos = useMemo(() => {
    const sorted = [...(videos || [])].sort(
      (a, b) => Number(b.views || 0) - Number(a.views || 0)
    )
    return sorted.filter((v) =>
      matchesCategory([v.title, v.description, v.course_name, v.code_language], selectedCategory)
    )
  }, [videos, selectedCategory])

  const recentVideos = useMemo(() => {
    return [...(videos || [])]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .filter((v) =>
        matchesCategory([v.title, v.description, v.course_name, v.code_language], selectedCategory)
      )
      .slice(0, 10)
  }, [videos, selectedCategory])

  const filteredCourses = useMemo(() => {
    return (courses || []).filter((c) =>
      matchesCategory([c.name, c.type, c.instructor_name], selectedCategory)
    )
  }, [courses, selectedCategory])

  const filteredProblems = useMemo(() => {
    return (problems || [])
      .filter((p) => {
        const topicsStr = Array.isArray(p.topics) ? p.topics.join(" ") : String(p.topics || "")
        return matchesCategory([p.title, topicsStr, p.category, p.difficulty, p.description], selectedCategory)
      })
      .slice(0, 8)
  }, [problems, selectedCategory])

  const filteredRoadmaps = useMemo(() => {
    return roadmaps
      .filter((r) => matchesCategory([r.title, r.category, r.description], selectedCategory))
      .slice(0, 6)
  }, [roadmaps, selectedCategory])

  const filteredInternships = useMemo(() => {
    return (internships || [])
      .filter((i) => matchesCategory([i.name, i.type, i.company_name, i.location], selectedCategory))
      .slice(0, 6)
  }, [internships, selectedCategory])

  return (
    <div className="min-h-screen bg-white dark:bg-[#0f0f0f]">
      {/* Sticky Category Filter Bar (YouTube-style) */}
      <div className="sticky top-16 z-20 bg-white/95 dark:bg-[#0f0f0f]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-slate-800">
        <div className="px-4 sm:px-6 py-2.5 flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categoryChips.map((cat) => {
            const active = selectedCategory === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#202124] text-white dark:bg-white dark:text-[#0f0f0f] font-semibold"
                    : "bg-[#F5F5F5] text-[#202124] hover:bg-[#EAEAEA] dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {cat}
              </button>
            )
          })}
        </div>
      </div>

      <div className="px-4 sm:px-6 py-5 space-y-8 max-w-[1800px] mx-auto">
        {/* Compact Personalized Welcome & Quick Launch Bar */}
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#E5E7EB] dark:border-slate-800">
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold text-[#202124] dark:text-white">
              {isAuthenticated && displayName
                ? `Welcome back, ${displayName}`
                : "Discover Video Lectures, Courses & Coding Practice"}
            </h1>
            <p className="text-sm text-[#606060] dark:text-slate-400 mt-1">
              Watch structured lectures, run code in live compilers, and track your learning progress.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/codelab"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors"
            >
              <Code2 className="w-4 h-4" />
              <span>Open CodeLab</span>
            </Link>
            <Link
              to="/compilers"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-white dark:bg-slate-800 text-[#202124] dark:text-slate-100 border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Terminal className="w-4 h-4 text-[#2563EB]" />
              <span>Compilers</span>
            </Link>
            <Link
              to="/roadmaps"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-white dark:bg-slate-800 text-[#202124] dark:text-slate-100 border border-[#E5E7EB] dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <MapIcon className="w-4 h-4 text-blue-500" />
              <span>Roadmaps</span>
            </Link>
          </div>
        </section>

        {/* Continue Learning (if enrolled) */}
        {enrollments && enrollments.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-lg sm:text-xl font-semibold text-[#202124] dark:text-white flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#2563EB]" />
                <span>Continue Learning</span>
              </h2>
              <Link
                to="/dashboard"
                className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <span>My Dashboard</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {enrollments.slice(0, 5).map((enr) => (
                <CourseMediaCard
                  key={enr.enrollment_id}
                  course={enr.course}
                  progressPercent={enr.progress_percent}
                />
              ))}
            </div>
          </section>
        )}

        {/* Recommended Video Lectures */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base sm:text-lg font-bold text-[#202124] dark:text-white flex items-center gap-2">
              <PlaySquare className="w-5 h-5 text-[#2563EB]" />
              <span>
                {selectedCategory === "All"
                  ? "Recommended Video Lectures"
                  : `${selectedCategory} Video Lectures`}
              </span>
            </h2>
            <Link
              to="/videos"
              className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({ length: 10 }).map((_, idx) => (
                <MediaCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredVideos.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 text-center text-sm text-[#606060] dark:text-slate-400">
              No video lectures found for &quot;{selectedCategory}&quot;.{" "}
              <button
                type="button"
                onClick={() => setSelectedCategory("All")}
                className="text-[#2563EB] font-semibold hover:underline"
              >
                Show all topics
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-6">
              {filteredVideos.slice(0, 15).map((video) => (
                <VideoMediaCard key={video.video_id} video={video} />
              ))}
            </div>
          )}
        </section>

        {/* Trending Courses */}
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="text-base sm:text-lg font-bold text-[#202124] dark:text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500" />
              <span>
                {selectedCategory === "All" ? "Trending Courses" : `${selectedCategory} Courses`}
              </span>
            </h2>
            <Link
              to="/courses"
              className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
            >
              <span>Browse courses</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, idx) => (
                <MediaCardSkeleton key={idx} />
              ))}
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 text-center text-sm text-[#606060] dark:text-slate-400">
              No courses matched &quot;{selectedCategory}&quot;.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-6">
              {filteredCourses.slice(0, 10).map((course) => (
                <CourseMediaCard
                  key={course.course_id}
                  course={course}
                  progressPercent={enrollmentProgressMap.get(course.course_id)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Recently Uploaded Tutorials (when All or matching) */}
        {!loading && recentVideos.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-lg sm:text-xl font-semibold text-[#202124] dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-500" />
                <span>Recently Uploaded Tutorials</span>
              </h2>
              <Link
                to="/tutorials"
                className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <span>Tutorials hub</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-2 snap-x">
              {recentVideos.map((video) => (
                <div key={video.video_id} className="w-[260px] sm:w-[280px] shrink-0 snap-start">
                  <VideoMediaCard video={video} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Recommended Coding Challenges */}
        {filteredProblems.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-lg sm:text-xl font-semibold text-[#202124] dark:text-white flex items-center gap-2">
                <Code2 className="w-5 h-5 text-purple-500" />
                <span>Recommended Coding Challenges</span>
              </h2>
              <Link
                to="/practice"
                className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <span>All challenges</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {filteredProblems.map((prob) => (
                <Link
                  key={prob.problem_id}
                  to="/practice"
                  className="p-4 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F5F5] dark:bg-slate-800 text-[#606060] dark:text-slate-300">
                        {Array.isArray(prob.topics) ? prob.topics[0] || prob.category || "Coding" : prob.topics || prob.category || "Coding"}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          prob.difficulty === "Easy"
                            ? "bg-emerald-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400"
                            : prob.difficulty === "Medium"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400"
                            : "bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-400"
                        }`}
                      >
                        {prob.difficulty || "Practice"}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#202124] dark:text-white line-clamp-1">
                      {prob.title}
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-[#2563EB] flex items-center gap-1">
                    <span>Solve now</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Featured Internships */}
        {filteredInternships.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-semibold text-[#202124] dark:text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#2563EB]" />
                <span>Featured Jobs &amp; Internships</span>
              </h2>
              <Link
                to="/jobs-internships"
                className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline flex items-center gap-1"
              >
                <span>View all jobs &amp; internships</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredInternships.map((intern) => {
                const compName = (intern.company_name || intern.company?.name || "SkilTrix Partner").trim()
                const compImg = (
                  intern.company_image_url ||
                  intern.company_image ||
                  (intern.company as { image_url?: string } | undefined)?.image_url ||
                  intern.company?.image ||
                  ""
                ).trim()
                const rawPkg = (intern.salary_package || "").trim()
                const pkg = rawPkg
                  ? /^\d+(?:\.\d+)?$/.test(rawPkg)
                    ? `₹${Number(rawPkg).toLocaleString("en-IN")} / mo`
                    : rawPkg
                  : Number(intern.price || 0) > 0
                  ? `₹${Number(intern.price).toLocaleString("en-IN")} / mo`
                  : intern.is_paid
                  ? "Paid Stipend"
                  : "Unpaid / Training"
                const roleLabel =
                  intern.role_type === "fresher"
                    ? "Fresher"
                    : intern.role_type === "full_time"
                    ? "Full-Time"
                    : "Intern"
                const skillsList = Array.isArray(intern.skills) ? intern.skills : []
                const basicList = (intern.basic_qualities || "")
                  .split(/\r?\n/)
                  .map((s) => s.trim())
                  .filter(Boolean)

                return (
                  <Link
                    key={intern.internship_id}
                    to={buildJobSeoPath(intern)}
                    className="group rounded-2xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs hover:shadow-md hover:border-[#2563EB] transition-all flex flex-col justify-between gap-4"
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
                          {intern.type && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium capitalize bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {intern.type}
                            </span>
                          )}
                        </div>
                      </div>

                      <h3 className="text-base font-bold text-[#202124] dark:text-white group-hover:text-[#2563EB] line-clamp-2">
                        {intern.name}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                          <span className="uppercase tracking-wide text-[10px] text-slate-400">Package:</span>
                          <span className="text-sm font-bold text-slate-900 dark:text-white">{pkg}</span>
                        </span>
                        {intern.eligibility && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/70 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                            {intern.eligibility}
                          </span>
                        )}
                      </div>

                      {skillsList.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {skillsList.slice(0, 4).map((sk, idx) => (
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
                        <div className="rounded-xl bg-slate-50/90 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-2.5 space-y-1">
                          <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                            Basic Qualities
                          </div>
                          <ul className="space-y-1">
                            {basicList.slice(0, 2).map((q, idx) => (
                              <li key={idx} className="flex items-start gap-1.5 text-xs text-slate-700 dark:text-slate-300">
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
                          {intern.location || intern.type || "Remote"}
                        </span>
                        {intern.deadline && (
                          <span className="inline-flex items-center gap-1 shrink-0">
                            <Calendar className="w-3.5 h-3.5 shrink-0" />
                            {intern.deadline}
                          </span>
                        )}
                      </div>
                      <span className="font-semibold text-[#2563EB] shrink-0">Details →</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
