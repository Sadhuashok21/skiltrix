import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../auth"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { mapCourse } from "../data/apiAdapters"
import { TechIcon } from "../components/TechIcons"
import { getUserLevelInfo, calculateDynamicStreak } from "../utils/levelSystem"
import { getStreakData } from "../api/tutorialsApi"
import { getSmartRecommendations } from "../api/ecosystem"
import {
  CheckCircle2,
  BarChart3,
  Terminal,
  MessageSquare,
  Trophy,
  BookOpen,
  Code2,
  Target,
  Play,
  Flame,
  Zap,
  Briefcase,
  Bell,
} from "lucide-react"

function ProgressBar({
  value,
  color = "bg-indigo-600",
}: {
  value: number
  color?: string
}) {
  return (
    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
      <div
        className={`h-full ${color} rounded-full transition-all duration-500`}
        style={{ width: `${value}%` }}
      />
    </div>
  )
}

const goals = [
  { text: "Complete Python Functions lesson", done: true, xp: 50 },
  { text: "Solve 3 coding problems", done: false, xp: 150, progress: "1/3" },
  { text: "Take today's quiz: Python OOP", done: false, xp: 80 },
  { text: "Watch 1 video lesson", done: true, xp: 30 },
  { text: "Post in community discussion", done: false, xp: 40 },
]

const recentActivity = [
  {
    icon: <CheckCircle2 className="w-4 h-4" />,
    text: "Completed: Python Loops",
    sub: "Python Fundamentals · Chapter 6",
    time: "1h ago",
    color: "bg-green-100 text-green-600",
  },
  {
    icon: <BarChart3 className="w-4 h-4" />,
    text: "Quiz Completed: Variables & Types",
    sub: "Score: 88% · +80 XP",
    time: "3h ago",
    color: "bg-blue-100 text-blue-600",
  },
  {
    icon: <Terminal className="w-4 h-4" />,
    text: "Solved: Valid Parentheses",
    sub: "Runtime: 45ms · Easy",
    time: "5h ago",
    color: "bg-purple-100 text-purple-600",
  },
  {
    icon: <MessageSquare className="w-4 h-4" />,
    text: "Answered a Python question",
    sub: "+3 upvotes from community",
    time: "Yesterday",
    color: "bg-amber-100 text-amber-600",
  },
  {
    icon: <Trophy className="w-4 h-4" />,
    text: "Badge Earned: 7-Day Streak",
    sub: "+100 bonus XP",
    time: "2 days ago",
    color: "bg-rose-100 text-rose-600",
  },
]

const recommended = [
  {
    type: "Course",
    icon: <BookOpen className="w-5 h-5 text-indigo-600" />,
    title: "JavaScript: The Complete Guide",
    desc: "Based on your Python progress",
    badge: "Next step",
    to: "/courses/javascript-complete",
  },
  {
    type: "IDE",
    icon: <Code2 className="w-5 h-5 text-indigo-600" />,
    title: "CodeLab Cloud IDE",
    desc: "Interactive Multi-file Workspace",
    badge: "Popular",
    to: "/codelab",
  },
  {
    type: "Quiz",
    icon: <Target className="w-5 h-5 text-indigo-600" />,
    title: "Python OOP Quiz",
    desc: "20 questions · 15 min",
    badge: "Today",
    to: "/quizzes",
  },
  {
    type: "Video",
    icon: <Play className="w-5 h-5 text-indigo-600 fill-current" />,
    title: "Understanding Recursion",
    desc: "15 min · DSA concepts",
    badge: "New",
    to: "/videos",
  },
]

export default function Dashboard() {
  const { isAuthenticated, isLoading: authLoading } = useAuth()
  const { courses: apiCourses, problems, quizzes, videos, enrollments, badges: apiBadges, profile, progress, activity } = useSkiltrixData()
  const [ecoRecs, setEcoRecs] = useState<any | null>(null)

  useEffect(() => {
    if (!isAuthenticated) return
    void getSmartRecommendations()
      .then((res) => {
        if (res?.status) setEcoRecs(res)
      })
      .catch(() => {})
  }, [isAuthenticated])

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800 rounded-2xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#EFF6FF] dark:bg-blue-950/60 text-[#2563EB] flex items-center justify-center mx-auto">
            <Trophy className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#202124] dark:text-white">
            Sign in to view your learning dashboard
          </h1>
          <p className="text-sm text-[#606060] dark:text-slate-400">
            Track your daily streak, XP points, enrolled courses, and quiz progress by signing in to your SkilTrix account.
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

  const levelInfo = getUserLevelInfo(progress, profile)
  const currentStreak = calculateDynamicStreak(progress, profile, activity)
  const courses = enrollments.map((item) => mapCourse(item.course, item.progress_percent))
  const earnedNames = (profile?.earned_badges as string[] | undefined) ?? []
  const badges = apiBadges.map((badge) => ({ name: String(badge.name ?? "Badge"), icon: String(badge.icon ?? "trophy"), earned: earnedNames.includes(String(badge.name)) }))
  const statCards = [
    { label: "Day Streak", value: String(currentStreak), icon: <Flame className="w-5 h-5 text-orange-500" />, color: "text-orange-500", sub: "Current streak" },
    { label: "XP Points", value: levelInfo.totalXp.toLocaleString(), icon: <Zap className="w-5 h-5 text-yellow-500" />, color: "text-yellow-500", sub: "Earned XP" },
    { label: "Problems Solved", value: String(progress?.problems_solved ?? 0), icon: <CheckCircle2 className="w-5 h-5 text-green-500" />, color: "text-green-500", sub: "All time" },
    { label: "Quizzes Passed", value: String(progress?.quizzes_passed ?? 0), icon: <Target className="w-5 h-5 text-indigo-500" />, color: "text-indigo-500", sub: "All time" },
  ]
  const recentActivity = activity.map((item, index) => ({
    icon: <CheckCircle2 className="w-4 h-4" />,
    text: `${item.problems_solved ?? 0} problems, ${item.quizzes_completed ?? 0} quizzes`,
    sub: `${item.minutes_spent ?? 0} minutes · ${item.xp_earned ?? 0} XP`,
    time: item.date ? new Date(String(item.date)).toLocaleDateString() : `Activity ${index + 1}`,
    color: "bg-indigo-100 text-indigo-600",
  }))
  const recommended = [
    ...apiCourses.slice(0, 1).map((course) => ({ type: "Course", icon: <BookOpen className="w-5 h-5 text-indigo-600" />, title: course.name, desc: course.type, badge: "Course", to: `/courses/${course.course_id}` })),
    ...problems.slice(0, 1).map((problem) => ({ type: "Problem", icon: <Code2 className="w-5 h-5 text-indigo-600" />, title: problem.title, desc: problem.difficulty, badge: "Practice", to: "/practice" })),
    ...quizzes.slice(0, 1).map((quiz) => ({ type: "Quiz", icon: <Target className="w-5 h-5 text-indigo-600" />, title: quiz.title, desc: `${quiz.total_questions} questions`, badge: "Quiz", to: "/quizzes" })),
    ...videos.slice(0, 1).map((video) => ({ type: "Video", icon: <Play className="w-5 h-5 text-indigo-600 fill-current" />, title: video.title, desc: video.course_name || "Video lesson", badge: "Watch", to: "/videos" })),
  ]
  const goals = [
    { text: apiCourses[0] ? `Enroll in ${apiCourses[0].name}` : "Explore the course catalog", done: enrollments.length > 0, xp: 50, progress: enrollments.length ? "Enrolled" : undefined, to: apiCourses[0] ? `/courses/${apiCourses[0].course_id}` : "/courses" },
    { text: "Build a project in CodeLab", done: Number(progress?.problems_solved ?? 0) > 0, xp: 100, to: "/codelab" },
    { text: "Pass a quiz", done: Number(progress?.quizzes_passed ?? 0) > 0, xp: 80, to: "/quizzes" },
  ]
  const completedGoals = goals.map((goal, index) => goal.done ? index : -1).filter((index) => index >= 0)

  const displayName = [profile?.user?.name, profile?.user?.lastname].filter(Boolean).join(" ") || profile?.user?.username || "Learner"

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8">
      {/* Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1
            className="text-2xl font-extrabold text-slate-900"
            style={{ fontFamily: "var(--font-interface)" }}
          >
            Welcome back, {displayName}
          </h1>
          <p className="text-slate-500 mt-1">
            You're on a {currentStreak}-day streak. Keep your momentum going!
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/abap/editor"
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-colors shadow-sm"
          >
            <Terminal className="w-4 h-4" />
            <span>ABAP Studio</span>
          </Link>
          <Link
            to="/codelab"
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-colors shadow-sm"
          >
            <Code2 className="w-4 h-4" />
            <span>CodeLab IDE</span>
          </Link>
          <Link
            to="/assessments"
            className="inline-flex items-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-colors shadow-sm"
          >
            <span>Assessments</span>
          </Link>
          <Link
            to="/compilers"
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-colors"
          >
            <span>Compilers</span>
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="bg-white rounded-xl border border-slate-200 p-5"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-2xl">{s.icon}</span>
              <span className="text-xs font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                {s.sub}
              </span>
            </div>
            <div
              className={`text-2xl font-extrabold ${s.color} mb-0.5`}
              style={{ fontFamily: "var(--font-interface)" }}
            >
              {s.value}
            </div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Continue Learning */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2
                className="font-bold text-slate-900"
                style={{ fontFamily: "var(--font-interface)" }}
              >
                Continue Learning
              </h2>
              <Link
                to="/courses"
                className="text-xs text-indigo-600 hover:underline font-medium"
              >
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {courses
                .filter((c) => c.progress > 0)
                .map((course) => (
                  <Link
                    key={course.id}
                    to={`/courses/${course.id}`}
                    className="group flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 transition-colors border border-slate-100 hover:border-indigo-100"
                  >
                    <div className="w-10 h-10 rounded-lg bg-slate-100 p-2 flex items-center justify-center shrink-0">
                      <TechIcon name={course.icon || course.technology} className="w-6 h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3
                          className="text-sm font-semibold text-slate-900 truncate group-hover:text-indigo-600"
                          style={{
                            fontFamily: "var(--font-interface)",
                          }}
                        >
                          {course.title}
                        </h3>
                        <span className="text-xs font-bold text-indigo-600 shrink-0 ml-2">
                          {course.progress}%
                        </span>
                      </div>
                      <ProgressBar value={course.progress} />
                      <p className="text-xs text-slate-400 mt-1">
                        Next: Variables & Data Types •{" "}
                        {course.lessons -
                          Math.floor(
                            (course.lessons * course.progress) / 100,
                          )}{" "}
                        lessons left
                      </p>
                    </div>
                    <div className="shrink-0 w-8 h-8 rounded-lg bg-indigo-50 group-hover:bg-indigo-600 text-indigo-600 group-hover:text-white flex items-center justify-center transition-colors">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z"
                        />
                      </svg>
                    </div>
                  </Link>
                ))}
            </div>
          </div>

          {/* Recommended */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2
              className="font-bold text-slate-900 mb-4"
              style={{ fontFamily: "var(--font-interface)" }}
            >
              Recommended For You
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {recommended.map((r) => (
                <Link
                  key={r.title}
                  to={r.to}
                  className="group flex items-start gap-3 p-3 rounded-lg border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all"
                >
                  <span className="text-xl shrink-0 mt-0.5">{r.icon}</span>
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                        {r.type}
                      </span>
                      <span className="text-xs bg-indigo-100 text-indigo-600 font-medium px-1.5 py-0.5 rounded">
                        {r.badge}
                      </span>
                    </div>
                    <p
                      className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700 leading-tight"
                      style={{ fontFamily: "var(--font-interface)" }}
                    >
                      {r.title}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">{r.desc}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Ecosystem Completion Celebrations & Next Steps */}
          {ecoRecs && ((ecoRecs.celebrations || []).length > 0 || (ecoRecs.recommended_projects || []).length > 0) && (
            <div className="bg-white rounded-xl border border-blue-200 p-5 space-y-4">
              {(ecoRecs.celebrations || []).slice(0, 2).map((cel: any, idx: number) => (
                <div key={idx} className="p-4 rounded-xl bg-blue-50/70 border border-blue-200/80">
                  <div className="text-sm font-bold text-slate-900">{cel.headline}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{cel.next_step_text}</div>
                  {cel.missing_prerequisites?.length > 0 && (
                    <div className="text-[11px] text-amber-700 mt-1">
                      Prerequisite required first: {cel.missing_prerequisites.join(", ")}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 mt-3">
                    <Link to={`/courses/${cel.recommended_course_id}`} className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold">
                      Start {cel.recommended_course_name}
                    </Link>
                    <Link to="/projects" className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold">
                      View Related Projects
                    </Link>
                  </div>
                </div>
              ))}
              {(ecoRecs.recommended_projects || []).length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Recommended Projects</h3>
                  <div className="space-y-2">
                    {ecoRecs.recommended_projects.slice(0, 3).map((pr: any) => (
                      <Link key={pr.project_id} to={`/projects/${pr.slug || pr.project_id}`} className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 hover:border-blue-300 text-xs font-semibold text-slate-800">
                        <span>{pr.title}</span>
                        <span className="text-[#2563EB]">Build →</span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Recent Activity */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2
              className="font-bold text-slate-900 mb-4"
              style={{ fontFamily: "var(--font-interface)" }}
            >
              Recent Activity
            </h2>
            <div className="space-y-3">
              {recentActivity.map((a, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 rounded-lg ${a.color} flex items-center justify-center text-sm shrink-0`}
                  >
                    {a.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {a.text}
                    </p>
                    <p className="text-xs text-slate-400">{a.sub}</p>
                  </div>
                  <span className="text-xs text-slate-400 shrink-0">
                    {a.time}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Today's Goals */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2
                className="font-bold text-slate-900"
                style={{ fontFamily: "var(--font-interface)" }}
              >
                Today's Goals
              </h2>
              <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                {completedGoals.length}/{goals.length}
              </span>
            </div>
            <ProgressBar value={(completedGoals.length / goals.length) * 100} />
            <div className="space-y-2 mt-4">
              {goals.map((g, i) => (
                <Link
                  key={i}
                  to={g.to}
                  className={`w-full flex items-start gap-3 p-2.5 rounded-lg text-left transition-colors ${
                    completedGoals.includes(i)
                      ? "bg-green-50"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                      completedGoals.includes(i)
                        ? "bg-green-500 border-green-500"
                        : "border-slate-300"
                    }`}
                  >
                    {completedGoals.includes(i) && (
                      <svg
                        className="w-3 h-3 text-white"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={3}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4.5 12.75l6 6 9-13.5"
                        />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm leading-snug ${
                        completedGoals.includes(i)
                          ? "line-through text-slate-400"
                          : "text-slate-700"
                      }`}
                    >
                      {g.text}
                    </p>
                    {g.progress && !completedGoals.includes(i) && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        {g.progress} done
                      </p>
                    )}
                  </div>
                  <span className="text-xs font-semibold text-amber-500 shrink-0">
                    +{g.xp} XP
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Level / XP */}
          <div className="bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl p-5 text-white shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold opacity-80">
                Your Level
              </span>
              <span className="text-xs bg-white/20 px-2 py-0.5 rounded-full font-medium">
                Level {levelInfo.level}
              </span>
            </div>
            <div
              className="text-3xl font-extrabold mb-1"
              style={{ fontFamily: "var(--font-interface)" }}
            >
              {levelInfo.formattedTotalXp}
            </div>
            <div className="h-2 bg-white/20 rounded-full mb-2 overflow-hidden">
              <div
                className="h-full bg-white rounded-full transition-all duration-500"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <p className="text-xs text-indigo-100">{levelInfo.formattedXpNeeded}</p>
          </div>

          {/* Badges */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2
                className="font-bold text-slate-900"
                style={{ fontFamily: "var(--font-interface)" }}
              >
                Badges
              </h2>
              <Link
                to="/progress"
                className="text-xs text-indigo-600 hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {badges.slice(0, 8).map((b) => (
                <div
                  key={b.name}
                  title={b.name}
                  className={`flex flex-col items-center gap-1 p-2 rounded-lg ${
                    b.earned ? "bg-amber-50" : "bg-slate-50 opacity-40"
                  }`}
                >
                  <TechIcon name={b.icon} className="w-5 h-5 text-amber-600" />
                  <span
                    className="text-xs text-slate-500 text-center leading-tight"
                    style={{ fontSize: "10px" }}
                  >
                    {b.name.split(" ")[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h2
              className="font-bold text-slate-900 mb-3"
              style={{ fontFamily: "var(--font-interface)" }}
            >
              Quick Access
            </h2>
            <div className="space-y-1">
              {[
                {
                  label: "Interview Questions",
                  to: "/interview",
                  icon: <Target className="w-4 h-4 text-indigo-600" />,
                },
                {
                  label: "Career Roadmaps",
                  to: "/roadmaps",
                  icon: <Briefcase className="w-4 h-4 text-indigo-600" />,
                },
                {
                  label: "Community",
                  to: "/community",
                  icon: <MessageSquare className="w-4 h-4 text-indigo-600" />,
                },
                {
                  label: "My Progress",
                  to: "/progress",
                  icon: <BarChart3 className="w-4 h-4 text-indigo-600" />,
                },
                {
                  label: "Notifications",
                  to: "/notifications",
                  icon: <Bell className="w-4 h-4 text-indigo-600" />,
                },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-50 text-sm text-slate-700 hover:text-indigo-600 transition-colors"
                >
                  <span>{link.icon}</span>
                  {link.label}
                  <svg
                    className="w-3.5 h-3.5 ml-auto text-slate-300"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.25 4.5l7.5 7.5-7.5 7.5"
                    />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
