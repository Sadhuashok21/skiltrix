import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import {
  Menu,
  Search,
  X,
  Plus,
  Bell,
  Sun,
  Moon,
  Flame,
  User,
  BarChart3,
  LayoutDashboard,
  Settings,
  LogOut,
  Trophy,
  MessageSquare,
  CheckCircle2,
  PlaySquare,
  BookOpen,
  Code2,
  Clock,
  ChevronDown,
  Sparkles,
} from "lucide-react"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { useTheme } from "../context/ThemeContext"
import { logoutUser } from "../api/auth"
import { useAuth } from "../auth"
import { resolveAccountsUrl } from "../auth/pkce"
import { getUserLevelInfo, calculateDynamicStreak } from "../utils/levelSystem"
import { slugifySeo } from "../utils/seo"
import { API_ORIGIN } from "../api/client"

const logoImg = "https://cdn.ascentracoresolutions.com/skiltrix_logo.png"
const RECENT_SEARCHES_KEY = "skiltrix_recent_searches"

interface NavbarProps {
  onToggleSidebar?: () => void
  onOpenAi?: () => void
}

export default function Navbar({ onToggleSidebar, onOpenAi }: NavbarProps) {
  const { notifications, profile, progress, activity, courses, videos, problems } = useSkiltrixData()
  const { user: authUser, isAuthenticated, login } = useAuth()
  const { toggleTheme, isDark } = useTheme()
  const navigate = useNavigate()

  const accountsSignUpUrl = `${resolveAccountsUrl(import.meta.env.VITE_ACCOUNTS_URL)}/signup`
  const levelInfo = getUserLevelInfo(progress, profile)
  const dynamicStreak = calculateDynamicStreak(progress, profile, activity)

  const [searchQuery, setSearchQuery] = useState("")
  const [searchFocused, setSearchFocused] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [cmsPages, setCmsPages] = useState<Array<{ page_id: string; title: string; course_title: string; url_path: string; slug: string }>>([])
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [recentSearches, setRecentSearches] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  })

  const searchContainerRef = useRef<HTMLDivElement>(null)
  const notifRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setSearchFocused(false)
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const saveRecentSearch = (term: string) => {
    const clean = term.trim()
    if (!clean) return
    const next = [clean, ...recentSearches.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6)
    setRecentSearches(next)
    try {
      localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next))
    } catch {
      // ignore
    }
  }

  const handleSearchSubmit = (queryToSearch?: string) => {
    const term = (queryToSearch ?? searchQuery).trim()
    if (!term) return
    saveRecentSearch(term)
    setSearchFocused(false)
    setMobileSearchOpen(false)
    navigate(`/search?q=${encodeURIComponent(term)}`)
  }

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

  const liveSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return { videos: [], courses: [], pages: [], problems: [] }
    return {
      videos: (videos || [])
        .filter((v) => v.title?.toLowerCase().includes(q) || v.course_name?.toLowerCase().includes(q))
        .slice(0, 4),
      courses: (courses || [])
        .filter((c) => c.name?.toLowerCase().includes(q) || c.type?.toLowerCase().includes(q))
        .slice(0, 4),
      pages: (cmsPages || [])
        .filter(
          (pg) =>
            pg.title?.toLowerCase().includes(q) ||
            pg.course_title?.toLowerCase().includes(q) ||
            pg.slug?.toLowerCase().includes(q)
        )
        .slice(0, 4),
      problems: (problems || [])
        .filter((p) => {
          const topicsStr = Array.isArray(p.topics) ? p.topics.join(" ") : String(p.topics || "")
          return p.title?.toLowerCase().includes(q) || topicsStr.toLowerCase().includes(q) || p.category?.toLowerCase().includes(q)
        })
        .slice(0, 3),
    }
  }, [searchQuery, videos, courses, cmsPages, problems])

  const hasToken = Boolean(localStorage.getItem("skiltrix_access_token") || localStorage.getItem("access_token"))
  const isSignedIn = Boolean(isAuthenticated && authUser) || (hasToken && Boolean(localStorage.getItem("user_id")))
  const user = (profile?.user as Record<string, unknown> | undefined) || (authUser as unknown as Record<string, unknown> | undefined)
  const userName = [user?.name, user?.lastname].filter(Boolean).join(" ") || String(user?.username ?? (authUser?.name || "Learner"))
  const userInitials = userName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()

  const recentNotifications = (notifications || []).slice(0, 4).map((notice) => ({
    id: String(notice.notification_id),
    text: String(notice.title ?? "Notification"),
    time: notice.created_at ? new Date(String(notice.created_at)).toLocaleString() : "",
    color: "bg-emerald-50 dark:bg-blue-950/40",
    icon:
      notice.category === "Achievements" ? (
        <Trophy className="w-4 h-4 text-amber-500" />
      ) : notice.category === "Community" ? (
        <MessageSquare className="w-4 h-4 text-blue-500" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-[#2563EB]" />
      ),
  }))

  const unreadCount = (notifications || []).filter((n) => !n.read).length

  return (
    <header className="fixed top-0 left-0 right-0 z-50 h-16 bg-white/95 dark:bg-[#0f0f0f]/95 backdrop-blur border-b border-[#E5E7EB] dark:border-slate-800 transition-colors duration-200">
      <div className="h-full px-3 sm:px-4 lg:px-5 flex items-center justify-between gap-3">
        {/* Left: Sidebar Toggle + Logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="p-2 rounded-full text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle navigation sidebar"
              title="Toggle sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5 group py-1">
            <div className="w-8 h-8 rounded-lg overflow-hidden bg-slate-900 border border-slate-700/80 p-0.5 flex items-center justify-center shadow-xs group-hover:border-[#2563EB] transition-colors">
              <img src={logoImg} alt="SkilTrix Logo" className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <span
                className="font-display text-lg sm:text-xl text-[#202124] dark:text-white font-bold tracking-tight leading-none"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Skil<span className="text-[#2563EB]">Trix</span>
              </span>
              <span className="hidden sm:block text-[10px] text-[#606060] dark:text-slate-400 font-semibold tracking-tight mt-0.5 leading-none">
                Learn • Code • Build
              </span>
            </div>
          </Link>
        </div>

        {/* Center: YouTube-Style Global Search */}
        <div ref={searchContainerRef} className="hidden md:flex flex-1 max-w-xl mx-4 relative">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSearchSubmit()
            }}
            className="w-full flex items-center"
          >
            <div className="flex items-center w-full rounded-full border border-[#E5E7EB] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 focus-within:bg-white dark:focus-within:bg-slate-950 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20 transition-all overflow-hidden">
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setSearchFocused(true)
                }}
                placeholder="Search courses, video lectures, tutorials, or coding problems..."
                className="flex-1 bg-transparent px-4 py-2 text-sm text-[#202124] dark:text-white placeholder:text-[#606060] dark:placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="p-1.5 text-[#606060] hover:text-[#202124] dark:hover:text-white"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-2 bg-[#F5F5F5] dark:bg-slate-800 border-l border-[#E5E7EB] dark:border-slate-700 text-[#202124] dark:text-slate-200 hover:bg-[#EAEAEA] dark:hover:bg-slate-700 transition-colors cursor-pointer"
                aria-label="Search"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Search Suggestions & Recent Searches Dropdown */}
          {searchFocused && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-[#E5E7EB] dark:border-slate-800 py-2 z-50 max-h-[70vh] overflow-y-auto">
              {!searchQuery.trim() ? (
                recentSearches.length > 0 ? (
                  <div>
                    <div className="px-4 py-1.5 flex items-center justify-between text-xs font-semibold text-[#606060] dark:text-slate-400">
                      <span>Recent Searches</span>
                      <button
                        type="button"
                        onClick={() => {
                          setRecentSearches([])
                          localStorage.removeItem(RECENT_SEARCHES_KEY)
                        }}
                        className="text-[#2563EB] hover:underline"
                      >
                        Clear
                      </button>
                    </div>
                    {recentSearches.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleSearchSubmit(item)}
                        className="w-full px-4 py-2 text-left text-sm text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-3"
                      >
                        <Clock className="w-4 h-4 text-[#606060] dark:text-slate-400 shrink-0" />
                        <span className="truncate">{item}</span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-4 py-3 text-xs text-[#606060] dark:text-slate-400">
                    Try searching for &quot;Python&quot;, &quot;Java&quot;, &quot;React&quot;, or &quot;DSA&quot;.
                  </div>
                )
              ) : (
                <div className="divide-y divide-[#E5E7EB] dark:divide-slate-800">
                  {liveSuggestions.videos.length > 0 && (
                    <div className="py-1">
                      <div className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#606060] dark:text-slate-400">
                        Video Lectures
                      </div>
                      {liveSuggestions.videos.map((v) => {
                        const cSlug = slugifySeo(v.course_name || "course") || "course"
                        const vSlug = slugifySeo(v.title) || v.video_id
                        return (
                          <button
                            key={v.video_id}
                            type="button"
                            onClick={() => {
                              saveRecentSearch(v.title)
                              setSearchFocused(false)
                              navigate(`/videos/${cSlug}/${vSlug}`)
                            }}
                            className="w-full px-4 py-2 text-left text-sm text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-3"
                          >
                            <PlaySquare className="w-4 h-4 text-[#2563EB] shrink-0" />
                            <span className="truncate flex-1">{v.title}</span>
                            {v.course_name && (
                              <span className="text-xs text-[#606060] dark:text-slate-400 shrink-0">{v.course_name}</span>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}

                  {liveSuggestions.courses.length > 0 && (
                    <div className="py-1">
                      <div className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#606060] dark:text-slate-400">
                        Courses
                      </div>
                      {liveSuggestions.courses.map((c) => (
                        <button
                          key={c.course_id}
                          type="button"
                          onClick={() => {
                            saveRecentSearch(c.name)
                            setSearchFocused(false)
                            navigate(`/courses/${c.course_id}`)
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-3"
                        >
                          <BookOpen className="w-4 h-4 text-blue-500 shrink-0" />
                          <span className="truncate flex-1">{c.name}</span>
                          <span className="text-xs text-[#606060] dark:text-slate-400 shrink-0">{c.type}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {liveSuggestions.pages.length > 0 && (
                    <div className="py-1 border-b border-[#E5E7EB] dark:border-slate-800">
                      <div className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#606060] dark:text-slate-400">
                        Lessons &amp; Pages
                      </div>
                      {liveSuggestions.pages.map((pg) => (
                        <button
                          key={pg.page_id}
                          type="button"
                          onClick={() => {
                            saveRecentSearch(pg.title)
                            setSearchFocused(false)
                            navigate(pg.url_path)
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-3"
                        >
                          <BookOpen className="w-4 h-4 text-[#2563EB] shrink-0" />
                          <span className="truncate flex-1">{pg.title}</span>
                          <span className="text-xs text-[#606060] dark:text-slate-400 shrink-0 truncate max-w-[120px]">
                            {pg.course_title}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {liveSuggestions.problems.length > 0 && (
                    <div className="py-1">
                      <div className="px-4 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#606060] dark:text-slate-400">
                        Coding Challenges
                      </div>
                      {liveSuggestions.problems.map((p) => (
                        <button
                          key={p.problem_id}
                          type="button"
                          onClick={() => {
                            saveRecentSearch(p.title)
                            setSearchFocused(false)
                            navigate(`/practice`)
                          }}
                          className="w-full px-4 py-2 text-left text-sm text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-3"
                        >
                          <Code2 className="w-4 h-4 text-purple-500 shrink-0" />
                          <span className="truncate flex-1">{p.title}</span>
                          <span className="text-xs text-[#606060] dark:text-slate-400 shrink-0">{p.difficulty}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleSearchSubmit()}
                    className="w-full px-4 py-2.5 text-left text-sm font-medium text-[#2563EB] hover:bg-[#F5F5F5] dark:hover:bg-slate-800 flex items-center gap-2"
                  >
                    <Search className="w-4 h-4" />
                    <span>Search all results for &quot;{searchQuery.trim()}&quot;</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Trigger */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-full text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 transition-colors"
            aria-label="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Ask AI Button */}
          {onOpenAi && (
            <button
              type="button"
              onClick={onOpenAi}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold bg-[#EFF6FF] dark:bg-blue-950/60 text-[#1E40AF] dark:text-blue-300 hover:bg-[#DBEAFE] dark:hover:bg-blue-900/60 border border-[#2563EB]/30 transition-colors cursor-pointer"
              title="Open SkilTrix AI Learning Assistant"
            >
              <Sparkles className="w-4 h-4 text-[#2563EB]" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>
          )}

          {/* Quick Create / CodeLab */}
          <Link
            to="/codelab"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold bg-[#F5F5F5] dark:bg-slate-800 text-[#202124] dark:text-slate-100 hover:bg-[#EAEAEA] dark:hover:bg-slate-700 border border-[#E5E7EB] dark:border-slate-700 transition-colors"
            title="Open Online CodeLab"
          >
            <Plus className="w-4 h-4 text-[#2563EB]" />
            <span>CodeLab</span>
          </Link>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="p-2 rounded-full text-[#606060] dark:text-slate-300 hover:text-[#202124] dark:hover:text-white hover:bg-[#F5F5F5] dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Toggle dark mode"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
          </button>

          {isSignedIn ? (
            <>
              {/* Notifications */}
              <div ref={notifRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev)
                    setProfileOpen(false)
                  }}
                  className="relative p-2 rounded-full text-[#606060] dark:text-slate-300 hover:text-[#202124] dark:hover:text-white hover:bg-[#F5F5F5] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full" />
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-[#E5E7EB] dark:border-slate-800 py-2 z-50">
                    <div className="px-4 py-2 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
                      <span className="font-semibold text-[#202124] dark:text-white text-sm">
                        Notifications
                      </span>
                      <Link
                        to="/notifications"
                        className="text-xs text-[#2563EB] hover:underline font-medium"
                        onClick={() => setNotifOpen(false)}
                      >
                        View all
                      </Link>
                    </div>
                    {recentNotifications.length === 0 ? (
                      <div className="px-4 py-5 text-center text-xs text-[#606060] dark:text-slate-400">
                        No notifications yet.
                      </div>
                    ) : (
                      recentNotifications.map((n) => (
                        <div
                          key={n.id}
                          className="px-4 py-3 hover:bg-[#F5F5F5] dark:hover:bg-slate-800/60 flex gap-3 items-start"
                        >
                          <span className={`w-8 h-8 rounded-lg ${n.color} flex items-center justify-center shrink-0`}>
                            {n.icon}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm text-[#202124] dark:text-slate-200 line-clamp-2">{n.text}</p>
                            <p className="text-xs text-[#606060] dark:text-slate-500 mt-0.5">{n.time}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Profile Menu */}
              <div ref={profileRef} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((prev) => !prev)
                    setNotifOpen(false)
                  }}
                  className="flex items-center gap-1.5 p-1 rounded-full hover:bg-[#F5F5F5] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Profile menu"
                >
                  <div className="w-8 h-8 rounded-full bg-[#2563EB] flex items-center justify-center text-white text-xs font-bold shadow-xs">
                    {userInitials || "L"}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-[#606060] dark:text-slate-400 hidden sm:block" />
                </button>
                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-[#E5E7EB] dark:border-slate-800 py-2 z-50">
                    <div className="px-4 py-3 border-b border-[#E5E7EB] dark:border-slate-800">
                      <p className="text-sm font-semibold text-[#202124] dark:text-white truncate">{userName}</p>
                      <p className="text-xs text-[#606060] dark:text-slate-400 truncate">
                        {String(user?.email ?? "")}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-xs bg-[#EFF6FF] dark:bg-blue-950/80 text-[#1E40AF] dark:text-blue-300 px-2 py-0.5 rounded-full font-semibold">
                          Level {levelInfo.level}
                        </span>
                        <span className="text-xs text-[#606060] dark:text-slate-400 flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-amber-500" />
                          <span>{dynamicStreak}d streak</span>
                        </span>
                      </div>
                    </div>
                    {[
                      { label: "My Profile", to: "/profile", icon: <User className="w-4 h-4" /> },
                      { label: "Learning Dashboard", to: "/dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
                      { label: "Progress & Stats", to: "/progress", icon: <BarChart3 className="w-4 h-4" /> },
                      { label: "Account Settings", to: "/profile", icon: <Settings className="w-4 h-4" /> },
                    ].map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800"
                      >
                        <span className="text-[#606060] dark:text-slate-400">{item.icon}</span>
                        <span>{item.label}</span>
                      </Link>
                    ))}
                    <div className="border-t border-[#E5E7EB] dark:border-slate-800 mt-1">
                      <button
                        type="button"
                        onClick={logoutUser}
                        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void login()}
                className="px-3.5 py-1.5 text-sm font-semibold text-[#202124] dark:text-slate-200 hover:bg-[#F5F5F5] dark:hover:bg-slate-800 rounded-full border border-[#E5E7EB] dark:border-slate-700 transition-colors cursor-pointer"
              >
                Sign In
              </button>
              <a
                href={accountsSignUpUrl}
                className="hidden sm:inline-flex items-center justify-center px-4 py-1.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-full shadow-xs transition-colors"
              >
                Get Started
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="md:hidden bg-white dark:bg-[#0f0f0f] border-b border-[#E5E7EB] dark:border-slate-800 px-3 py-2.5">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleSearchSubmit()
            }}
            className="flex items-center gap-2"
          >
            <div className="flex-1 flex items-center rounded-full border border-[#E5E7EB] dark:border-slate-700 bg-[#F5F5F5] dark:bg-slate-900 px-3 py-1.5">
              <Search className="w-4 h-4 text-[#606060] mr-2 shrink-0" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search SkilTrix..."
                className="flex-1 bg-transparent text-sm text-[#202124] dark:text-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="p-2 text-[#606060] dark:text-slate-300"
              aria-label="Close search"
            >
              <X className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}
    </header>
  )
}
