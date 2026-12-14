import { useState, useEffect, useMemo } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { Lock, ArrowLeft, CreditCard } from "lucide-react"
import { getVideos } from "../api/videos"
import type { ApiVideo } from "../api/videos"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import InVideo, { Video } from "./InVideo"
import VideoThumbnail from "../components/VideoThumbnail"
import { getStImageUrl, getStVideoUrl } from "../utils/cdn"
import { slugifySeo, setPageSeo } from "../utils/seo"

export default function Videos() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { courseSlug, videoSlug } = useParams<{ courseSlug?: string; videoSlug?: string }>()
  const navigate = useNavigate()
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
        selectedVideo.description || `Watch ${selectedVideo.title} on SkilTrix.`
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
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8">
      <div className="mb-8">
        <h1
          className="text-3xl font-extrabold text-slate-900 mb-2"
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
          Video Lessons
        </h1>
        <p className="text-slate-500">
          High-quality video tutorials by expert instructors
        </p>
      </div>

      {/* Continue watching */}
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-5 mb-8 flex flex-col sm:flex-row gap-5 items-center">
        <div className="relative w-32 h-20 rounded-xl overflow-hidden shrink-0">
          <VideoThumbnail
            src={activeHeaderVideo.thumb}
            alt={activeHeaderVideo.title}
            tag={activeHeaderVideo.tag}
            className="w-full h-full object-cover"
          />
          <div className="absolute bottom-1.5 right-1.5 bg-black/70 text-white text-xs px-1 rounded font-mono">
            {activeHeaderVideo.duration}
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
            <div className="h-full bg-white w-1/3" />
          </div>
        </div>
        <div className="flex-1 text-white">
          <p className="text-xs text-indigo-200 mb-1">Continue watching</p>
          <h3
            className="font-bold text-lg leading-snug"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            {activeHeaderVideo.title}
          </h3>
          <p className="text-indigo-200 text-sm mt-1">
            {activeHeaderVideo.instructor} • 33% completed
          </p>
        </div>
        <button
          onClick={() => handleSelectVideo(activeHeaderVideo)}
          className="inline-flex items-center gap-2 bg-white text-indigo-600 font-semibold px-5 py-2.5 rounded-xl text-sm hover:bg-indigo-50 transition-colors shrink-0"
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

      {/* Tags */}
      <div className="flex flex-wrap gap-2 mb-8">
        {tags.map((t) => (
          <button
            key={t}
            onClick={() => setActiveTag(t)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTag === t
                ? "bg-indigo-600 text-white"
                : "bg-white border border-slate-200 text-slate-600 hover:border-indigo-300"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Video grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.map((v) => (
          <button
            key={v.id}
            onClick={() => handleSelectVideo(v)}
            className="group bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg hover:border-indigo-200 transition-all text-left"
          >
            <div className="relative h-36 overflow-hidden bg-slate-200">
              <VideoThumbnail
                src={v.thumb}
                alt={v.title}
                tag={v.tag}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                iconClassName="w-10 h-10 text-indigo-400"
              />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                <div className="w-10 h-10 rounded-full bg-white/90 flex items-center justify-center">
                  <svg
                    className="w-4 h-4 text-slate-900 ml-0.5"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z" />
                  </svg>
                </div>
              </div>
              <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-1.5 py-0.5 rounded font-mono">
                {v.duration}
              </div>
              <div className="absolute top-2 left-2 bg-indigo-600 text-white text-xs px-2 py-0.5 rounded-full font-medium">
                {v.tag}
              </div>
              {isVideoLocked(v) && (
                <div className="absolute top-2 right-2 bg-amber-500 text-slate-950 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
                  <Lock className="w-3 h-3" />
                  <span>Paid</span>
                </div>
              )}
            </div>
            <div className="p-4">
              <h3
                className="font-semibold text-slate-900 text-sm leading-snug mb-1 group-hover:text-indigo-600 transition-colors line-clamp-2"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {v.title}
              </h3>
              <p className="text-xs text-slate-500 mb-2">{v.instructor}</p>
              <div className="flex items-center gap-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    fill="currentColor"
                    viewBox="0 0 16 16"
                  >
                    <path d="M16 8s-3-5.5-8-5.5S0 8 0 8s3 5.5 8 5.5S16 8 16 8M1.173 8a13 13 0 0 1 1.66-2.043C4.12 4.668 5.88 3.5 8 3.5s3.879 1.168 5.168 2.457A13 13 0 0 1 14.828 8q-.086.13-.195.288c-.335.48-.83 1.12-1.465 1.755C11.879 11.332 10.119 12.5 8 12.5s-3.879-1.168-5.168-2.457A13 13 0 0 1 1.172 8z" />
                    <path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M4.5 8a3.5 3.5 0 1 1 7 0 3.5 3.5 0 0 1-7 0" />
                  </svg>
                  {v.views}
                </span>
                <span className="inline-flex items-center gap-1">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="14"
                    height="14"
                    fill="currentColor"
                    viewBox="0 0 16 16"
                  >
                    <path d="M8.864.046C7.908-.193 7.02.53 6.956 1.466c-.072 1.051-.23 2.016-.428 2.59-.125.36-.479 1.013-1.04 1.639-.557.623-1.282 1.178-2.131 1.41C2.685 7.288 2 7.87 2 8.72v4.001c0 .845.682 1.464 1.448 1.545 1.07.114 1.564.415 2.068.723l.048.03c.272.165.578.348.97.484.397.136.861.217 1.466.217h3.5c.937 0 1.599-.477 1.934-1.064a1.86 1.86 0 0 0 .254-.912c0-.152-.023-.312-.077-.464.201-.263.38-.578.488-.901.11-.33.172-.762.004-1.149.069-.13.12-.269.159-.403.077-.27.113-.568.113-.857 0-.288-.036-.585-.113-.856a2 2 0 0 0-.138-.362 1.9 1.9 0 0 0 .234-1.734c-.206-.592-.682-1.1-1.2-1.272-.847-.282-1.803-.276-2.516-.211a10 10 0 0 0-.443.05 9.4 9.4 0 0 0-.062-4.509A1.38 1.38 0 0 0 9.125.111zM11.5 14.721H8c-.51 0-.863-.069-1.14-.164-.281-.097-.506-.228-.776-.393l-.04-.024c-.555-.339-1.198-.731-2.49-.868-.333-.036-.554-.29-.554-.55V8.72c0-.254.226-.543.62-.65 1.095-.3 1.977-.996 2.614-1.708.635-.71 1.064-1.475 1.238-1.978.243-.7.407-1.768.482-2.85.025-.362.36-.594.667-.518l.262.066c.16.04.258.143.288.255a8.34 8.34 0 0 1-.145 4.725.5.5 0 0 0 .595.644l.003-.001.014-.003.058-.014a9 9 0 0 1 1.036-.157c.663-.06 1.457-.054 2.11.164.175.058.45.3.57.65.107.308.087.67-.266 1.022l-.353.353.353.354c.043.043.105.141.154.315.048.167.075.37.075.581 0 .212-.027.414-.075.582-.05.174-.111.272-.154.315l-.353.353.353.354c.047.047.109.177.005.488a2.2 2.2 0 0 1-.505.805l-.353.353.353.354c.006.005.041.05.041.17a.9.9 0 0 1-.121.416c-.165.288-.503.56-1.066.56z" />
                  </svg>
                  {v.likes}
                </span>
                <span>{v.date}</span>
              </div>
            </div>
          </button>
        ))}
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
    instructor: record.instructor || "Sadhu Ashok Kumar",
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
