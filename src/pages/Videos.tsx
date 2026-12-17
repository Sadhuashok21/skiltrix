import { useState, useEffect, useMemo } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { Lock, ArrowLeft, CreditCard } from "lucide-react"
import { getVideos } from "../api/videos"
import type { ApiVideo } from "../api/videos"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { useAuth } from "../auth"
import InVideo, { Video } from "./InVideo"
import VideoThumbnail from "../components/VideoThumbnail"
import { getStImageUrl, getStVideoUrl } from "../utils/cdn"
import { slugifySeo, setPageSeo } from "../utils/seo"

export default function Videos() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { courseSlug, videoSlug } = useParams<{ courseSlug?: string; videoSlug?: string }>()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const { courses, enrollments } = useSkiltrixData()
  const [activeTag, setActiveTag] = useState("All")
  const [view, setView] = useState<"list" | "watch">("list")
  const [videos, setVideos] = useState<Video[]>([])
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const tags = ["All", ...new Set(videos.map((video) => video.tag).filter(Boolean))]

  const enrolledCourseIds = useMemo(
    () => new Set(enrollments.map((e) => e.course?.course_id).filter(Boolean)),
    [enrollments]
  )
  const paidCoursesMap = useMemo(() => {
    const map = new Map<string, { isPaid: boolean; price: number }>()
    courses.forEach((c) => {
      map.set(c.course_id, { isPaid: Boolean(c.is_paid && c.price > 0), price: Number(c.price || 0) })
    })
    return map
  }, [courses])

  const buildVideoSeoPath = (video: Video) => {
    const cSlug = slugifySeo(video.tag || "course") || "course"
    const vSlug = slugifySeo(video.title) || String(video.id)
    return `/videos/${cSlug}/${vSlug}`
  }

  useEffect(() => {
    loadVideos()
  }, [])

  useEffect(() => {
    if (videos.length === 0) return
    const targetId = searchParams.get("video_id") || searchParams.get("watch")
    if (targetId) {
      const matched = videos.find((v) => String(v.id) === targetId)
      if (matched) {
        setSelectedVideo(matched)
        setView("watch")
        navigate(buildVideoSeoPath(matched), { replace: true })
      }
      return
    }
    if (videoSlug) {
      const matched =
        videos.find(
          (v) =>
            slugifySeo(v.title) === videoSlug &&
            (!courseSlug || slugifySeo(v.tag || "course") === courseSlug)
        ) ||
        videos.find((v) => slugifySeo(v.title) === videoSlug || String(v.id) === videoSlug)
      if (matched) {
        setSelectedVideo(matched)
        setView("watch")
      }
    } else {
      setView("list")
    }
  }, [courseSlug, videoSlug, videos])

  useEffect(() => {
    if (view === "watch" && selectedVideo) {
      setPageSeo(
        `${selectedVideo.title} — ${selectedVideo.tag || "Video Lecture"} | SkilTrix`,
        selectedVideo.notes || `Watch ${selectedVideo.title} on SkilTrix.`
      )
    } else {
      setPageSeo(
        "Video Lectures & Coding Walkthroughs | SkilTrix",
        "Watch step-by-step coding video lectures across Java, Python, Android Studio, PyTorch, and web development."
      )
    }
  }, [view, selectedVideo])

  const loadVideos = async () => {
    try {
      const records = await getVideos()
      const mapped = records.map(mapVideo)
      setVideos(mapped)
      const targetId = searchParams.get("video_id") || searchParams.get("watch")
      const targetVideo = targetId
        ? mapped.find((v) => String(v.id) === targetId)
        : videoSlug
        ? mapped.find(
            (v) =>
              slugifySeo(v.title) === videoSlug &&
              (!courseSlug || slugifySeo(v.tag || "course") === courseSlug)
          ) ||
          mapped.find((v) => slugifySeo(v.title) === videoSlug || String(v.id) === videoSlug)
        : null
      if (targetVideo) {
        setSelectedVideo(targetVideo)
        setView("watch")
        if (targetId) {
          navigate(buildVideoSeoPath(targetVideo), { replace: true })
        }
      } else {
        setSelectedVideo(mapped[0] ?? null)
      }
    } catch {
      setError("Video lessons could not be loaded. Check the API connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  const isVideoLocked = (video: Video) => {
    if (video.courseId && enrolledCourseIds.has(video.courseId)) return false
    const courseMeta = video.courseId ? paidCoursesMap.get(video.courseId) : undefined
    return Boolean(video.isLocked || video.courseIsPaid || courseMeta?.isPaid)
  }

  const handleSelectVideo = (video: Video) => {
    setSelectedVideo(video)
    setView("watch")
    navigate(buildVideoSeoPath(video))
  }

  const handleBackToList = () => {
    setView("list")
    setSearchParams({})
    navigate("/videos")
  }

  const handleUpdateVideoCounts = (
    id: string | number,
    counts: { views?: number; likes?: number; share?: number }
  ) => {
    setVideos((prev) =>
      prev.map((v) => {
        if (String(v.id) === String(id)) {
          return {
            ...v,
            ...(counts.views !== undefined ? { views: String(counts.views) } : {}),
            ...(counts.likes !== undefined ? { likes: String(counts.likes) } : {}),
            ...(counts.share !== undefined ? { share: String(counts.share) } : {}),
          }
        }
        return v
      })
    )
    setSelectedVideo((prev) => {
      if (prev && String(prev.id) === String(id)) {
        return {
          ...prev,
          ...(counts.views !== undefined ? { views: String(counts.views) } : {}),
          ...(counts.likes !== undefined ? { likes: String(counts.likes) } : {}),
          ...(counts.share !== undefined ? { share: String(counts.share) } : {}),
        }
      }
      return prev
    })
  }

  const filtered = videos.filter(
    (v) => activeTag === "All" || v.tag === activeTag,
  )

  if (view === "watch") {
    if (!selectedVideo) return null
    const selectedLocked = isVideoLocked(selectedVideo)
    const courseMeta = selectedVideo.courseId ? paidCoursesMap.get(selectedVideo.courseId) : undefined
    const unlockPrice = selectedVideo.coursePrice || courseMeta?.price || 0

    if (selectedLocked || !selectedVideo.videoUrl) {
      return (
        <div className="max-w-2xl mx-auto px-4 py-16 text-center">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 shadow-sm">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-center justify-center">
              <Lock className="w-6 h-6 text-amber-600 dark:text-amber-400" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2">
              Paid Course Video Locked
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              <strong>{selectedVideo.title}</strong> belongs to <strong>{selectedVideo.tag}</strong>. Enroll and complete payment to watch full course lessons.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={handleBackToList}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Videos</span>
              </button>
              {selectedVideo.courseId && (
                <Link
                  to={`/courses/${selectedVideo.courseId}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>{unlockPrice > 0 ? `Pay ₹${unlockPrice.toLocaleString("en-IN")} & Enroll` : "Go to Course"}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      )
    }

    return (
      <InVideo
        selectedVideo={selectedVideo}
        videos={videos.filter((v) => !isVideoLocked(v))}
        onSelectVideo={handleSelectVideo}
        onBackToList={handleBackToList}
        onUpdateVideoCounts={handleUpdateVideoCounts}
      />
    )
  }

  const activeHeaderVideo = selectedVideo ?? videos[0]!

  if (loading || error || videos.length === 0) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-16 text-center">
        <h1 className="text-3xl font-extrabold text-slate-900 mb-2">Video Lessons</h1>
        <p className="text-slate-500">{loading ? "Loading lessons…" : error || "No video lessons are available yet."}</p>
        {error && <button onClick={() => { setLoading(true); setError(""); void loadVideos() }} className="mt-4 text-indigo-600 font-semibold">Try again</button>}
      </div>
    )
  }

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6">
      <div className="mb-6">
        <h1
          className="text-2xl sm:text-3xl font-extrabold text-[#202124] dark:text-white mb-1"
          style={{ fontFamily: "var(--font-interface)" }}
        >
          Video Lectures
        </h1>
        <p className="text-sm text-[#606060] dark:text-slate-400">
          Step-by-step coding walkthroughs, live sandboxes, and instructor-led courses
        </p>
      </div>

      {/* Continue watching (authenticated users only) */}
      {isAuthenticated && (
      <div className="bg-[#F5F5F5] dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl p-4 sm:p-5 mb-6 flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative w-full sm:w-40 aspect-video rounded-xl overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800">
          <VideoThumbnail
            src={activeHeaderVideo.thumb}
            alt={activeHeaderVideo.title}
            tag={activeHeaderVideo.tag}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[11px] px-1.5 py-0.5 rounded font-mono">
            {activeHeaderVideo.duration}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/20">
            <div className="h-full bg-[#2563EB] w-1/3" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB] mb-1">
            Continue watching
          </p>
          <h3
            className="font-bold text-base sm:text-lg text-[#202124] dark:text-white leading-snug line-clamp-1"
            style={{ fontFamily: "var(--font-interface)" }}
          >
            {activeHeaderVideo.title}
          </h3>
          <p className="text-[#606060] dark:text-slate-400 text-xs sm:text-sm mt-1">
            {activeHeaderVideo.instructor} • {activeHeaderVideo.tag}
          </p>
        </div>
        <button
          onClick={() => handleSelectVideo(activeHeaderVideo)}
          className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-5 py-2.5 rounded-full text-sm transition-colors shrink-0 cursor-pointer"
        >
          <span>Resume</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            fill="currentColor"
            viewBox="0 0 16 16"
          >
            <path
              fillRule="evenodd"
              d="M1 8a.5.5 0 0 1 .5-.5h11.793l-3.147-3.146a.5.5 0 0 1 .708-.708l4 4a.5.5 0 0 1 0 .708l-4 4a.5.5 0 0 1-.708-.708L13.293 8.5H1.5A.5.5 0 0 1 1 8"
            />
          </svg>
        </button>
      </div>
      )}

      {/* Category Tags */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 no-scrollbar">
        {tags.map((t) => (
          <button
            key={t}
            onClick={() => setActiveTag(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
              activeTag === t
                ? "bg-[#202124] text-white dark:bg-white dark:text-[#0f0f0f] font-semibold"
                : "bg-[#F5F5F5] dark:bg-slate-800 text-[#202124] dark:text-slate-200 hover:bg-[#EAEAEA] dark:hover:bg-slate-700"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* YouTube-Style Video Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-x-4 gap-y-6">
        {filtered.map((v) => {
          const locked = isVideoLocked(v)
          const initials = (v.instructor || "S")
            .split(/\s+/)
            .map((p) => p[0])
            .join("")
            .slice(0, 2)
            .toUpperCase()
          return (
            <button
              key={v.id}
              onClick={() => handleSelectVideo(v)}
              className="group flex flex-col text-left cursor-pointer"
            >
              <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-800">
                <VideoThumbnail
                  src={v.thumb}
                  alt={v.title}
                  tag={v.tag}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  iconClassName="w-10 h-10 text-[#2563EB]"
                />
                <div className="absolute bottom-2 right-2 bg-black/80 text-white text-[11px] px-1.5 py-0.5 rounded font-semibold tabular-nums">
                  {v.duration}
                </div>
                <div className="absolute top-2 left-2 bg-black/70 text-white text-[11px] px-2 py-0.5 rounded-md font-medium">
                  {v.tag}
                </div>
                {locked && (
                  <div className="absolute top-2 right-2 bg-amber-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow">
                    <Lock className="w-3 h-3" />
                    <span>Paid</span>
                  </div>
                )}
              </div>
              <div className="flex items-start gap-3 mt-2.5">
                <img
                  src="https://cdn.ascentracoresolutions.com/skiltrix_logo.png"
                  alt={v.instructor || "SkilTrix"}
                  className="w-9 h-9 rounded-full object-cover shrink-0 mt-0.5 border border-[#E5E7EB] dark:border-slate-700 bg-white"
                />
                <div className="flex-1 min-w-0">
                  <h3
                    className="font-semibold text-[#202124] dark:text-white text-sm leading-snug group-hover:text-[#2563EB] transition-colors line-clamp-2"
                    style={{ fontFamily: "var(--font-interface)" }}
                  >
                    {v.title}
                  </h3>
                  <p className="text-xs text-[#606060] dark:text-slate-400 mt-1 truncate">
                    {v.instructor}
                  </p>
                  <p className="text-xs text-[#606060] dark:text-slate-400 mt-0.5">
                    {v.views} views • {v.likes} likes{v.date ? ` • ${v.date}` : ""}
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function mapVideo(record: ApiVideo): Video {
  let dur = record.duration && record.duration !== "—" ? record.duration : ""
  if (!dur && typeof record.duration_seconds === "number" && record.duration_seconds > 0) {
    const mins = Math.floor(record.duration_seconds / 60)
    const secs = record.duration_seconds % 60
    dur = `${mins}:${secs.toString().padStart(2, "0")}`
  }
  if (!dur) {
    try {
      const cached = JSON.parse(localStorage.getItem("skiltrix_video_durations") || "{}")
      if (cached[record.video_id]) {
        dur = cached[record.video_id]
      }
    } catch {}
  }

  return {
    id: record.video_id,
    title: record.title,
    instructor: (record.instructor && !/sadhu\s+ashok/i.test(record.instructor)) ? record.instructor : "SkilTrix",
    duration: dur || "—",
    views: String(record.views ?? 0),
    likes: String(record.like ?? 0),
    share: String(record.share ?? 0),
    tag: record.course_name || "Lessons",
    thumb: record.image_url || getStImageUrl(record.image),
    date: record.created_at ? new Date(record.created_at).toLocaleDateString() : "",
    videoUrl: record.is_locked ? "" : (record.video_url || getStVideoUrl(record.video)),
    chapters: Array.isArray(record.chapters) ? record.chapters : [],
    transcript: Array.isArray(record.transcript) ? record.transcript : [],
    notes: record.lesson_notes || "",
    code: record.code_snippet || "",
    language: record.code_language || "python",
    courseId: record.course,
    courseIsPaid: Boolean(record.course_is_paid),
    coursePrice: Number(record.course_price || 0),
    isLocked: Boolean(record.is_locked),
  }
}
