import { useEffect, useMemo, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { Search, PlaySquare, BookOpen, Code2, Map as MapIcon, ArrowRight, FileText } from "lucide-react"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { VideoMediaCard, CourseMediaCard } from "../components/MediaCard"
import { getAllRoadmapsWithLocalProgress } from "../data/roadmapData"
import { useDocumentTitle } from "../hooks/useDocumentTitle"
import { API_ORIGIN } from "../api/client"

type FilterTab = "all" | "videos" | "courses" | "pages" | "problems" | "roadmaps"

interface SearchCmsPage {
  page_id: string
  title: string
  course_title: string
  course_slug: string
  slug: string
  url_path: string
}

export default function SearchResults() {
  const [searchParams] = useSearchParams()
  const q = (searchParams.get("q") || searchParams.get("search") || "").trim()
  const [tab, setTab] = useState<FilterTab>("all")

  useDocumentTitle(q ? `Search: ${q} | SkilTrix` : "Search | SkilTrix")

  const { videos, courses, problems, enrollments } = useSkiltrixData()
  const roadmaps = useMemo(() => getAllRoadmapsWithLocalProgress(), [])
  const [cmsPages, setCmsPages] = useState<SearchCmsPage[]>([])

  useEffect(() => {
    let active = true
    fetch(`${API_ORIGIN}/api/cms/pages/?status=published`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.pages && Array.isArray(data.pages)) {
          setCmsPages(data.pages)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const enrollmentProgressMap = useMemo(() => {
    const map = new globalThis.Map<string, number>()
    ;(enrollments || []).forEach((e) => {
      if (e.course?.course_id) {
        map.set(e.course.course_id, Number(e.progress_percent || 0))
      }
    })
    return map
  }, [enrollments])

  const term = q.toLowerCase()

  const matchedVideos = useMemo(() => {
    if (!term) return videos || []
    return (videos || []).filter((v) =>
      [v.title, v.description, v.course_name, v.instructor, v.code_language]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(term))
    )
  }, [videos, term])

  const matchedCourses = useMemo(() => {
    if (!term) return courses || []
    return (courses || []).filter((c) =>
      [c.name, c.type, c.instructor_name]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(term))
    )
  }, [courses, term])

  const matchedProblems = useMemo(() => {
    if (!term) return problems || []
    return (problems || []).filter((p) => {
      const topics = Array.isArray(p.topics) ? p.topics.join(" ") : String(p.topics || "")
      return [p.title, topics, p.category, p.difficulty, p.description]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(term))
    })
  }, [problems, term])

  const matchedRoadmaps = useMemo(() => {
    if (!term) return roadmaps
    return roadmaps.filter((r) =>
      [r.title, r.category, r.description]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(term))
    )
  }, [roadmaps, term])

  const matchedPages = useMemo(() => {
    if (!term) return cmsPages
    return cmsPages.filter((pg) =>
      [pg.title, pg.course_title, pg.slug]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(term))
    )
  }, [cmsPages, term])

  const totalCount =
    matchedVideos.length +
    matchedCourses.length +
    matchedPages.length +
    matchedProblems.length +
    matchedRoadmaps.length

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-[#202124] dark:text-white flex items-center gap-2">
          <Search className="w-5 h-5 text-[#2563EB]" />
          <span>{q ? `Results for "${q}"` : "Explore All Content"}</span>
        </h1>
        <p className="text-xs sm:text-sm text-[#606060] dark:text-slate-400 mt-0.5">
          Found {totalCount.toLocaleString()} matching videos, courses, coding challenges, and roadmaps
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-[#E5E7EB] dark:border-slate-800 no-scrollbar">
        {[
          { key: "all", label: `All (${totalCount})` },
          { key: "videos", label: `Videos (${matchedVideos.length})` },
          { key: "courses", label: `Courses (${matchedCourses.length})` },
          { key: "pages", label: `Lessons & Pages (${matchedPages.length})` },
          { key: "problems", label: `Challenges (${matchedProblems.length})` },
          { key: "roadmaps", label: `Roadmaps (${matchedRoadmaps.length})` },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key as FilterTab)}
            className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              tab === item.key
                ? "bg-[#202124] text-white dark:bg-white dark:text-[#0f0f0f]"
                : "bg-[#F5F5F5] text-[#202124] hover:bg-[#EAEAEA] dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {totalCount === 0 ? (
        <div className="p-12 rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 text-center">
          <Search className="w-10 h-10 text-[#606060] mx-auto mb-3 opacity-60" />
          <h2 className="text-base font-bold text-[#202124] dark:text-white">
            No matching learning resources found
          </h2>
          <p className="text-sm text-[#606060] dark:text-slate-400 mt-1 mb-4">
            Try searching for Python, Java, React, SQL, or browse the home feed.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold"
          >
            <span>Back to Home</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {(tab === "all" || tab === "videos") && matchedVideos.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-[#202124] dark:text-white mb-3 flex items-center gap-2">
                <PlaySquare className="w-5 h-5 text-[#2563EB]" />
                <span>Video Lectures ({matchedVideos.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {matchedVideos.map((v) => (
                  <VideoMediaCard key={v.video_id} video={v} />
                ))}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "courses") && matchedCourses.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-[#202124] dark:text-white mb-3 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-500" />
                <span>Courses ({matchedCourses.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {matchedCourses.map((c) => (
                  <CourseMediaCard
                    key={c.course_id}
                    course={c}
                    progressPercent={enrollmentProgressMap.get(c.course_id)}
                  />
                ))}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "pages") && matchedPages.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-[#202124] dark:text-white mb-3 flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#2563EB]" />
                <span>Lessons &amp; Pages ({matchedPages.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {matchedPages.map((pg) => (
                  <Link
                    key={pg.page_id}
                    to={pg.url_path}
                    className="p-4 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="text-[11px] font-semibold text-[#2563EB] block mb-1 truncate">
                        {pg.course_title}
                      </span>
                      <h3 className="text-sm font-semibold text-[#202124] dark:text-white line-clamp-2">
                        {pg.title}
                      </h3>
                    </div>
                    <span className="text-xs font-medium text-[#2563EB] flex items-center gap-1">
                      <span>Read lesson</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {(tab === "all" || tab === "problems") && matchedProblems.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-[#202124] dark:text-white mb-3 flex items-center gap-2">
                <Code2 className="w-5 h-5 text-purple-500" />
                <span>Coding Challenges ({matchedProblems.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {matchedProblems.map((prob) => (
                  <Link
                    key={prob.problem_id}
                    to="/practice"
                    className="p-4 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#2563EB] transition-colors flex flex-col justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F5F5F5] dark:bg-slate-800 text-[#606060] dark:text-slate-300">
                          {Array.isArray(prob.topics) ? prob.topics[0] || "Coding" : prob.topics || "Coding"}
                        </span>
                        <span className="text-[11px] font-semibold text-[#2563EB]">
                          {prob.difficulty}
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

          {(tab === "all" || tab === "roadmaps") && matchedRoadmaps.length > 0 && (
            <section>
              <h2 className="text-base font-bold text-[#202124] dark:text-white mb-3 flex items-center gap-2">
                <MapIcon className="w-5 h-5 text-cyan-500" />
                <span>Learning Paths ({matchedRoadmaps.length})</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {matchedRoadmaps.map((rm) => (
                  <Link
                    key={rm.key}
                    to={`/roadmaps/${rm.key}`}
                    className="p-4 rounded-xl border border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-[#2563EB] transition-colors"
                  >
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                      {rm.category}
                    </span>
                    <h3 className="text-sm font-bold text-[#202124] dark:text-white mt-0.5">
                      {rm.title}
                    </h3>
                    <p className="text-xs text-[#606060] dark:text-slate-400 line-clamp-2 mt-1">
                      {rm.description}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
