import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Bookmark,
  Check,
  Clock,
  MoreVertical,
  Play,
  Star,
  Lock,
  BookOpen,
  ExternalLink,
} from "lucide-react"
import type { ApiVideo } from "../api/videos"
import type { ApiCourse } from "../api/courses"
import { getStImageUrl } from "../utils/cdn"
import { slugifySeo } from "../utils/seo"
import { TechIcon } from "./TechIcons"

const SAVED_PLAYLIST_KEY = "skiltrix_saved_playlist"

function getSavedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SAVED_PLAYLIST_KEY)
    return new Set(raw ? JSON.parse(raw) : [])
  } catch {
    return new Set()
  }
}

function toggleSavedId(key: string): boolean {
  const set = getSavedIds()
  let nextSaved = false
  if (set.has(key)) {
    set.delete(key)
  } else {
    set.add(key)
    nextSaved = true
  }
  try {
    localStorage.setItem(SAVED_PLAYLIST_KEY, JSON.stringify(Array.from(set)))
  } catch {
    // ignore
  }
  return nextSaved
}

function formatViews(views?: number): string {
  const n = Number(views || 0)
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`
  return `${n} views`
}

function formatRelativeDate(dateStr?: string): string {
  if (!dateStr) return ""
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return ""
  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays <= 0) return "Today"
  if (diffDays === 1) return "1 day ago"
  if (diffDays < 30) return `${diffDays} days ago`
  if (diffDays < 365) return `${Math.floor(diffDays / 30)} mo ago`
  return `${Math.floor(diffDays / 365)} yr ago`
}

function getInitials(name?: string): string {
  const clean = (name || "SkilTrix").trim()
  return clean
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

export function VideoMediaCard({ video }: { video: ApiVideo }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [saved, setSaved] = useState(() => getSavedIds().has(`video:${video.video_id}`))

  const courseSlug = slugifySeo(video.course_name || "course") || "course"
  const videoSlug = slugifySeo(video.title) || String(video.video_id)
  const to = `/videos/${courseSlug}/${videoSlug}`
  const thumb = getStImageUrl(video.image_url || video.image)
  const instructorName = video.instructor || "SkilTrix Instructor"
  const relDate = formatRelativeDate(video.created_at)

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setSaved(toggleSavedId(`video:${video.video_id}`))
    setMenuOpen(false)
  }

  return (
    <div className="group flex flex-col">
      <Link
        to={to}
        className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-800"
      >
        {thumb ? (
          <img
            src={thumb}
            alt={video.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900">
            <Play className="w-10 h-10 text-[#2563EB] opacity-80" />
          </div>
        )}

        {/* Top-left Free/Premium badge */}
        <div className="absolute top-2 left-2 flex items-center gap-1">
          {video.is_locked || video.course_is_paid ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/75 text-amber-300 text-[11px] font-semibold">
              <Lock className="w-3 h-3" />
              Premium
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-[#2563EB] text-white text-[11px] font-semibold">
              Free
            </span>
          )}
        </div>

        {/* Bottom-right Duration */}
        {video.duration && (
          <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-semibold tabular-nums">
            {video.duration}
          </span>
        )}
      </Link>

      {/* Metadata Row */}
      <div className="flex items-start gap-3 mt-2.5 relative">
        <img
          src="https://cdn.ascentracoresolutions.com/skiltrix_logo.png"
          alt={instructorName}
          title={instructorName}
          className="w-9 h-9 rounded-full object-cover shrink-0 mt-0.5 border border-[#E5E7EB] dark:border-slate-700 bg-white"
        />

        <div className="flex-1 min-w-0 pr-6">
          <Link to={to}>
            <h3 className="text-sm font-semibold text-[#202124] dark:text-white line-clamp-2 leading-snug group-hover:text-[#2563EB] transition-colors">
              {video.title}
            </h3>
          </Link>
          <p className="text-xs text-[#606060] dark:text-slate-400 mt-1 truncate">
            {instructorName}
            {video.course_name ? ` • ${video.course_name}` : ""}
          </p>
          <p className="text-xs text-[#606060] dark:text-slate-400 mt-0.5">
            {formatViews(video.views)}
            {relDate ? ` • ${relDate}` : ""}
          </p>
        </div>

        {/* Three-dot Menu */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              setMenuOpen((prev) => !prev)
            }}
            className="p-1 rounded-full text-[#606060] hover:bg-[#F5F5F5] dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="More options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 bottom-full mb-1 w-44 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-[#E5E7EB] dark:border-slate-800 py-1 z-30">
              <button
                type="button"
                onClick={handleToggleSave}
                className="w-full px-3 py-2 text-left text-xs font-medium text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-2"
              >
                {saved ? <Check className="w-3.5 h-3.5 text-[#2563EB]" /> : <Bookmark className="w-3.5 h-3.5" />}
                <span>{saved ? "Saved to Playlist" : "Save to Playlist"}</span>
              </button>
              {video.course && (
                <Link
                  to={`/courses/${video.course}`}
                  onClick={() => setMenuOpen(false)}
                  className="w-full px-3 py-2 text-left text-xs font-medium text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-2"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>View Course</span>
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function CourseMediaCard({
  course,
  progressPercent,
}: {
  course: ApiCourse
  progressPercent?: number
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [saved, setSaved] = useState(() => getSavedIds().has(`course:${course.course_id}`))

  const thumb = getStImageUrl(course.image)
  const instructorName = course.instructor_name || "SkilTrix Faculty"
  const totalLessons = (course.modules || []).reduce(
    (sum, m) => sum + (m.lessons?.length || 0),
    0
  )
  const to = `/courses/${course.course_id}`

  const handleToggleSave = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setSaved(toggleSavedId(`course:${course.course_id}`))
    setMenuOpen(false)
  }

  return (
    <div className="group flex flex-col">
      <Link
        to={to}
        className="relative aspect-video w-full rounded-xl overflow-hidden bg-[#F5F5F5] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-800"
      >
        {thumb ? (
          <img
            src={thumb}
            alt={course.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-emerald-50 to-slate-100 dark:from-slate-800 dark:to-slate-900">
            <TechIcon name={course.type || course.name} className="w-12 h-12 text-[#2563EB]" />
          </div>
        )}

        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          {course.is_paid && Number(course.price || 0) > 0 ? (
            <span className="px-2 py-0.5 rounded-md bg-black/80 text-amber-300 text-[11px] font-semibold">
              ₹{course.price}
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-[#2563EB] text-white text-[11px] font-semibold">
              Free
            </span>
          )}
          {course.type && (
            <span className="px-2 py-0.5 rounded-md bg-black/65 text-white text-[11px] font-medium">
              {course.type}
            </span>
          )}
        </div>

        <span className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded bg-black/80 text-white text-[11px] font-semibold flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {totalLessons > 0 ? `${totalLessons} lessons` : `${course.modules?.length || 0} modules`}
        </span>

        {typeof progressPercent === "number" && progressPercent > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/30">
            <div
              className="h-full bg-[#2563EB]"
              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />
          </div>
        )}
      </Link>

      <div className="flex items-start gap-3 mt-2.5 relative">
        <div
          className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-[#202124] dark:text-slate-200 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 border border-[#E5E7EB] dark:border-slate-700"
          title={instructorName}
        >
          {getInitials(instructorName)}
        </div>

        <div className="flex-1 min-w-0 pr-6">
          <Link to={to}>
            <h3 className="text-sm font-semibold text-[#202124] dark:text-white line-clamp-2 leading-snug group-hover:text-[#2563EB] transition-colors">
              {course.name}
            </h3>
          </Link>
          <p className="text-xs text-[#606060] dark:text-slate-400 mt-1 truncate">
            {instructorName}
          </p>
          <div className="flex items-center gap-2 text-xs text-[#606060] dark:text-slate-400 mt-0.5">
            {typeof course.students_count === "number" && (
              <span>{course.students_count.toLocaleString()} learners</span>
            )}
            {course.rating ? (
              <span className="inline-flex items-center gap-0.5 text-amber-500 font-semibold">
                <Star className="w-3 h-3 fill-amber-500" />
                {Number(course.rating).toFixed(1)}
              </span>
            ) : null}
          </div>
        </div>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              setMenuOpen((prev) => !prev)
            }}
            className="p-1 rounded-full text-[#606060] hover:bg-[#F5F5F5] dark:text-slate-400 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="More options"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 bottom-full mb-1 w-44 bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-[#E5E7EB] dark:border-slate-800 py-1 z-30">
              <button
                type="button"
                onClick={handleToggleSave}
                className="w-full px-3 py-2 text-left text-xs font-medium text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-2"
              >
                {saved ? <Check className="w-3.5 h-3.5 text-[#2563EB]" /> : <Bookmark className="w-3.5 h-3.5" />}
                <span>{saved ? "Saved to Playlist" : "Save to Playlist"}</span>
              </button>
              <Link
                to={to}
                onClick={() => setMenuOpen(false)}
                className="w-full px-3 py-2 text-left text-xs font-medium text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-2"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Course</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function MediaCardSkeleton() {
  return (
    <div className="flex flex-col animate-pulse">
      <div className="aspect-video w-full rounded-xl bg-slate-200 dark:bg-slate-800" />
      <div className="flex items-start gap-3 mt-2.5">
        <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-3.5 bg-slate-200 dark:bg-slate-800 rounded w-11/12" />
          <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-3/4" />
          <div className="h-2.5 bg-slate-200 dark:bg-slate-800 rounded w-1/2" />
        </div>
      </div>
    </div>
  )
}
