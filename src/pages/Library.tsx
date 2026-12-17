import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import {
  Bookmark,
  History,
  Trash2,
  PlaySquare,
  BookOpen,
  CheckCircle2,
  ArrowRight,
} from "lucide-react"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { useAuth } from "../auth"
import {
  getSavedItemKeys,
  getWatchHistory,
  clearWatchHistory,
  toggleSavedItem,
  type HistoryEntry,
} from "../utils/learningStore"
import { VideoMediaCard, CourseMediaCard } from "../components/MediaCard"
import { useDocumentTitle } from "../hooks/useDocumentTitle"

export default function Library() {
  useDocumentTitle("Saved Playlists & Learning History | SkilTrix")

  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const { videos, courses, enrollments } = useSkiltrixData()
  const [tab, setTab] = useState<"saved" | "history" | "enrolled">("saved")
  const [savedKeys, setSavedKeys] = useState<string[]>(() => getSavedItemKeys())
  const [history, setHistory] = useState<HistoryEntry[]>(() => getWatchHistory())

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] flex items-center justify-center mx-auto">
            <History className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#202124] dark:text-white">
            Sign in to view your library &amp; watch history
          </h1>
          <p className="text-sm text-[#606060] dark:text-slate-400">
            Access your saved videos, bookmarked courses, watch history, and active enrollments after signing in.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/signup"
              className="px-5 py-2.5 rounded-xl bg-[#F5F5F5] dark:bg-slate-800 hover:bg-[#E5E7EB] text-[#202124] dark:text-slate-200 text-sm font-semibold transition-colors"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const savedVideos = useMemo(() => {
    const idSet = new Set(savedKeys.filter((k) => k.startsWith("video:")).map((k) => k.slice(6)))
    return (videos || []).filter((v) => idSet.has(String(v.video_id)))
  }, [videos, savedKeys])

  const savedCourses = useMemo(() => {
    const idSet = new Set(savedKeys.filter((k) => k.startsWith("course:")).map((k) => k.slice(7)))
    return (courses || []).filter((c) => idSet.has(String(c.course_id)))
  }, [courses, savedKeys])

  const handleClearHistory = () => {
    clearWatchHistory()
    setHistory([])
  }

  const handleRemoveSaved = (key: string) => {
    toggleSavedItem(key)
    setSavedKeys(getSavedItemKeys())
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124] dark:text-white">
            My Library & History
          </h1>
          <p className="text-sm text-[#606060] dark:text-slate-400 mt-0.5">
            Access your saved videos, bookmarked courses, watch history, and active enrollments
          </p>
        </div>

        {tab === "history" && history.length > 0 && (
          <button
            type="button"
            onClick={handleClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-[#E5E7EB] dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Watch History</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E5E7EB] dark:border-slate-800 pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setTab("saved")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
            tab === "saved"
              ? "bg-[#202124] text-white dark:bg-white dark:text-[#0f0f0f]"
              : "bg-[#F5F5F5] text-[#202124] hover:bg-[#EAEAEA] dark:bg-slate-800 dark:text-slate-200"
          }`}
        >
          <Bookmark className="w-4 h-4" />
          <span>Saved Playlist ({savedVideos.length + savedCourses.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("history")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
            tab === "history"
              ? "bg-[#202124] text-white dark:bg-white dark:text-[#0f0f0f]"
              : "bg-[#F5F5F5] text-[#202124] hover:bg-[#EAEAEA] dark:bg-slate-800 dark:text-slate-200"
          }`}
        >
          <History className="w-4 h-4" />
          <span>Watch History ({history.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab("enrolled")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors cursor-pointer ${
            tab === "enrolled"
              ? "bg-[#202124] text-white dark:bg-white dark:text-[#0f0f0f]"
              : "bg-[#F5F5F5] text-[#202124] hover:bg-[#EAEAEA] dark:bg-slate-800 dark:text-slate-200"
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Enrolled Courses ({enrollments?.length || 0})</span>
        </button>
      </div>

      {/* Saved Playlist */}
      {tab === "saved" && (
        <div className="space-y-8">
          {savedVideos.length === 0 && savedCourses.length === 0 ? (
            <div className="p-12 rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 text-center">
              <Bookmark className="w-10 h-10 text-[#2563EB] mx-auto mb-3 opacity-80" />
              <h2 className="text-base font-bold text-[#202124] dark:text-white">
                Your Saved Playlist is empty
              </h2>
              <p className="text-sm text-[#606060] dark:text-slate-400 mt-1 mb-4">
                Use the 3-dot menu on any video or course card to save it here for later.
              </p>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold"
              >
                <span>Explore Content</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <>
              {savedVideos.length > 0 && (
                <section>
                  <h2 className="text-base font-bold text-[#202124] dark:text-white mb-3 flex items-center gap-2">
                    <PlaySquare className="w-5 h-5 text-[#2563EB]" />
                    <span>Saved Videos ({savedVideos.length})</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {savedVideos.map((v) => (
                      <div key={v.video_id} className="space-y-1.5">
                        <VideoMediaCard video={v} />
                        <button
                          type="button"
                          onClick={() => handleRemoveSaved(`video:${v.video_id}`)}
                          className="text-xs text-[#606060] hover:text-red-500 cursor-pointer"
                        >
                          Remove from playlist
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {savedCourses.length > 0 && (
                <section>
                  <h2 className="text-base font-bold text-[#202124] dark:text-white mb-3 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-blue-500" />
                    <span>Saved Courses ({savedCourses.length})</span>
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {savedCourses.map((c) => (
                      <div key={c.course_id} className="space-y-1.5">
                        <CourseMediaCard course={c} />
                        <button
                          type="button"
                          onClick={() => handleRemoveSaved(`course:${c.course_id}`)}
                          className="text-xs text-[#606060] hover:text-red-500 cursor-pointer"
                        >
                          Remove from playlist
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      )}

      {/* Watch History */}
      {tab === "history" && (
        <div>
          {history.length === 0 ? (
            <div className="p-12 rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 text-center">
              <History className="w-10 h-10 text-[#606060] mx-auto mb-3 opacity-70" />
              <h2 className="text-base font-bold text-[#202124] dark:text-white">
                No watch history yet
              </h2>
              <p className="text-sm text-[#606060] dark:text-slate-400 mt-1">
                Videos you watch on SkilTrix will appear here so you can jump right back in.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
              {history.map((item) => (
                <Link
                  key={item.key}
                  to={item.to}
                  className="flex items-center justify-between gap-4 p-4 hover:bg-[#F5F5F5] dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] flex items-center justify-center shrink-0">
                      {item.kind === "video" ? <PlaySquare className="w-5 h-5" /> : <BookOpen className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-[#202124] dark:text-white truncate">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#606060] dark:text-slate-400 truncate">
                        {item.subtitle || item.kind}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#606060] dark:text-slate-400 shrink-0">
                    {new Date(item.visitedAt).toLocaleDateString()}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Enrolled Courses */}
      {tab === "enrolled" && (
        <div>
          {!enrollments || enrollments.length === 0 ? (
            <div className="p-12 rounded-2xl border border-dashed border-[#E5E7EB] dark:border-slate-800 text-center">
              <CheckCircle2 className="w-10 h-10 text-[#2563EB] mx-auto mb-3 opacity-80" />
              <h2 className="text-base font-bold text-[#202124] dark:text-white">
                No enrolled courses yet
              </h2>
              <p className="text-sm text-[#606060] dark:text-slate-400 mt-1 mb-4">
                Enroll in any free or premium course to track your completion progress.
              </p>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold"
              >
                <span>Browse Courses</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {enrollments.map((e) => (
                <CourseMediaCard
                  key={e.enrollment_id}
                  course={e.course}
                  progressPercent={e.progress_percent}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
