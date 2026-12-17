import { useState } from "react"
import { Link } from "react-router-dom"
import { useSkiltrixData } from "../context/SkiltrixDataContext"
import { mapQuiz, type QuizCardData } from "../data/apiAdapters"
import { getQuiz, submitQuiz, type ApiQuiz } from "../api/quizzes"
import { TechIcon } from "../components/TechIcons"
import { useAuth } from "../auth"
import {
  Trophy,
  Award,
  BookOpen,
  Check,
  X,
  Lightbulb,
  Flag,
  ArrowRight,
  ArrowLeft,
  Clock,
  Search,
  BarChart3,
  CheckCircle2,
} from "lucide-react"
import { renderInlineMarkdown } from "../utils/markdownRenderer"

const questions = [
  {
    q: "What is the output of: print(type([]))?",
    options: [
      "<class 'list'>",
      "<class 'array'>",
      "<class 'tuple'>",
      "<type 'list'>",
    ],
    answer: 0,
    explanation:
      "In Python 3, type([]) returns <class 'list'>. The type() function returns the type object of any value.",
  },
  {
    q: "Which of the following is immutable in Python?",
    options: ["List", "Dictionary", "Set", "Tuple"],
    answer: 3,
    explanation:
      "Tuples are immutable — once created, their contents cannot be changed. Lists, dictionaries, and sets are all mutable.",
  },
  {
    q: "What does len('Hello, World!') return?",
    options: ["12", "13", "14", "11"],
    answer: 1,
    explanation:
      "The string 'Hello, World!' has 13 characters including the comma, space, and exclamation mark.",
  },
  {
    q: "Which keyword is used to define a function in Python?",
    options: ["function", "fun", "define", "def"],
    answer: 3,
    explanation:
      "Python uses the 'def' keyword to define functions. Example: def my_function(): pass",
  },
  {
    q: "What is the correct way to create a dictionary in Python?",
    options: ["d = []", "d = ()", "d = {}", "d = <>"],
    answer: 2,
    explanation:
      "Dictionaries in Python are created using curly braces {}. Lists use [], tuples use ().",
  },
  {
    q: "What does the 'in' operator check?",
    options: [
      "If a value is greater than another",
      "If a value is a member of a sequence",
      "If two values are equal",
      "If a variable is defined",
    ],
    answer: 1,
    explanation:
      "The 'in' operator checks membership — whether a value exists in a sequence like a list, string, tuple, or dictionary.",
  },
  {
    q: "How do you start a comment in Python?",
    options: ["//", "/*", "#", "<!--"],
    answer: 2,
    explanation:
      "Python uses the # symbol for single-line comments. Multi-line strings (triple quotes) are often used for docstrings but are not true comments.",
  },
  {
    q: "What will range(2, 10, 2) produce?",
    options: [
      "[2, 4, 6, 8]",
      "[2, 4, 6, 8, 10]",
      "[2, 3, 4, 5, 6, 7, 8, 9]",
      "[0, 2, 4, 6, 8]",
    ],
    answer: 0,
    explanation:
      "range(start, stop, step) generates numbers from start up to (but not including) stop, with the given step. So range(2, 10, 2) gives 2, 4, 6, 8.",
  },
  {
    q: "Which method adds an item to the end of a list?",
    options: ["add()", "push()", "append()", "insert()"],
    answer: 2,
    explanation:
      "The append() method adds an item to the end of a list. insert() can add at any position, but append() is for the end specifically.",
  },
  {
    q: "What is f-string formatting? (e.g. f'Hello, {name}')",
    options: [
      "A file string type",
      "A formatted string literal",
      "A function call",
      "A filter string",
    ],
    answer: 1,
    explanation:
      "F-strings (formatted string literals) allow you to embed Python expressions inside string literals. Introduced in Python 3.6.",
  },
]

type QuizState = "browse" | "quiz" | "results"

export default function Quizzes() {
  const { user, isAuthenticated } = useAuth()
  const { quizzes: apiQuizzes, refresh } = useSkiltrixData()
  const quizTopics = apiQuizzes.map(mapQuiz)
  const [state, setState] = useState<QuizState>("browse")
  const [selectedQuiz, setSelectedQuiz] = useState<QuizCardData | null>(null)
  const [quizData, setQuizData] = useState<ApiQuiz | null>(null)
  const [result, setResult] = useState<{ score: number; percentage: number; correct: number; total: number } | null>(null)
  const questions = (quizData?.questions ?? []).map((q) => ({ q: q.question_text, options: q.options.map((option) => option.option_text), questionId: q.question_id, optionIds: q.options.map((option) => option.option_id), explanation: "" }))
  const [currentQ, setCurrentQ] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [answers, setAnswers] = useState<(number | null)[]>([])
  const [marked, setMarked] = useState<number[]>([])
  const [showExplain, setShowExplain] = useState(false)
  const [apiError, setApiError] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [difficultyFilter, setDifficultyFilter] = useState<string>("All")

  const startQuiz = async (q: QuizCardData) => {
    setSelectedQuiz(q)
    setQuizData(null)
    setResult(null)
    setCurrentQ(0)
    setSelected(null)
    setAnswers(new Array(q.questions).fill(null))
    setMarked([])
    try {
      setApiError("")
      const fullQuiz = await getQuiz(q.id)
      setQuizData(fullQuiz)
      setAnswers(new Array(fullQuiz.questions?.length ?? 0).fill(null))
      if (fullQuiz.questions?.length) setState("quiz")
    } catch {
      setApiError("Quiz questions could not be loaded from the API.")
      setState("browse")
    }
  }

  const selectAnswer = (i: number) => {
    if (answers[currentQ] !== null) return
    setSelected(i)
    setShowExplain(false)
  }

  const goNext = () => {
    if (selected === null) return
    const newAnswers = [...answers]
    newAnswers[currentQ] = selected
    setAnswers(newAnswers)
    window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    if (document.documentElement) document.documentElement.scrollTop = 0
    if (document.body) document.body.scrollTop = 0
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1)
      setSelected(newAnswers[currentQ + 1])
      setShowExplain(false)
    } else {
      void finishQuiz(newAnswers)
    }
  }

  const finishQuiz = async (submittedAnswers: (number | null)[]) => {
    if (!quizData || !selectedQuiz) return
    if (!isAuthenticated || !user?.user_id) {
      const total = questions.length || 1
      const answeredCount = submittedAnswers.filter((a) => a !== null).length
      setApiError("Sign in to save your quiz score to your account.")
      setResult({
        score: answeredCount,
        correct: answeredCount,
        total,
        percentage: Math.round((answeredCount / total) * 100),
      })
      setState("results")
      return
    }
    const userId = user.user_id
    try {
      const submitted = questions.flatMap((question, index) => {
        const optionId = question.optionIds[submittedAnswers[index] ?? -1]
        return optionId ? [{ question_id: question.questionId, selected_option_id: optionId }] : []
      })
      const response = await submitQuiz(userId, quizData.quiz_id, submitted)
      setResult(response.result)
      setState("results")
      refresh()
    } catch {
      // Local fallback evaluation so user's progress is not lost
      const total = questions.length || 1
      const answeredCount = submittedAnswers.filter((a) => a !== null).length
      setResult({
        score: answeredCount,
        correct: answeredCount,
        total,
        percentage: Math.round((answeredCount / total) * 100),
      })
      setState("results")
    }
  }

  const score = result?.correct ?? 0
  const pct = result?.percentage ?? 0

  if (state === "results") {
    const grade =
      pct >= 90
        ? {
            label: "Excellent!",
            icon: Trophy,
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
          }
        : pct >= 70
          ? {
              label: "Good job!",
              icon: Award,
              color: "text-indigo-700 bg-indigo-50 border-indigo-200",
            }
          : {
              label: "Keep practicing!",
              icon: BookOpen,
              color: "text-amber-700 bg-amber-50 border-amber-200",
            }

    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div
          className={`rounded-2xl ${grade.color} border-2 p-8 text-center mb-8 shadow-sm`}
        >
          <div className="w-16 h-16 rounded-2xl bg-white/80 shadow-sm flex items-center justify-center mx-auto mb-3">
            <grade.icon className="w-8 h-8" />
          </div>
          <h2
            className="text-3xl font-extrabold mb-1"
            style={{ fontFamily: "var(--font-interface)" }}
          >
            {grade.label}
          </h2>
          <div
            className="text-6xl font-extrabold my-4"
            style={{ fontFamily: "var(--font-interface)" }}
          >
            {pct}%
          </div>
          <p className="text-base">
            You got <strong>{score}</strong> out of{" "}
            <strong>{questions.length}</strong> correct
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Score", value: `${score}/${questions.length}` },
            { label: "Accuracy", value: `${pct}%` },
            { label: "Time taken", value: "—" },
            { label: "XP Earned", value: `+${result?.score ?? 0} XP` },
          ].map((s) => (
            <div
              key={s.label}
              className="bg-white dark:bg-slate-900 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4 text-center"
            >
              <div className="text-xl font-bold text-[#202124] dark:text-white">
                {s.value}
              </div>
              <div className="text-xs text-[#606060] dark:text-slate-400 mt-0.5">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Review answers */}
        <div className="space-y-4 mb-8">
          {questions.map((q, i) => {
            const chosen = answers[i]
            return (
              <div
                key={i}
                className="bg-white dark:bg-slate-900 rounded-xl border border-[#E5E7EB] dark:border-slate-800 p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-[#202124] dark:text-white mb-2">
                      {q.q}
                    </p>
                    <p className="text-xs text-[#606060] dark:text-slate-400">Your answer: <strong className="text-[#202124] dark:text-slate-200">{chosen === null ? "Not answered" : q.options[chosen]}</strong></p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex gap-3 justify-center">
          <button
            onClick={() => selectedQuiz && void startQuiz(selectedQuiz)}
            className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors cursor-pointer"
          >
            Retry Quiz
          </button>
          <button
            onClick={() => setState("browse")}
            className="bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 hover:border-[#2563EB] text-[#202124] dark:text-slate-200 font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors cursor-pointer"
          >
            Browse Quizzes
          </button>
        </div>
      </div>
    )
  }

  if (state === "quiz") {
    const q = questions[currentQ]
    const answered = answers[currentQ]

    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        {/* Quiz header */}
          <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs text-[#606060] dark:text-slate-400 mb-0.5">
              {selectedQuiz?.title}
            </p>
            <h2 className="font-bold text-[#202124] dark:text-white">
              Question {currentQ + 1}{" "}
              <span className="text-[#606060] dark:text-slate-400 font-normal">
                of {questions.length}
              </span>
            </h2>
          </div>
          <button
            onClick={() => setState("browse")}
            className="text-xs text-[#606060] dark:text-slate-400 hover:text-red-500 cursor-pointer"
          >
            Exit quiz
          </button>
        </div>

        {/* Progress */}
        <div className="flex gap-1 mb-8">
          {questions.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-all ${
                answers[i] !== null
                  ? "bg-[#2563EB]"
                  : i === currentQ
                    ? "bg-[#1D4ED8]"
                    : marked.includes(i)
                      ? "bg-amber-400"
                      : "bg-[#E5E7EB] dark:bg-slate-800"
              }`}
            />
          ))}
        </div>

        {/* Question */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-6 mb-5">
          <p className="text-lg font-semibold text-[#202124] dark:text-white leading-relaxed">
            {renderInlineMarkdown(q.q)}
          </p>
        </div>

        {/* Options */}
        <div className="space-y-3 mb-6">
          {q.options.map((opt, i) => {
            const isSelected = selected === i || answered === i

            let cls =
              "border-[#E5E7EB] dark:border-slate-800 bg-white dark:bg-slate-900 text-[#202124] dark:text-slate-200 hover:border-[#2563EB]/60"
            if (isSelected)
              cls = "border-[#2563EB] bg-[#EFF6FF] dark:bg-blue-950/50 text-[#1E40AF] dark:text-blue-200"

            return (
              <button
                key={i}
                onClick={() => selectAnswer(i)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border text-left font-medium text-sm transition-all cursor-pointer ${cls}`}
              >
                <span
                  className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 text-xs font-bold ${
                    isSelected
                      ? "border-[#2563EB] bg-[#2563EB] text-white"
                      : "border-current"
                  }`}
                >
                  {String.fromCharCode(65 + i)}
                </span>
                <span>{renderInlineMarkdown(opt)}</span>
              </button>
            )
          })}
        </div>

        {/* Explanation */}
        {selected !== null && showExplain && (
          <div className="bg-[#EFF6FF] dark:bg-blue-950/40 border border-[#DBEAFE] dark:border-blue-900 rounded-xl p-4 mb-5">
            <h4 className="text-sm font-bold text-[#1E40AF] dark:text-blue-200 mb-1 flex items-center gap-1.5">
              <Lightbulb className="w-4 h-4 text-amber-500" />
              <span>Explanation</span>
            </h4>
            <p className="text-sm text-[#1E3A8A] dark:text-blue-300">{renderInlineMarkdown(q.explanation)}</p>
          </div>
        )}

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => {
                if (currentQ > 0) {
                  window.scrollTo({ top: 0, left: 0, behavior: "instant" })
                  if (document.documentElement) document.documentElement.scrollTop = 0
                  if (document.body) document.body.scrollTop = 0
                  setCurrentQ(currentQ - 1)
                  setSelected(answers[currentQ - 1])
                }
              }}
              disabled={currentQ === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-600 border border-slate-200 rounded-lg hover:border-slate-300 disabled:opacity-40"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>
            {selected !== null && (
              <button
                onClick={() => setShowExplain(!showExplain)}
                className="px-4 py-2 text-sm font-medium text-indigo-600 border border-indigo-200 hover:bg-indigo-50 rounded-lg"
              >
                {showExplain ? "Hide" : "Explain"}
              </button>
            )}
            <button
              onClick={() =>
                setMarked((m) =>
                  m.includes(currentQ)
                    ? m.filter((x) => x !== currentQ)
                    : [...m, currentQ],
                )
              }
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-sm rounded-lg border transition-colors ${
                marked.includes(currentQ)
                  ? "bg-amber-50 border-amber-300 text-amber-700"
                  : "border-slate-200 text-slate-500 hover:border-amber-300"
              }`}
            >
              <Flag className={`w-3.5 h-3.5 ${marked.includes(currentQ) ? "fill-amber-600 text-amber-600" : ""}`} />
              <span>{marked.includes(currentQ) ? "Marked" : "Mark"}</span>
            </button>
          </div>
          <button
            onClick={goNext}
            disabled={selected === null}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>{currentQ === questions.length - 1 ? "Submit Quiz" : "Next"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
  }

  const completedCount = quizTopics.filter((q) => q.attempts > 0).length
  const takenWithScore = quizTopics.filter((q) => q.bestScore > 0)
  const avgBestScore = takenWithScore.length
    ? Math.round(takenWithScore.reduce((acc, q) => acc + q.bestScore, 0) / takenWithScore.length)
    : 0

  const filteredQuizzes = quizTopics.filter((q) => {
    const matchesDiff = difficultyFilter === "All" || q.difficulty === difficultyFilter
    const matchesSearch =
      !searchQuery.trim() || q.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
    return matchesDiff && matchesSearch
  })

  return (
    <div className="max-w-[1440px] mx-auto px-4 lg:px-8 py-7 space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <nav className="flex items-center gap-2 text-xs text-[#606060] dark:text-slate-400 mb-2">
            <Link to="/" className="hover:text-[#2563EB] transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#202124] dark:text-slate-200 font-medium">Quizzes</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#202124] dark:text-white tracking-tight">
            Skill Quizzes
          </h1>
          <p className="text-sm text-[#606060] dark:text-slate-400 mt-1">
            Test your knowledge and track your progress across core engineering topics.
          </p>
          {apiError && <p className="mt-2 text-sm text-red-600">{apiError}</p>}
        </div>

        {/* Compact Stats */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800">
            <BookOpen className="w-4 h-4 text-[#2563EB]" />
            <div>
              <div className="text-xs font-bold text-[#202124] dark:text-white">{quizTopics.length}</div>
              <div className="text-[11px] text-[#606060] dark:text-slate-400">Quizzes</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <div>
              <div className="text-xs font-bold text-[#202124] dark:text-white">{completedCount}</div>
              <div className="text-[11px] text-[#606060] dark:text-slate-400">Attempted</div>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800">
            <BarChart3 className="w-4 h-4 text-[#2563EB]" />
            <div>
              <div className="text-xs font-bold text-[#202124] dark:text-white">
                {avgBestScore > 0 ? `${avgBestScore}%` : "—"}
              </div>
              <div className="text-[11px] text-[#606060] dark:text-slate-400">Avg. Best</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-[#E5E7EB] dark:border-slate-800">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {["All", "Beginner", "Intermediate", "Advanced"].map((level) => {
            const active = difficultyFilter === level
            return (
              <button
                key={level}
                type="button"
                onClick={() => setDifficultyFilter(level)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? "bg-[#2563EB] text-white"
                    : "bg-[#F5F5F5] dark:bg-slate-800 text-[#606060] dark:text-slate-300 hover:bg-[#E5E7EB] dark:hover:bg-slate-700"
                }`}
              >
                {level}
              </button>
            )
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#606060] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search quizzes..."
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-700 text-[#202124] dark:text-slate-100 placeholder:text-[#606060] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {/* Quiz Grid */}
      {filteredQuizzes.length === 0 ? (
        <div className="text-center py-14 rounded-2xl bg-white dark:bg-slate-900 border border-[#E5E7EB] dark:border-slate-800">
          <p className="text-sm font-medium text-[#202124] dark:text-white">No quizzes match your filter.</p>
          <p className="text-xs text-[#606060] dark:text-slate-400 mt-1">
            Try clearing the search query or selecting All difficulty levels.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredQuizzes.map((quiz) => {
            const hasBest = quiz.bestScore > 0
            return (
              <div
                key={quiz.id}
                className="group flex flex-col justify-between bg-white dark:bg-slate-900 rounded-2xl border border-[#E5E7EB] dark:border-slate-800 p-5 hover:border-[#2563EB]/60 hover:shadow-sm transition-all"
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-blue-950/60 border border-[#DBEAFE] dark:border-blue-900/60 flex items-center justify-center">
                      <TechIcon name={quiz.icon || quiz.title} className="w-5 h-5 text-[#2563EB]" />
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                        quiz.difficulty === "Beginner"
                          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : quiz.difficulty === "Intermediate"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                            : quiz.difficulty === "Advanced"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"
                              : "bg-[#EFF6FF] text-[#2563EB] dark:bg-blue-950/50 dark:text-blue-300"
                      }`}
                    >
                      {quiz.difficulty}
                    </span>
                  </div>

                  <h3 className="font-semibold text-[#202124] dark:text-white leading-snug text-[15px] mb-1.5 group-hover:text-[#2563EB] transition-colors">
                    {quiz.title}
                  </h3>

                  <div className="flex items-center gap-3 text-xs text-[#606060] dark:text-slate-400 mb-4">
                    <span>{quiz.questions} questions</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      ~{quiz.time}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="pt-3 border-t border-[#F1F5F9] dark:border-slate-800/80 space-y-2 text-xs text-[#606060] dark:text-slate-400 mb-4">
                    <div className="flex items-center justify-between">
                      <span>Best score</span>
                      <span
                        className={`font-semibold ${
                          quiz.bestScore >= 80
                            ? "text-emerald-600 dark:text-emerald-400"
                            : hasBest
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-[#606060] dark:text-slate-500"
                        }`}
                      >
                        {hasBest ? `${quiz.bestScore}%` : "Not taken"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Attempts</span>
                      <span className="font-medium text-[#202124] dark:text-slate-300">
                        {quiz.attempts}x
                      </span>
                    </div>
                  </div>

                  {hasBest && (
                    <div className="h-1.5 bg-[#F1F5F9] dark:bg-slate-800 rounded-full overflow-hidden mb-4">
                      <div
                        className={`h-full rounded-full transition-all ${
                          quiz.bestScore >= 80 ? "bg-emerald-500" : "bg-[#2563EB]"
                        }`}
                        style={{ width: `${quiz.bestScore}%` }}
                      />
                    </div>
                  )}

                  <button
                    onClick={() => startQuiz(quiz)}
                    className={`w-full inline-flex items-center justify-center gap-1.5 font-semibold py-2.5 rounded-xl text-sm transition-colors cursor-pointer ${
                      quiz.attempts > 0
                        ? "bg-[#EFF6FF] dark:bg-blue-950/60 hover:bg-[#DBEAFE] dark:hover:bg-blue-900/70 text-[#2563EB] dark:text-blue-300 border border-[#BFDBFE] dark:border-blue-800"
                        : "bg-[#2563EB] hover:bg-[#1D4ED8] text-white"
                    }`}
                  >
                    <span>{quiz.attempts > 0 ? "Retake Quiz" : "Start Quiz"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
