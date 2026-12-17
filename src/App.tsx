import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react"
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useSearchParams, useParams, useLocation } from "react-router-dom"
import Layout from "./components/Layout"
import RouteTitleUpdater from "./components/RouteTitleUpdater"
import { SkiltrixDataProvider, useSkiltrixData } from "./context/SkiltrixDataContext"
import { ThemeProvider } from "./context/ThemeContext"
import { getGlobalSignInUrl } from "./api/auth"
import api, { API_ORIGIN } from "./api/client"
import { AuthProvider, AuthCallback, initiateLogin } from "./auth"
import { resolveAccountsUrl } from "./auth/pkce"
import { PageActivityLogger } from "./utils/activityLogger"

// Global scroll to top on every route change
function ScrollToTop() {
  const { pathname, search } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" })
    if (document.documentElement) document.documentElement.scrollTop = 0
    if (document.body) document.body.scrollTop = 0
    const raf = requestAnimationFrame(() => {
      window.scrollTo(0, 0)
      if (document.documentElement) document.documentElement.scrollTop = 0
      if (document.body) document.body.scrollTop = 0
    })
    return () => cancelAnimationFrame(raf)
  }, [pathname, search])

  return null
}

// Policy redirect component
const PolicyRedirect = () => {
  useEffect(() => {
    window.location.replace("https://policies.ascentracoresolutions.com/")
  }, [])
  return null
}

// ── Lazy-loaded pages (code-split per route) ────────────────────────────────
const Home             = lazy(() => import("./pages/Home"))
const Dashboard        = lazy(() => import("./pages/Dashboard"))
const Courses          = lazy(() => import("./pages/Courses"))
const CourseDetail     = lazy(() => import("./pages/CourseDetail"))
const Compiler         = lazy(() => import("./pages/Compiler"))
const Practice         = lazy(() => import("./pages/Practice"))
const Videos           = lazy(() => import("./pages/Videos"))
const Quizzes          = lazy(() => import("./pages/Quizzes"))
const Progress         = lazy(() => import("./pages/Progress"))
const Library          = lazy(() => import("./pages/Library"))
const SearchResults    = lazy(() => import("./pages/SearchResults"))
const SkilTrixAI       = lazy(() => import("./pages/SkilTrixAI"))
const Community        = lazy(() => import("./pages/Community"))
const Internships      = lazy(() => import("./pages/Internships"))
const JobDetailPage    = lazy(() => import("./pages/JobDetailPage"))
const Interview        = lazy(() => import("./pages/Interview"))
const Profile          = lazy(() => import("./pages/Profile"))
const Notifications    = lazy(() => import("./pages/Notifications"))
const About            = lazy(() => import("./pages/About"))
const CodeLabDashboard = lazy(() => import("./pages/CodeLabDashboard"))
const CodeLabIDE       = lazy(() => import("./pages/CodeLabIDE"))
const ProjectsMarketplace = lazy(() => import("./pages/ProjectsMarketplace"))
const ProjectDetailPage   = lazy(() => import("./pages/ProjectDetailPage"))
const CertificatesPage    = lazy(() => import("./pages/CertificatesPage"))
const ABAPDashboard    = lazy(() => import("./pages/abap/ABAPDashboard"))
const ABAPStudio       = lazy(() => import("./pages/abap/ABAPStudio"))
const ABAPPricing      = lazy(() => import("./pages/abap/ABAPPricing"))
const ABAPPaymentHistory = lazy(() => import("./pages/abap/ABAPPaymentHistory"))
const ABAPCompilerLanding  = lazy(() => import("./pages/abap/ABAPCompilerLanding"))
const ABAPPractice         = lazy(() => import("./pages/abap/ABAPPractice"))
const ABAPPrograms         = lazy(() => import("./pages/abap/ABAPPrograms"))
const ABAPOOPSGuide        = lazy(() => import("./pages/abap/ABAPOOPSGuide"))
const ABAPInterview        = lazy(() => import("./pages/abap/ABAPInterview"))
const SQLPractice          = lazy(() => import("./pages/SQLPractice"))
const PHPCompilerLanding   = lazy(() => import("./pages/PHPCompilerLanding"))
const DjangoTutorials      = lazy(() => import("./pages/DjangoTutorials"))
const AssessmentView       = lazy(() => import("./pages/AssessmentView"))
const AssessmentsHub       = lazy(() => import("./pages/AssessmentsHub"))
const CodingAssessmentRunner = lazy(() => import("./pages/CodingAssessmentRunner"))
const TutorialHub          = lazy(() => import("./pages/tutorials/TutorialHub"))
const TutorialViewer       = lazy(() => import("./pages/tutorials/TutorialViewer"))
const TutorialTryEditorPage = lazy(() => import("./pages/tutorials/TutorialTryEditorPage"))
const CertificateViewPage  = lazy(() => import("./pages/tutorials/CertificateViewPage"))
const RoadmapDashboard     = lazy(() => import("./pages/roadmap/RoadmapDashboard"))
const RoadmapDetail        = lazy(() => import("./pages/roadmap/RoadmapDetail"))
const HardwareDashboard    = lazy(() => import("./pages/hardware/HardwareDashboard"))
const FirmwareIDE          = lazy(() => import("./pages/hardware/FirmwareIDE"))
const PcbWorkspace         = lazy(() => import("./pages/hardware/PcbWorkspace"))
const CircuitSimulator     = lazy(() => import("./pages/hardware/CircuitSimulator"))
const DynamicCoursePageResolver = lazy(() => import("./components/cms/DynamicCoursePageResolver"))


// ── Page-level loading skeleton ─────────────────────────────────────────────
function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
        <span className="text-sm text-slate-400">Loading…</span>
      </div>
    </div>
  )
}

function CompilerPage() {
  return (
    <Layout noFooter>
      <Compiler />
    </Layout>
  )
}

function CourseEntryResolver() {
  const { id } = useParams<{ id: string }>()
  const { courses, loading } = useSkiltrixData()
  const isCatalogCourse = Boolean(id && courses.some((item) => item.course_id === id))

  if (isCatalogCourse) {
    return (
      <Layout>
        <CourseDetail />
      </Layout>
    )
  }

  if (loading) {
    return <PageLoader />
  }

  return <DynamicCoursePageResolver />
}

const COMPILER_ROUTES = [
  "/compiler",
  "/compiler/:lang",
  "/compilers",
  "/compilers/java-compiler",
  "/compilers/python-compiler",
  "/compilers/cpp-compiler",
  "/compilers/c-compiler",
  "/compilers/javascript-compiler",
  "/compilers/sql-compiler",
  "/compilers/html-compiler",
  "/compilers/css-compiler",
  "/compilers/php-compiler",
  "/rust-compiler",
  "/go-compiler",
  "/csharp-compiler",
  "/typescript-compiler",
  "/ruby-compiler",
  "/kotlin-compiler",
  "/swift-compiler",
  "/dart-compiler",
  "/r-compiler",
  "/compilers/rust-compiler",
  "/compilers/go-compiler",
  "/compilers/csharp-compiler",
  "/compilers/typescript-compiler",
  "/compilers/ruby-compiler",
  "/compilers/kotlin-compiler",
  "/compilers/swift-compiler",
  "/compilers/dart-compiler",
  "/compilers/r-compiler",
  "/java-compiler",
  "/python-compiler",
  "/cpp-compiler",
  "/c-compiler",
  "/javascript-compiler",
  "/js-compiler",
  "/sql-compiler",
  "/html-compiler",
  "/css-compiler",
  "/php-compiler",
]

function NotFoundPage() {
  return (
    <Layout>
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
        <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-6">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="36"
            height="36"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.5}
            className="text-slate-400"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 15.804 7.5 7.5 0 0015.803 15.803z" />
          </svg>
        </div>
        <h1
          className="text-3xl font-extrabold text-slate-900 mb-3"
          style={{ fontFamily: "var(--font-interface)" }}
        >
          Page Not Found
        </h1>
        <p className="text-slate-500 mb-6 max-w-sm">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <a
          href="/"
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-xl transition-colors"
        >
          Go Home
        </a>
      </div>
    </Layout>
  )
}

function DynamicCompilerRoute() {
  const { compilerSlug, slug } = useParams<{ compilerSlug?: string; slug?: string }>()
  const target = (compilerSlug || slug || "").toLowerCase()
  if (target === "abap-oops") return <Layout><ABAPOOPSGuide /></Layout>
  if (target === "abap-compiler" || target === "abap-online-compiler") return <Layout><ABAPCompilerLanding /></Layout>
  if (target === "abap-practice") return <Layout><ABAPPractice /></Layout>
  if (target === "abap-programs") return <Layout><ABAPPrograms /></Layout>
  if (target === "abap-interview-questions") return <Layout><ABAPInterview /></Layout>
  if (target && target.endsWith("-compiler") && target !== "abap-compiler") {
    return <CompilerPage />
  }
  return <NotFoundPage />
}

function ABAPEntitlementGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ allowed: boolean; isFree?: boolean } | null>(null)
  useEffect(() => {
    api.get<{ has_access: boolean; is_free?: boolean }>("/abap/access/")
      .then(({ data }) => setState({ allowed: data.has_access, isFree: data.is_free }))
      .catch(() => setState({ allowed: false, isFree: false }))
  }, [])
  if (state === null) return <PageLoader />
  if (state.allowed) return <>{children}</>

  // When free access has activated and user is unauthenticated, redirect straight to login
  // so upon login the user immediately opens the SAP ABAP editor without seeing pricing.
  if (state.isFree) {
    window.location.assign(getGlobalSignInUrl(window.location.pathname || "/abap"))
    return <PageLoader />
  }

  return <Navigate to="/abap/pricing" replace />
}

function ABAPEditorDirect() {
  const navigate = useNavigate()
  useEffect(() => {
    api.get<Array<{ project_id: string }>>("/abap/projects/")
      .then(({ data }) => {
        if (data && data.length > 0) {
          navigate(`/abap/studio/${data[0].project_id}`, { replace: true })
        } else {
          api.post<{ project_id: string }>("/abap/projects/", {
            title: "Z_MAIN_ABAP_REPORT",
            package_name: "$TMP",
            execution_mode: "simulator",
            description: "Default ABAP workspace",
          }).then((res) => {
            navigate(`/abap/studio/${res.data.project_id}`, { replace: true })
          }).catch(() => {
            navigate("/abap", { replace: true })
          })
        }
      })
      .catch(() => navigate("/abap", { replace: true }))
  }, [navigate])

  return <PageLoader />
}

function RedirectToGlobalSignIn() {
  const [searchParams] = useSearchParams()
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    const storedReturnTo = (() => {
      try {
        return sessionStorage.getItem("sso_return_to")
      } catch {
        return null
      }
    })()
    const requestedReturnTo = searchParams.get("returnTo") || storedReturnTo || "/"
    let safeReturnTo = requestedReturnTo.startsWith("/")
      && !requestedReturnTo.startsWith("//")
      && !requestedReturnTo.includes("\\")
      ? requestedReturnTo
      : "/"
    if (/^\/(login|signup|auth)(\/|\?|$)/i.test(safeReturnTo)) {
      safeReturnTo = "/"
    }
    void initiateLogin({
      clientId: "skiltrix",
      accountsPortalUrl: resolveAccountsUrl(import.meta.env.VITE_ACCOUNTS_URL),
      apiBaseUrl: API_ORIGIN,
      redirectUri: `${window.location.origin}/auth/callback`,
    }, safeReturnTo)
  }, [searchParams])

  return <PageLoader />
}

const SEO_ROUTES: Array<{
  match: (path: string) => boolean;
  title: (path: string) => string;
  description: string;
}> = [
  {
    match: (p) => p === '/',
    title: () => 'SkilTrix — Interactive Coding Courses, Online Compilers & Career Prep',
    description: 'Master programming with structured courses, hands-on video lectures, online compilers, SQL labs, and coding assessments on SkilTrix.',
  },
  {
    match: (p) => p === '/courses',
    title: () => 'Programming Courses & Curated Syllabi | SkilTrix',
    description: 'Explore free and pro programming courses with video lectures, theory guides, and real-world projects on SkilTrix.',
  },
  {
    match: (p) => p === '/videos',
    title: () => 'Video Lectures & Coding Walkthroughs | SkilTrix',
    description: 'Watch step-by-step coding video lectures across Java, Python, Android Studio, PyTorch, and web development.',
  },
  {
    match: (p) => p.startsWith('/tutorials'),
    title: (p) => {
      const parts = p.split('/').filter(Boolean);
      if (parts.length >= 3) {
        const lesson = parts[2].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        const track = parts[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return `${lesson} — ${track} Tutorial | SkilTrix`;
      }
      if (parts.length === 2) {
        const track = parts[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return `${track} Tutorials & Interactive Guide | SkilTrix`;
      }
      return 'Interactive Coding Tutorials & Guides | SkilTrix';
    },
    description: 'Learn programming step by step with interactive tutorials, code examples, and live try-it-yourself editors on SkilTrix.',
  },
  {
    match: (p) => p.startsWith('/roadmaps'),
    title: (p) => {
      const parts = p.split('/').filter(Boolean);
      if (parts.length >= 2) {
        const key = parts[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return `${key} Developer Roadmap | SkilTrix`;
      }
      return 'Developer Learning Roadmaps & Career Tracks | SkilTrix';
    },
    description: 'Follow structured developer career roadmaps with curated skills, milestones, and practice tracks.',
  },
  {
    match: (p) => p.startsWith('/assessments') || p.startsWith('/assessment') || p.startsWith('/codelab/assessment'),
    title: () => 'Coding Assessments & Technical Tests | SkilTrix',
    description: 'Take timed coding assessments, debugging challenges, and technical tests with live evaluation on SkilTrix.',
  },
  {
    match: (p) => p.startsWith('/codelab'),
    title: () => 'CodeLab IDE & Cloud Coding Workspace | SkilTrix',
    description: 'Write, run, and test multi-file coding projects directly in the browser with SkilTrix CodeLab.',
  },
  {
    match: (p) => p.startsWith('/hardware'),
    title: () => 'Embedded Firmware IDE & Circuit Simulator | SkilTrix',
    description: 'Design circuits, inspect PCBs, and program embedded firmware online with SkilTrix Hardware Lab.',
  },
  {
    match: (p) => p === '/sql-practice',
    title: () => 'Interactive SQL Practice & Query Lab | SkilTrix',
    description: 'Practice SQL queries, joins, aggregations, and database problems interactively online.',
  },
  {
    match: (p) => p === '/php-guide' || p === '/php-tutorials',
    title: () => 'PHP Programming Guide & Online Compiler | SkilTrix',
    description: 'Learn PHP syntax, backend scripting, and web fundamentals with live examples on SkilTrix.',
  },
  {
    match: (p) => p === '/django-tutorials',
    title: () => 'Django Backend Tutorials & REST APIs | SkilTrix',
    description: 'Build production Django web apps, models, views, and REST APIs with hands-on tutorials.',
  },
  {
    match: (p) => p.startsWith('/abap') || p.startsWith('/compilers/abap'),
    title: () => 'SAP ABAP Online Studio, Practice & Interview Prep | SkilTrix',
    description: 'Practice SAP ABAP programming, OOPS concepts, and interview questions with the SkilTrix ABAP Studio.',
  },
  {
    match: (p) => p.startsWith('/compilers'),
    title: (p) => {
      const parts = p.split('/').filter(Boolean);
      if (parts.length >= 2) {
        const slug = parts[1].replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        return `${slug} Online Compiler & Editor | SkilTrix`;
      }
      return 'Online Code Compilers — Python, Java, C++, JS & More | SkilTrix';
    },
    description: 'Run Python, Java, C, C++, JavaScript, TypeScript, SQL, PHP, and ABAP code online with SkilTrix Compilers.',
  },
  {
    match: (p) => p === '/quizzes',
    title: () => 'Programming Quizzes & Skill Tests | SkilTrix',
    description: 'Test your programming knowledge with interactive multiple-choice quizzes and instant scoring.',
  },
  {
    match: (p) => p === '/interview',
    title: () => 'Technical Interview & Internship Prep | SkilTrix',
    description: 'Prepare for software engineering interviews and explore internship opportunities on SkilTrix.',
  },
  {
    match: (p) => p === '/community',
    title: () => 'Developer Community & Discussions | SkilTrix',
    description: 'Ask questions, share projects, and learn alongside developers in the SkilTrix community.',
  },
  {
    match: (p) => p === '/dashboard',
    title: () => 'Learning Dashboard | SkilTrix',
    description: 'Track your enrolled courses, coding progress, and recent learning activity on SkilTrix.',
  },
  {
    match: (p) => p === '/progress',
    title: () => 'Learning Progress & Analytics | SkilTrix',
    description: 'Monitor your completed lessons, quiz scores, and coding milestones on SkilTrix.',
  },
  {
    match: (p) => p === '/profile' || p.startsWith('/profile/'),
    title: () => 'Profile & Achievements | SkilTrix',
    description: 'View SkilTrix learner profile, skills, earned badges, and completed courses.',
  },
  {
    match: (p) => p === '/notifications',
    title: () => 'Notifications | SkilTrix',
    description: 'View your course updates, assessment reminders, and platform notifications on SkilTrix.',
  },
  {
    match: (p) => p === '/about',
    title: () => 'About SkilTrix — Ascentracore Solutions',
    description: 'Learn about SkilTrix by Ascentracore Solutions and our mission to make coding education accessible.',
  },
];

function SeoRouteManager() {
  const { pathname } = useLocation();
  useEffect(() => {
    const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    if (clean.startsWith('/courses/') && clean !== '/courses') {
      return; // Handled dynamically by CoursePageShell & DynamicCoursePageResolver
    }
    const matched = SEO_ROUTES.find((r) => r.match(clean));
    if (matched) {
      document.title = matched.title(clean);
      const meta = document.querySelector('meta[name="description"]');
      if (meta) {
        meta.setAttribute('content', matched.description);
      }
    }
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <PageActivityLogger />
        <SeoRouteManager />
        <RouteTitleUpdater />
        <ScrollToTop />
        <AuthProvider config={{ clientId: "skiltrix" }}>
          <SkiltrixDataProvider>
          <Suspense fallback={<PageLoader />}>
          <Routes>
            {/* Full-screen IDE layout — no outer Layout */}
            <Route path="/codelab/project/:projectId" element={<CodeLabIDE />} />
            <Route path="/hardware/ide/:projectId" element={<FirmwareIDE />} />
            <Route path="/hardware/pcb/:projectId" element={<PcbWorkspace />} />
            <Route path="/hardware/simulator" element={<CircuitSimulator />} />
            <Route path="/hardware/simulator/:projectId" element={<CircuitSimulator />} />
            <Route
              path="/hardware"
              element={
                <Layout>
                  <HardwareDashboard />
                </Layout>
              }
            />
            <Route
              path="/assessments"
              element={
                <Layout>
                  <AssessmentsHub />
                </Layout>
              }
            />
            <Route path="/assessments/coding/:assessmentId" element={<CodingAssessmentRunner />} />
            <Route path="/codelab/assessment/:assessmentId" element={<CodingAssessmentRunner />} />
            <Route path="/assessment/:assessmentId" element={<CodingAssessmentRunner />} />
            <Route path="/assessment/legacy/:assessmentId" element={<AssessmentView />} />
            <Route
              path="/codelab"
              element={
                <Layout>
                  <CodeLabDashboard />
                </Layout>
              }
            />

            {/* SAP ABAP Lab */}
            <Route path="/abap/pricing" element={<Layout><ABAPPricing /></Layout>} />
            <Route path="/abap/payments" element={<Layout><ABAPPaymentHistory /></Layout>} />
            <Route path="/abap/editor" element={<ABAPEntitlementGate><ABAPEditorDirect /></ABAPEntitlementGate>} />
            <Route path="/abap/studio/:projectId" element={<ABAPEntitlementGate><ABAPStudio /></ABAPEntitlementGate>} />
            <Route
              path="/abap"
              element={
                <ABAPEntitlementGate><Layout><ABAPDashboard /></Layout></ABAPEntitlementGate>
              }
            />

            {/* Compiler routes */}
            {COMPILER_ROUTES.map((path) => (
              <Route key={path} path={path} element={<CompilerPage />} />
            ))}

            <Route path="/login" element={<RedirectToGlobalSignIn />} />
            <Route path="/signup" element={<RedirectToGlobalSignIn />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* Standard Layout pages */}
            <Route path="/"            element={<Layout><Home /></Layout>} />
            <Route path="/tutorials"   element={<Layout><TutorialHub /></Layout>} />
            <Route path="/tutorials/:trackSlug" element={<Layout noFooter><TutorialViewer /></Layout>} />
            <Route path="/tutorials/:trackSlug/:lessonSlug" element={<Layout noFooter><TutorialViewer /></Layout>} />
            <Route path="/tutorials/:trackSlug/:lessonSlug/try" element={<TutorialTryEditorPage />} />
            <Route path="/certificates/:certId" element={<Layout><CertificateViewPage /></Layout>} />
            <Route path="/certificates" element={<Layout><CertificatesPage /></Layout>} />
            <Route path="/projects"    element={<Layout><ProjectsMarketplace /></Layout>} />
            <Route path="/projects/:projectKey" element={<Layout><ProjectDetailPage /></Layout>} />
            <Route path="/my-learning" element={<Layout><Dashboard /></Layout>} />
            <Route path="/roadmaps"    element={<Layout><RoadmapDashboard /></Layout>} />
            <Route path="/roadmaps/:roadmapKey" element={<Layout><RoadmapDetail /></Layout>} />
            <Route path="/roadmap"     element={<Navigate to="/roadmaps" replace />} />
            <Route path="/roadmap/:roadmapKey" element={<Navigate to="/roadmaps/:roadmapKey" replace />} />
            <Route path="/dashboard"   element={<Layout><Dashboard /></Layout>} />

            <Route path="/courses"     element={<Layout><Courses /></Layout>} />
            <Route path="/courses/:courseSlug/*" element={<DynamicCoursePageResolver />} />
            <Route path="/courses/:id" element={<CourseEntryResolver />} />
            {/* Practice section hidden - redirects to Compilers hub */}
            <Route path="/practice"    element={<Navigate to="/compilers" replace />} />
            <Route path="/videos"      element={<Layout><Videos /></Layout>} />
            <Route path="/videos/:courseSlug/:videoSlug" element={<Layout><Videos /></Layout>} />
            <Route path="/videos/:videoSlug" element={<Layout><Videos /></Layout>} />
            <Route path="/quizzes"     element={<Layout><Quizzes /></Layout>} />
            <Route path="/progress"    element={<Layout><Progress /></Layout>} />
            <Route path="/library"     element={<Layout><Library /></Layout>} />
            <Route path="/search"      element={<Layout><SearchResults /></Layout>} />
            <Route path="/ai"          element={<Layout noFooter><SkilTrixAI /></Layout>} />
            <Route path="/community"   element={<Layout><Community /></Layout>} />
            <Route path="/jobs-internships" element={<Layout><Internships /></Layout>} />
            <Route path="/jobs-internships/:jobSlug" element={<Layout><JobDetailPage /></Layout>} />
            <Route path="/internships" element={<Navigate to="/jobs-internships" replace />} />
            <Route path="/internships/:company" element={<Navigate to="/jobs-internships" replace />} />
            <Route path="/interview"   element={<Layout><Interview /></Layout>} />
            <Route path="/profile"     element={<Layout><Profile /></Layout>} />
            <Route path="/profile/:userId" element={<Layout><Profile /></Layout>} />
            <Route path="/notifications" element={<Layout><Notifications /></Layout>} />
            <Route path="/about"       element={<Layout><About /></Layout>} />


            {/* Flagship ABAP Hub & SEO Pages under /compilers/ */}
            <Route path="/compilers/abap-oops" element={<Layout><ABAPOOPSGuide /></Layout>} />
            <Route path="/compilers/abap-compiler" element={<Layout><ABAPCompilerLanding /></Layout>} />
            <Route path="/compilers/abap-online-compiler" element={<Layout><ABAPCompilerLanding /></Layout>} />
            <Route path="/compilers/abap-practice" element={<Layout><ABAPPractice /></Layout>} />
            <Route path="/compilers/abap-programs" element={<Layout><ABAPPrograms /></Layout>} />
            <Route path="/compilers/abap-interview-questions" element={<Layout><ABAPInterview /></Layout>} />

            {/* Backwards compatibility redirects for legacy root paths */}
            <Route path="/abap-oops" element={<Navigate to="/compilers/abap-oops" replace />} />
            <Route path="/abap-compiler" element={<Navigate to="/compilers/abap-compiler" replace />} />
            <Route path="/abap-online-compiler" element={<Navigate to="/compilers/abap-compiler" replace />} />
            <Route path="/abap-practice" element={<Navigate to="/compilers/abap-practice" replace />} />
            <Route path="/abap-programs" element={<Navigate to="/compilers/abap-programs" replace />} />
            <Route path="/abap-interview-questions" element={<Navigate to="/compilers/abap-interview-questions" replace />} />

            {/* Specialized Practice & Tutorials */}
            <Route path="/sql-practice" element={<Layout><SQLPractice /></Layout>} />
            <Route path="/php-guide" element={<Layout><PHPCompilerLanding /></Layout>} />
            <Route path="/php-tutorials" element={<Layout><PHPCompilerLanding /></Layout>} />
            <Route path="/django-tutorials" element={<Layout><DjangoTutorials /></Layout>} />

            {/* Dynamic slug route for any language compiler (e.g. /scala-compiler) */}
            <Route path="/compilers/:slug" element={<DynamicCompilerRoute />} />
            <Route path="/:compilerSlug" element={<DynamicCompilerRoute />} />

            {/* 404 fallback */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        </SkiltrixDataProvider>
      </AuthProvider>
    </BrowserRouter>
    </ThemeProvider>
  )
}
