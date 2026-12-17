import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useLocation, Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  RefreshCw,
  Layers,
  FileText,
  PlayCircle,
  Search,
  CheckCircle2,
  ChevronRight,
  FolderTree,
  FolderGit2,
  Home
} from 'lucide-react';
import Layout from '../Layout';
import CoursePageShell from './CoursePageShell';
import SEO from '../SEO';
import { getStImageUrl } from '../../utils/cdn';
import { slugifySeo } from '../../utils/seo';
import courseManifestRaw from '../../generated-courses/manifest.json';

type ManifestEntry = {
  pageId?: string;
  courseId?: string;
  courseSlug?: string;
  courseTitle?: string;
  title?: string;
  slug?: string;
  urlPath?: string;
  order?: number;
  parentId?: string | null;
  seo?: { title?: string; description?: string };
};

const courseManifest = courseManifestRaw as Record<string, ManifestEntry>;

const COURSE_SEO_DEFAULTS: Record<string, { title: string; description: string }> = {
  'android-studio': {
    title: 'Android Studio Course for Beginners | SkilTrix',
    description:
      'Learn Android Studio step by step with practical Java and XML tutorials, Android UI development, projects, examples and structured learning resources.',
  },
  'cyber-security': {
    title: 'Cyber Security Course | SkilTrix',
    description:
      'Master cyber security fundamentals, Linux, networking, ethical hacking, web application security, and defensive operations with structured SkilTrix lessons.',
  },
  'java-course': {
    title: 'Java Programming Course | SkilTrix',
    description:
      'Learn Java from scratch including syntax, OOP, data types, control flow, and practical coding examples on SkilTrix.',
  },
  'python-django': {
    title: 'Python & Django Course | SkilTrix',
    description:
      'Learn Python fundamentals and Django web development step by step with practical examples and structured modules on SkilTrix.',
  },
  python: {
    title: 'Python Programming Course | SkilTrix',
    description:
      'Learn Python programming step by step with clear tutorials, examples, and hands-on coding exercises on SkilTrix.',
  },
  sql: {
    title: 'SQL & Databases Course | SkilTrix',
    description:
      'Master SQL queries, joins, aggregations, indexing, and relational database design with structured SkilTrix tutorials.',
  },
  'git-and-github-course': {
    title: 'Git & GitHub Course | SkilTrix',
    description:
      'Learn version control with Git and GitHub including commits, branches, pull requests, and collaboration workflows on SkilTrix.',
  },
  'c-programming': {
    title: 'C Programming Course | SkilTrix',
    description:
      'Learn C programming fundamentals including variables, pointers, memory, and control structures with SkilTrix.',
  },
  'sap-abap': {
    title: 'SAP ABAP Course | SkilTrix',
    description:
      'Learn SAP ABAP development, OOPs, CDS views, and practical enterprise programming concepts on SkilTrix.',
  },
};

function formatSlugTitle(slug: string): string {
  return decodeURIComponent(slug)
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function getManifestCourseFallback(slug: string): { course: CourseOverviewData; tree: SyllabusNode[] } | null {
  const cleanSlug = (slug || '').toLowerCase().trim().replace(/^\/+|\/+$/g, '');
  if (!cleanSlug) return null;

  const prefix = `courses/${cleanSlug}/`;
  const entries = Object.entries(courseManifest)
    .filter(([key, val]) => key.toLowerCase().startsWith(prefix) || (val?.courseSlug || '').toLowerCase() === cleanSlug)
    .map(([key, val]) => {
      const pageSlug = val.slug || key.slice(prefix.length);
      const rawPath = val.urlPath || `/courses/${cleanSlug}/${pageSlug}/`;
      const normPath = rawPath.endsWith('/') ? rawPath : `${rawPath}/`;
      return {
        page_id: val.pageId || pageSlug,
        title: val.title || formatSlugTitle(pageSlug),
        slug: pageSlug,
        url_path: normPath,
        status: 'published',
        order: typeof val.order === 'number' ? val.order : 9999,
        children: [] as SyllabusNode[],
        _courseTitle: val.courseTitle,
      };
    })
    .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

  if (entries.length === 0) return null;

  const courseTitle = entries[0]._courseTitle || formatSlugTitle(cleanSlug);
  const seoDefault = COURSE_SEO_DEFAULTS[cleanSlug];

  return {
    course: {
      title: courseTitle,
      slug: cleanSlug,
      description: seoDefault?.description || `Learn ${courseTitle} step by step with structured chapters, tutorials, and practical examples on SkilTrix.`,
      category: 'Programming',
    },
    tree: entries.map(({ _courseTitle: _unused, ...node }) => node),
  };
}

// Vite dynamic glob import of all generated course pages
// E.g. /src/generated-courses/c-programming/variables/index.tsx
const pageModules = import.meta.glob('/src/generated-courses/**/index.tsx');

interface LinkedVideoItem {
  video_id: string;
  title: string;
  description?: string;
  duration?: string;
  views?: number;
  likes?: number;
  image_url?: string;
}

interface SyllabusNode {
  page_id: string;
  title: string;
  slug: string;
  url_path: string;
  status: string;
  order: number;
  children?: SyllabusNode[];
}

interface CourseOverviewData {
  title: string;
  slug: string;
  description?: string;
  category?: string;
  image?: string;
  image_url?: string;
}

export const DynamicCoursePageResolver: React.FC = () => {
  const params = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [Component, setComponent] = useState<React.ComponentType<any> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Course overview / syllabus state if this is the root course landing page
  const [isCourseOverview, setIsCourseOverview] = useState(false);
  const [courseInfo, setCourseInfo] = useState<CourseOverviewData | null>(null);
  const [syllabusTree, setSyllabusTree] = useState<SyllabusNode[]>([]);
  const [linkedVideos, setLinkedVideos] = useState<LinkedVideoItem[]>([]);
  const [linkedProjects, setLinkedProjects] = useState<any[]>([]);
  const [syllabusSearch, setSyllabusSearch] = useState('');
  const [livePage, setLivePage] = useState<{
    title: string;
    courseTitle?: string;
    seoDescription?: string;
    contentHtml: string;
    customCss?: string;
  } | null>(null);

  // Normalize current path, e.g. /courses/c-programming/variables/
  const normalizedPath = useMemo(() => {
    let p = location.pathname.toLowerCase().trim();
    if (!p.endsWith('/')) p += '/';
    return p;
  }, [location.pathname]);

  const courseSlug = params.courseSlug || params.id || '';

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);
    setIsCourseOverview(false);
    setLivePage(null);
    setComponent(null);

    const prefix = '/courses/';
    if (!normalizedPath.startsWith(prefix)) {
      setError('Invalid course path');
      setLoading(false);
      return;
    }

    const subPath = normalizedPath.slice(prefix.length).replace(/\/$/, '');
    const isRootCourseRequest = !subPath.includes('/');

    // Check if an explicit generated TSX file exists
    const targetGlob1 = `/src/generated-courses/${subPath}/index.tsx`;
    const targetGlob2 = `/src/generated-courses/${subPath}/index.tsx`.replace(/\/+/g, '/');

    const matchedKey = Object.keys(pageModules).find(k => {
      const normalizedKey = k.toLowerCase().replace(/\/+/g, '/');
      return normalizedKey === targetGlob1 || normalizedKey === targetGlob2;
    });

    const loadStaticFallback = () => {
      if (matchedKey) {
        const loader = pageModules[matchedKey];
        loader()
          .then((mod: any) => {
            if (!isMounted) return;
            const ResolvedComp = mod.default || mod.CoursePage || mod;
            setComponent(() => ResolvedComp);
            setLoading(false);
          })
          .catch((err) => {
            console.error('Failed to load generated course component:', err);
            if (!isMounted) return;
            setError('Failed to load course page component.');
            setLoading(false);
          });
      } else {
        setComponent(null);
        setError('Page not found or currently in draft status.');
        setLoading(false);
      }
    };

    if (isRootCourseRequest && courseSlug) {
      // It's the course root, e.g. /courses/android-studio/
      // Immediately render from compiled manifest.json when available so direct hits
      // and Googlebot WRS never fail with "Topic Page Not Found" on API delay/timeout.
      const manifestFallback = getManifestCourseFallback(courseSlug);
      if (manifestFallback) {
        setCourseInfo(manifestFallback.course);
        setSyllabusTree(manifestFallback.tree);
        setIsCourseOverview(true);
        setLoading(false);
      }

      const apiBase = import.meta.env.VITE_API_URL || '';
      fetch(`${apiBase}/api/cms/navigation/${courseSlug}/`)
        .then(res => {
          if (!res.ok) throw new Error('Course not found');
          return res.json();
        })
        .then(data => {
          if (!isMounted) return;
          if (data.course) {
            const cleanSlug = (data.course.slug || courseSlug).toLowerCase();
            const seoDefault = COURSE_SEO_DEFAULTS[cleanSlug];
            setCourseInfo({
              ...data.course,
              description: data.course.description || seoDefault?.description || manifestFallback?.course.description || '',
            });
            const moduleNodes: SyllabusNode[] = Array.isArray(data.modules)
              ? data.modules
                  .filter((m: any) => Array.isArray(m.items) && m.items.length > 0)
                  .map((m: any) => ({
                    page_id: m.module_id,
                    title: m.title,
                    slug: m.module_id,
                    url_path: m.items[0]?.url_path || `/courses/${cleanSlug}/`,
                    status: 'published',
                    order: m.sequence_number || 1,
                    children: m.items.map((it: any) => ({
                      page_id: it.page_id,
                      title: it.title,
                      slug: it.slug,
                      url_path: it.url_path,
                      status: it.status || 'published',
                      order: it.sequence_number || 1,
                      children: [],
                    })),
                  }))
              : [];

            const directTree = Array.isArray(data.tree) ? data.tree : [];
            if (moduleNodes.length > 0 || directTree.length > 0) {
              setSyllabusTree([...moduleNodes, ...directTree]);
            } else if (manifestFallback) {
              setSyllabusTree(manifestFallback.tree);
            }
            setLinkedVideos(Array.isArray(data.videos) ? data.videos : []);
            setLinkedProjects(Array.isArray(data.projects) ? data.projects : []);
            setIsCourseOverview(true);
            setLoading(false);
          } else if (!manifestFallback) {
            setError('Course syllabus not found.');
            setLoading(false);
          }
        })
        .catch(err => {
          console.error(err);
          if (!isMounted) return;
          if (!manifestFallback) {
            setError('Course not found or syllabus unpublished.');
            setLoading(false);
          }
        });
    } else if (courseSlug) {
      // Subpage: fetch live CMS page first so Admin edits appear immediately, then fall back to compiled TSX
      const apiBase = import.meta.env.VITE_API_URL || '';
      const findNodeByPath = (nodes: SyllabusNode[]): SyllabusNode | null => {
        for (const n of nodes) {
          const p = (n.url_path || '').toLowerCase().trim();
          const norm = p.endsWith('/') ? p : `${p}/`;
          if (norm === normalizedPath) return n;
          if (n.children && n.children.length > 0) {
            const child = findNodeByPath(n.children);
            if (child) return child;
          }
        }
        return null;
      };

      fetch(`${apiBase}/api/cms/navigation/${courseSlug}/`)
        .then(res => (res.ok ? res.json() : null))
        .then(async (navData) => {
          if (!isMounted) return;
          let matchedNode = navData?.tree ? findNodeByPath(navData.tree) : null;
          if (!matchedNode && Array.isArray(navData?.modules)) {
            for (const mod of navData.modules) {
              if (Array.isArray(mod.items)) {
                matchedNode = findNodeByPath(mod.items);
                if (matchedNode) break;
              }
            }
          }
          if (matchedNode?.page_id) {
            const pageRes = await fetch(`${apiBase}/api/cms/pages/${matchedNode.page_id}/`);
            if (pageRes.ok) {
              const pageData = await pageRes.json();
              const p = pageData?.page || pageData;
              if (p && p.content_html && p.status === 'published') {
                if (!isMounted) return;
                setLivePage({
                  title: p.title || matchedNode.title,
                  courseTitle: navData?.course?.title,
                  seoDescription: p.seo_description || '',
                  contentHtml: p.content_html,
                  customCss: p.custom_css || '',
                });
                setLoading(false);
                return;
              }
            }
          }
          loadStaticFallback();
        })
        .catch(() => {
          loadStaticFallback();
        });
    } else {
      loadStaticFallback();
    }

    return () => {
      isMounted = false;
    };
  }, [normalizedPath, courseSlug]);

  if (loading) {
    return (
      <Layout>
        <div className="min-h-[70vh] flex flex-col items-center justify-center bg-slate-50 dark:bg-[#070b13] text-slate-600 dark:text-slate-300">
          <RefreshCw size={28} className="animate-spin text-indigo-600 dark:text-indigo-500 mb-3" />
          <span className="text-sm font-medium">Loading course syllabus...</span>
        </div>
      </Layout>
    );
  }

  // Render Root Course Syllabus Landing Page
  if (isCourseOverview && courseInfo) {
    const firstPageUrl = syllabusTree.length > 0 ? syllabusTree[0].url_path : null;

    // Filtered tree by search
    const filteredTree = syllabusTree.filter(node =>
      node.title.toLowerCase().includes(syllabusSearch.toLowerCase()) ||
      (node.children && node.children.some(c => c.title.toLowerCase().includes(syllabusSearch.toLowerCase())))
    );

    let totalLessons = 0;
    syllabusTree.forEach(n => {
      totalLessons += 1;
      if (n.children) totalLessons += n.children.length;
    });

    const cleanCourseSlug = (courseInfo.slug || courseSlug).toLowerCase();
    const seoDefault = COURSE_SEO_DEFAULTS[cleanCourseSlug];
    const courseCanonical = `https://skiltrix.ascentracoresolutions.com/courses/${cleanCourseSlug}/`;
    const courseSeoTitle = seoDefault?.title || `${courseInfo.title} Course — Syllabus & Video Lessons | SkilTrix`;
    const courseSeoDesc =
      courseInfo.description ||
      seoDefault?.description ||
      `Learn ${courseInfo.title} step by step with ${totalLessons} structured chapters, tutorials, and video lessons on SkilTrix.`;
    const courseImageUrl = courseInfo.image_url || (courseInfo.image ? getStImageUrl(courseInfo.image) : undefined);

    return (
      <Layout>
        <SEO
          title={courseSeoTitle}
          description={courseSeoDesc}
          canonical={courseCanonical}
          image={courseImageUrl}
          structuredData={{
            '@context': 'https://schema.org',
            '@type': 'Course',
            name: courseInfo.title,
            description: courseSeoDesc,
            url: courseCanonical,
            provider: {
              '@type': 'Organization',
              name: 'SkilTrix',
              sameAs: 'https://skiltrix.ascentracoresolutions.com/',
            },
          }}
        />
        <div className="py-6 sm:py-10 px-3 sm:px-6 lg:px-8 overflow-x-hidden transition-colors">
          <div className="max-w-5xl mx-auto min-w-0">
            {/* Breadcrumb */}
            <nav className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs text-slate-500 dark:text-slate-400 mb-5">
              <Link to="/" className="hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1">
                <Home size={14} />
                <span>Home</span>
              </Link>
              <ChevronRight size={13} className="text-slate-400 dark:text-slate-600" />
              <Link to="/courses" className="hover:text-indigo-600 dark:hover:text-indigo-400">
                Courses
              </Link>
              <ChevronRight size={13} className="text-slate-400 dark:text-slate-600" />
              <span className="text-slate-900 dark:text-slate-300 font-semibold">{courseInfo.title}</span>
            </nav>

            {/* Hero Banner */}
            <div className="p-5 sm:p-8 lg:p-10 rounded-2xl bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:via-slate-900/90 dark:to-indigo-950/40 border border-slate-200 dark:border-slate-800 shadow-sm dark:shadow-2xl mb-8 flex flex-col md:flex-row md:items-center gap-6 sm:gap-8">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-500/10 dark:text-indigo-400 dark:border-indigo-500/20">
                    {courseInfo.category || 'Programming'}
                  </span>
                  <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20 flex items-center gap-1">
                    <CheckCircle2 size={12} />
                    Official Syllabus
                  </span>
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight mb-4">
                  {courseInfo.title}
                </h1>

                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed mb-8">
                  {courseInfo.description || 'Master this course through interactive lectures, code examples, and structured variable references.'}
                </p>

                <div className="flex flex-wrap items-center gap-4">
                  {firstPageUrl ? (
                    <Link
                      to={firstPageUrl}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-lg shadow-indigo-600/25 dark:shadow-indigo-600/30 transition-all hover:scale-105"
                    >
                      <PlayCircle size={18} />
                      Start Learning (Topic 1)
                      <ArrowRight size={16} />
                    </Link>
                  ) : (
                    <div className="text-sm text-slate-500 dark:text-slate-400">Content coming soon.</div>
                  )}

                  <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 border-l border-slate-200 dark:border-slate-700/60 pl-4 py-1">
                    <Layers size={16} className="text-indigo-600 dark:text-indigo-400" />
                    <span><strong>{totalLessons}</strong> Chapters & Topics</span>
                  </div>
                </div>
              </div>

              {(courseInfo.image_url || courseInfo.image) && (
                <div className="w-full md:w-72 lg:w-80 shrink-0 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-slate-950 shadow-sm">
                  <img
                    src={courseInfo.image_url || getStImageUrl(courseInfo.image)}
                    alt={courseInfo.title}
                    className="w-full aspect-video md:h-48 object-contain p-3"
                  />
                </div>
              )}
            </div>

            {/* Linked Video Lectures Section */}
            {linkedVideos.length > 0 && (
              <section className="mb-10">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3 mb-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1">
                      <PlayCircle size={14} />
                      <span>Video Walkthroughs</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                      Video Lectures ({linkedVideos.length})
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Hands-on video lessons paired with this course&apos;s written curriculum.
                    </p>
                  </div>
                </div>
                <div
                  className={`grid gap-5 ${
                    linkedVideos.length === 1
                      ? 'grid-cols-1 max-w-xl'
                      : linkedVideos.length === 2
                      ? 'grid-cols-1 md:grid-cols-2'
                      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  }`}
                >
                  {linkedVideos.map((v, idx) => (
                    <Link
                      key={v.video_id}
                      to={`/videos/${slugifySeo(courseInfo?.title || courseSlug) || 'course'}/${slugifySeo(v.title) || v.video_id}`}
                      className="group flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500/60 transition-all duration-200"
                    >
                      <div className="relative aspect-video bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        {getStImageUrl(v.image_url) ? (
                          <img
                            src={getStImageUrl(v.image_url)}
                            alt={v.title}
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100 dark:from-blue-950/40 dark:to-slate-900">
                            <PlayCircle size={40} className="text-blue-600 dark:text-blue-400 opacity-85" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-slate-950/10 to-transparent opacity-80 group-hover:opacity-65 transition-opacity" />
                        <span className="absolute top-3 left-3 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-slate-950/75 text-white backdrop-blur-sm">
                          Episode {idx + 1}
                        </span>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-12 h-12 rounded-full bg-white/95 text-blue-600 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <PlayCircle size={26} />
                          </div>
                        </div>
                        {v.duration && (
                          <span className="absolute bottom-2.5 right-2.5 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-950/80 text-white">
                            {v.duration}
                          </span>
                        )}
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-2 leading-snug">
                          {v.title}
                        </h3>
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>{(v.views || 0).toLocaleString()} views</span>
                          <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                            Watch Video <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Hands-on Projects Section */}
            {linkedProjects.length > 0 && (
              <section className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-7 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1">
                      <FolderGit2 size={14} />
                      <span>Hands-On Projects</span>
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                      Real-World Projects ({linkedProjects.length})
                    </h2>
                    <p className="text-slate-600 dark:text-slate-400 text-sm mt-0.5">
                      Build and submit practical projects connected to this course.
                    </p>
                  </div>
                  <Link
                    to="/projects"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    All Projects <ArrowRight size={13} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {linkedProjects.map((pr: any) => (
                    <Link
                      key={pr.project_id}
                      to={`/projects/${pr.slug || pr.project_id}`}
                      className="group flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-sm hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500/60 transition-all duration-200"
                    >
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-blue-600 dark:text-blue-400">
                              {pr.category}
                            </span>
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 capitalize">
                              {pr.difficulty}
                            </span>
                          </div>
                          <h3 className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-2 leading-snug">
                            {pr.title}
                          </h3>
                          {pr.short_description && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
                              {pr.short_description}
                            </p>
                          )}
                        </div>
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
                          <span className={`font-semibold ${pr.is_free ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {pr.is_free ? 'Free' : `₹${pr.price}`}
                          </span>
                          <span className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold group-hover:translate-x-0.5 transition-transform">
                            Open Project <ArrowRight size={13} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Syllabus Section */}
            <section className="bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-7 shadow-sm">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-5 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                      <FolderTree size={18} />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                      Course Syllabus &amp; Curriculum
                    </h2>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {filteredTree.length} {filteredTree.length === 1 ? 'topic' : 'topics'}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
                    Select any lesson below to read the guide, explore code examples, and practice.
                  </p>
                </div>

                {/* Search topics */}
                <div className="relative w-full sm:w-72">
                  <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search syllabus topics..."
                    value={syllabusSearch}
                    onChange={e => setSyllabusSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-900 dark:text-slate-200 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
                  />
                </div>
              </div>

              {/* Clean Connected Curriculum List */}
              {filteredTree.length === 0 ? (
                <div className="p-10 text-center text-slate-500 text-sm">
                  No syllabus topics found matching your search.
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden bg-white dark:bg-slate-950/40">
                  {filteredTree.map((item, idx) => (
                    <div key={item.page_id}>
                      <Link
                        to={item.url_path}
                        className="px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 hover:bg-blue-50/50 dark:hover:bg-slate-900/70 transition-colors group"
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                          <span className="w-8 h-8 shrink-0 rounded-lg bg-blue-50 border border-blue-200/80 text-blue-700 dark:bg-blue-500/10 dark:border-blue-500/20 dark:text-blue-400 flex items-center justify-center font-semibold text-xs mt-0.5 sm:mt-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-[15px] text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                              {item.title}
                            </h3>
                            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              <span>Lesson {idx + 1}</span>
                              {item.children && item.children.length > 0 && (
                                <>
                                  <span>•</span>
                                  <span>{item.children.length} sub-topics</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center shrink-0 pl-11 sm:pl-0">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 group-hover:bg-blue-600 group-hover:text-white transition-colors whitespace-nowrap">
                            View Lecture <ArrowRight size={13} />
                          </span>
                        </div>
                      </Link>

                      {/* Sub topics */}
                      {item.children && item.children.length > 0 && (
                        <div className="pl-6 sm:pl-16 pr-3 sm:pr-5 pb-3 pt-1.5 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/70 dark:bg-slate-950/60 space-y-1">
                          {item.children.map((sub, sIdx) => (
                            <Link
                              key={sub.page_id}
                              to={sub.url_path}
                              className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg hover:bg-white dark:hover:bg-slate-900 text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <FileText size={14} className="shrink-0 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                                <span className="truncate font-medium">{sub.title}</span>
                              </div>
                              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 shrink-0">
                                {idx + 1}.{sIdx + 1}
                              </span>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </Layout>
    );
  }

  if (livePage) {
    return (
      <CoursePageShell
        courseSlug={courseSlug}
        courseTitle={livePage.courseTitle}
        pageTitle={livePage.title}
        seoDescription={livePage.seoDescription}
      >
        {livePage.customCss ? <style>{livePage.customCss}</style> : null}
        <div
          className="generated-content"
          dangerouslySetInnerHTML={{ __html: livePage.contentHtml }}
        />
      </CoursePageShell>
    );
  }

  // 404 Fallback (distinguish course root vs topic page)
  if (error || !Component) {
    const subPath = normalizedPath.startsWith('/courses/')
      ? normalizedPath.slice('/courses/'.length).replace(/\/$/, '')
      : '';
    const isRootCoursePath = subPath.length > 0 && !subPath.includes('/');

    return (
      <Layout>
        <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
          <div className="max-w-md w-full bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center shadow-lg dark:shadow-2xl dark:backdrop-blur-md">
            <div className="w-14 h-14 rounded-full bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={28} />
            </div>

            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
              {isRootCoursePath ? 'Course Not Found' : 'Topic Page Not Found'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-6 leading-relaxed">
              The {isRootCoursePath ? 'course' : 'page'}{' '}
              <code className="font-mono text-indigo-600 dark:text-indigo-400 text-xs px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-slate-800">{normalizedPath}</code>{' '}
              has not been published yet or is being updated.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              {!isRootCoursePath && courseSlug && (
                <Link
                  to={`/courses/${courseSlug}/`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors"
                >
                  <ArrowLeft size={14} />
                  Course Syllabus
                </Link>
              )}
              <Link
                to="/courses"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow-lg shadow-indigo-600/30"
              >
                <BookOpen size={14} />
                All Courses
              </Link>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return <Component />;
};
export default DynamicCoursePageResolver;
