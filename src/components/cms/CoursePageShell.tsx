import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../Navbar';
import { slugifySeo } from '../../utils/seo';
import Prism from 'prismjs';
import 'prismjs/themes/prism-tomorrow.css';
import 'prismjs/components/prism-clike';
import 'prismjs/components/prism-markup';
import 'prismjs/components/prism-markup-templating';
import 'prismjs/components/prism-c';
import 'prismjs/components/prism-cpp';
import 'prismjs/components/prism-java';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-javascript';
import 'prismjs/components/prism-typescript';
import 'prismjs/components/prism-sql';
import 'prismjs/components/prism-bash';
import 'prismjs/components/prism-json';
import 'prismjs/components/prism-css';
import 'prismjs/components/prism-go';
import 'prismjs/components/prism-rust';
import 'prismjs/components/prism-php';
import 'prismjs/components/prism-kotlin';
import 'prismjs/components/prism-yaml';
import 'prismjs/components/prism-markdown';
import {
  BookOpen,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  ArrowRight,
  Menu,
  X,
  Share2,
  Bookmark,
  CheckCircle2,
  FileText,
  Home,
  Sun,
  Moon,
  PlayCircle
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export interface NavTreeItem {
  page_id: string;
  title: string;
  slug: string;
  url_path: string;
  status: string;
  order: number;
  parent_id?: string | null;
  children?: NavTreeItem[];
}

export interface CoursePageShellProps {
  courseTitle?: string;
  courseSlug: string;
  pageTitle?: string;
  title?: string;
  breadcrumbs?: Array<{ label: string; url?: string; to?: string }>;
  prevPage?: { title: string; url?: string; path?: string } | null;
  nextPage?: { title: string; url?: string; path?: string } | null;
  seoDescription?: string;
  children: React.ReactNode;
}

export const CoursePageShell: React.FC<CoursePageShellProps> = ({
  courseTitle,
  courseSlug,
  pageTitle,
  title,
  breadcrumbs = [],
  prevPage,
  nextPage,
  seoDescription,
  children
}) => {
  const displayPageTitle = title || pageTitle || 'Course Topic';
  const [resolvedCourseTitle, setResolvedCourseTitle] = useState(
    courseTitle || courseSlug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase())
  );
  const displayCourseTitle = courseTitle || resolvedCourseTitle;
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const { isDark, toggleTheme } = useTheme();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [navTree, setNavTree] = useState<NavTreeItem[]>([]);
  const [linkedVideos, setLinkedVideos] = useState<Array<{
    video_id: string;
    title: string;
    duration?: string;
    views?: number;
  }>>([]);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});
  const contentBodyRef = useRef<HTMLDivElement | null>(null);

  // Track scroll reading progress
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(100, Math.max(0, Math.round((window.scrollY / total) * 100))));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  // Fetch course navigation tree dynamically
  useEffect(() => {
    async function loadTree() {
      try {
        const apiBase = import.meta.env.VITE_API_URL || '';
        const res = await fetch(`${apiBase}/api/cms/navigation/${courseSlug}/`);
        if (res.ok) {
          const data = await res.json();
          if (data.course?.title) {
            setResolvedCourseTitle(data.course.title);
          }
          if (Array.isArray(data.videos)) {
            setLinkedVideos(data.videos);
          }
          if (data.tree) {
            setNavTree(data.tree);
            // Default expand parents
            const expanded: Record<string, boolean> = {};
            data.tree.forEach((node: NavTreeItem) => {
              if (node.children && node.children.length > 0) {
                expanded[node.page_id] = true;
              }
            });
            setExpandedSections(expanded);
          }
        }
      } catch (err) {
        console.error('Error loading course navigation:', err);
      }
    }
    if (courseSlug) {
      loadTree();
    }
  }, [courseSlug]);

  // Set document title
  useEffect(() => {
    document.title = `${displayPageTitle} | ${displayCourseTitle} - SkilTrix`;
  }, [displayPageTitle, displayCourseTitle]);

  // Scroll to top immediately whenever path changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (document.documentElement) document.documentElement.scrollTop = 0;
    if (document.body) document.body.scrollTop = 0;
    const raf = requestAnimationFrame(() => {
      window.scrollTo(0, 0);
      if (document.documentElement) document.documentElement.scrollTop = 0;
      if (document.body) document.body.scrollTop = 0;
    });
    return () => cancelAnimationFrame(raf);
  }, [location.pathname]);

  // Automatically detect language and highlight all code blocks in real CMS pages
  useEffect(() => {
    const container = contentBodyRef.current;
    if (!container) return;

    const detectLanguage = (codeText: string, existingClass = '', dataLang = ''): string => {
      const trimmed = codeText.trim();
      if (/^\s*<\?xml\b/i.test(trimmed)) return 'markup';
      const normalizedDataLang = dataLang.trim().toLowerCase();
      if (normalizedDataLang) {
        if (normalizedDataLang === 'py') return 'python';
        if (normalizedDataLang === 'js') return 'javascript';
        if (normalizedDataLang === 'ts') return 'typescript';
        if (normalizedDataLang === 'c++') return 'cpp';
        if (normalizedDataLang === 'html' || normalizedDataLang === 'xml') return 'markup';
        if (normalizedDataLang === 'sh' || normalizedDataLang === 'shell') return 'bash';
        if (Prism.languages[normalizedDataLang]) return normalizedDataLang;
      }
      const match = existingClass.match(/language-([a-z0-9_+-]+)/i);
      if (match) {
        const raw = match[1].toLowerCase();
        if (raw === 'py') return 'python';
        if (raw === 'js') return 'javascript';
        if (raw === 'ts') return 'typescript';
        if (raw === 'c++') return 'cpp';
        if (raw === 'html' || raw === 'xml') return 'markup';
        if (raw === 'sh' || raw === 'shell') return 'bash';
        if (raw !== 'plaintext' && raw !== 'none' && raw !== 'text' && Prism.languages[raw]) return raw;
      }
      if (/^\s*#include\s*[<"]/.test(trimmed)) return /\b(std::|cout|cin|vector<|namespace\s+std)\b/.test(trimmed) ? 'cpp' : 'c';
      if (/\b(public\s+class|System\.out\.println|public\s+static\s+void\s+main)\b/.test(trimmed)) return 'java';
      if (/^\s*(def\s+\w+|class\s+\w+.*:|from\s+\S+\s+import\s+|import\s+\w+)/m.test(trimmed) || /\bprint\s*\(/.test(trimmed)) return 'python';
      if (/^\s*(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE)\b/im.test(trimmed)) return 'sql';
      if (/^\s*[{[]/.test(trimmed) && /"\w+"\s*:/.test(trimmed)) return 'json';
      if (/^\s*<(?:!DOCTYPE|html|div|section|p|h[1-6]|ul|ol|table|script|style|\?xml|androidx\.|LinearLayout|RelativeLayout|ConstraintLayout|TextView|Button|ImageView)\b/i.test(trimmed)) return 'markup';
      if (/\b(const|let|var|function|=>|console\.log|export\s+(?:default|const))\b/.test(trimmed)) return 'javascript';
      if (/^\s*(?:\$|npm|pip|python|manage\.py|git|docker|cd|mkdir)\b/m.test(trimmed)) return 'bash';
      return 'clike';
    };

    const extractRawCode = (el: HTMLElement): string => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('br').forEach((br) => {
        const nextText = br.nextSibling?.nodeType === Node.TEXT_NODE ? (br.nextSibling.textContent || '') : '';
        if (nextText.startsWith('\n') || nextText.startsWith('\r\n')) {
          br.remove();
        } else {
          br.replaceWith('\n');
        }
      });
      let text = (clone.textContent || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
      const rawLines = text.split('\n');
      if (rawLines.length >= 6) {
        let alternatingEmpty = 0;
        for (let i = 1; i < rawLines.length; i += 2) {
          if (rawLines[i].trim() === '') alternatingEmpty++;
        }
        const pairs = Math.floor(rawLines.length / 2);
        if (pairs >= 3 && alternatingEmpty / pairs >= 0.75) {
          text = rawLines.filter((_, idx) => idx % 2 === 0 || rawLines[idx].trim() !== '').join('\n');
        }
      }
      return text;
    };

    const LANG_META: Record<string, { ext: string; label: string }> = {
      python: { ext: 'example.py', label: 'PYTHON' },
      sql: { ext: 'example.sql', label: 'SQL' },
      c: { ext: 'main.c', label: 'C' },
      cpp: { ext: 'main.cpp', label: 'C++' },
      java: { ext: 'Main.java', label: 'JAVA' },
      javascript: { ext: 'script.js', label: 'JS' },
      typescript: { ext: 'index.ts', label: 'TS' },
      markup: { ext: 'index.html', label: 'HTML / XML' },
      css: { ext: 'styles.css', label: 'CSS' },
      json: { ext: 'data.json', label: 'JSON' },
      bash: { ext: 'script.sh', label: 'BASH' },
      clike: { ext: 'code.txt', label: 'CODE' },
    };

    const COMPILER_LANG_SLUGS: Record<string, { slug: string; label: string }> = {
      python: { slug: 'python-compiler', label: 'Python' },
      java: { slug: 'java-compiler', label: 'Java' },
      cpp: { slug: 'cpp-compiler', label: 'C++' },
      c: { slug: 'c-compiler', label: 'C' },
      javascript: { slug: 'javascript-compiler', label: 'JS' },
      typescript: { slug: 'typescript-compiler', label: 'TS' },
      sql: { slug: 'sql-compiler', label: 'SQL' },
      html: { slug: 'html-compiler', label: 'HTML' },
      css: { slug: 'css-compiler', label: 'CSS' },
      go: { slug: 'go-compiler', label: 'Go' },
      rust: { slug: 'rust-compiler', label: 'Rust' },
      php: { slug: 'php-compiler', label: 'PHP' },
      ruby: { slug: 'ruby-compiler', label: 'Ruby' },
      csharp: { slug: 'csharp-compiler', label: 'C#' },
      kotlin: { slug: 'kotlin-compiler', label: 'Kotlin' },
      swift: { slug: 'swift-compiler', label: 'Swift' },
    };

    const createOpenCompilerButton = (langKey: string): HTMLButtonElement | null => {
      const targetInfo = COMPILER_LANG_SLUGS[langKey];
      if (!targetInfo) return null;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'open-codelab-btn';
      btn.setAttribute('data-lang', langKey);
      btn.setAttribute('data-target', 'compiler');
      btn.textContent = `▶ Run in ${targetInfo.label} Compiler`;
      btn.style.cssText =
        'background: rgba(37, 99, 235, 0.2); border: 1px solid rgba(59, 130, 246, 0.45); color: #60a5fa; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 6px; cursor: pointer;';
      return btn;
    };

    const preNodes = Array.from(container.querySelectorAll('pre'));
    preNodes.forEach((pre) => {
      if (pre.closest('.cms-auto-ide-block')) return;

      // If already wrapped in .cms-code-block or .cms-code-block-wrapper, highlight its code element cleanly
      const cmsBlock = (pre.closest('.cms-code-block') || pre.closest('.cms-code-block-wrapper')) as HTMLElement | null;
      if (cmsBlock) {
        let codeEl = pre.querySelector('code');
        if (!codeEl) {
          codeEl = document.createElement('code');
          codeEl.innerHTML = pre.innerHTML;
          pre.textContent = '';
          pre.appendChild(codeEl);
        }
        const hasCustomColor = Boolean(codeEl.querySelector('[style*="color"], [style*="background-color"]'));
        const rawCode = extractRawCode(codeEl);
        const combinedClass = `${pre.className || ''} ${codeEl.className || ''}`;
        const dataLang = cmsBlock.getAttribute('data-lang') || '';
        const lang = detectLanguage(rawCode, combinedClass, dataLang);
        const langClass = `language-${lang}`;
        codeEl.className = langClass;
        pre.className = `${pre.className.replace(/\blanguage-[a-z0-9_+-]+/gi, '').trim()} ${langClass}`.trim();
        if (!hasCustomColor) {
          const grammar = Prism.languages[lang] || Prism.languages.clike;
          if (grammar) {
            codeEl.innerHTML = Prism.highlight(rawCode, grammar, lang);
          } else {
            codeEl.textContent = rawCode;
          }
        }
        const headerEl = cmsBlock.querySelector('.code-header');
        if (headerEl && !headerEl.querySelector('.open-codelab-btn')) {
          const openBtn = createOpenCompilerButton(lang);
          const copyBtnEl = headerEl.querySelector('.copy-code-btn');
          if (openBtn && copyBtnEl && copyBtnEl.parentElement) {
            copyBtnEl.parentElement.insertBefore(openBtn, copyBtnEl);
          } else if (openBtn) {
            headerEl.appendChild(openBtn);
          }
        }
        return;
      }

      const hasCustomColor = Boolean(pre.querySelector('[style*="color"], [style*="background-color"]'));
      const rawCode = extractRawCode(pre);
      const existingClass = `${pre.className || ''} ${pre.querySelector('code')?.className || ''}`;
      const isXml = /language-xml/i.test(existingClass) || /^\s*<\?xml/i.test(rawCode);
      const lang = detectLanguage(rawCode, existingClass);
      const meta = LANG_META[lang] || LANG_META.clike;
      const fileLabel = isXml ? 'config.xml' : meta.ext;
      const badgeLabel = isXml ? 'XML' : meta.label;

      const wrapper = document.createElement('div');
      wrapper.className = 'cms-code-block cms-auto-ide-block';
      wrapper.style.cssText =
        'margin: 22px 0; border-radius: 12px; overflow: hidden; border: 1px solid #1e293b; background: #060b16; box-shadow: 0 12px 30px rgba(0,0,0,0.45);';

      // macOS Header Bar
      const header = document.createElement('div');
      header.className = 'code-header';
      header.style.cssText =
        'display: flex; justify-content: space-between; align-items: center; padding: 10px 16px; background: #0f172a; border-bottom: 1px solid #1e293b; font-size: 12px;';

      const leftGroup = document.createElement('div');
      leftGroup.style.cssText = 'display: flex; align-items: center; gap: 10px;';

      const dots = document.createElement('div');
      dots.style.cssText = 'display: flex; align-items: center; gap: 6px; margin-right: 4px;';
      ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((c) => {
        const dot = document.createElement('span');
        dot.style.cssText = `width: 11px; height: 11px; border-radius: 50%; background: ${c}; display: inline-block;`;
        dots.appendChild(dot);
      });

      const titleSpan = document.createElement('span');
      titleSpan.textContent = fileLabel;
      titleSpan.style.cssText = 'color: #94a3b8; font-family: "Aptos Mono", monospace; font-weight: 600;';

      const badge = document.createElement('span');
      badge.textContent = badgeLabel;
      badge.style.cssText =
        'padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; letter-spacing: 0.5px; background: rgba(56, 189, 248, 0.12); color: #94a3b8; border: 1px solid rgba(148, 163, 184, 0.25);';

      leftGroup.appendChild(dots);
      leftGroup.appendChild(titleSpan);
      leftGroup.appendChild(badge);

      const rightActions = document.createElement('div');
      rightActions.style.cssText = 'display: flex; align-items: center; gap: 8px;';
      const openBtn = createOpenCompilerButton(lang);
      if (openBtn) {
        rightActions.appendChild(openBtn);
      }

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'copy-code-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.style.cssText =
        'background: rgba(255,255,255,0.06); border: 1px solid rgba(148,163,184,0.22); color: #cbd5e1; font-size: 12px; font-weight: 600; padding: 4px 12px; border-radius: 6px; cursor: pointer;';

      rightActions.appendChild(copyBtn);
      header.appendChild(leftGroup);
      header.appendChild(rightActions);

      // Code Body with Line Numbers + Highlighted Code
      const body = document.createElement('div');
      body.className = 'code-body';
      body.style.cssText = 'display: flex; align-items: flex-start; padding: 16px; background: #060b16; overflow-x: auto;';

      const lines = rawCode.split('\n');
      const lineNums = document.createElement('div');
      lineNums.className = 'code-line-numbers';
      lineNums.style.cssText =
        'flex-shrink: 0; user-select: none; color: #475569; padding-right: 14px; margin-right: 14px; border-right: 1px solid rgba(148,163,184,0.16); text-align: right; font-family: "Aptos Mono", Consolas, monospace; font-size: 13px; line-height: 1.55;';
      lines.forEach((_, idx) => {
        const d = document.createElement('div');
        d.textContent = String(idx + 1);
        lineNums.appendChild(d);
      });

      const newPre = document.createElement('pre');
      newPre.className = `language-${lang}`;
      newPre.style.cssText =
        'margin: 0; padding: 0; background: transparent; border: none; flex: 1; font-family: "Aptos Mono", Consolas, monospace; font-size: 13px; line-height: 1.55; color: #e2e8f0; overflow: visible;';

      const newCode = document.createElement('code');
      newCode.className = `language-${lang}`;
      if (hasCustomColor) {
        const innerCode = pre.querySelector('code');
        newCode.innerHTML = innerCode ? innerCode.innerHTML : pre.innerHTML;
      } else {
        const grammar = Prism.languages[lang] || Prism.languages.clike;
        if (grammar) {
          newCode.innerHTML = Prism.highlight(rawCode, grammar, lang);
        } else {
          newCode.textContent = rawCode;
        }
      }

      newPre.appendChild(newCode);
      body.appendChild(lineNums);
      body.appendChild(newPre);
      wrapper.appendChild(header);
      wrapper.appendChild(body);

      pre.parentNode?.replaceChild(wrapper, pre);
    });
  }, [children, location.pathname]);

  const toggleSection = (id: string) => {
    setExpandedSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const currentPath = location.pathname.endsWith('/') ? location.pathname : `${location.pathname}/`;

  // Flatten published navigation tree so Previous / Next buttons work automatically
  // when explicit prevPage / nextPage props aren't configured.
  const flatNavItems: Array<{ title: string; url_path: string }> = [];
  const collectNav = (nodes: NavTreeItem[]) => {
    nodes.forEach((node) => {
      if (node.status === 'published' || !node.status) {
        flatNavItems.push({ title: node.title, url_path: node.url_path });
      }
      if (node.children && node.children.length > 0) {
        collectNav(node.children);
      }
    });
  };
  collectNav(navTree);
  const currentNavIdx = flatNavItems.findIndex(
    (item) => (item.url_path.endsWith('/') ? item.url_path : `${item.url_path}/`) === currentPath
  );
  const resolvedPrevPage =
    prevPage ||
    (currentNavIdx > 0
      ? { title: flatNavItems[currentNavIdx - 1].title, path: flatNavItems[currentNavIdx - 1].url_path }
      : null);
  const resolvedNextPage =
    nextPage ||
    (currentNavIdx >= 0 && currentNavIdx < flatNavItems.length - 1
      ? { title: flatNavItems[currentNavIdx + 1].title, path: flatNavItems[currentNavIdx + 1].url_path }
      : null);

  // Filter out course-root and current-page crumbs that CoursePageShell already renders
  // at the start/end of the breadcrumb bar (including legacy generated TSX pages).
  const middleBreadcrumbs: Array<{ label: string; linkTarget?: string }> = [];
  const normalizedCoursePath = `/courses/${courseSlug.toLowerCase()}`;
  const normalizedCourseTitle = displayCourseTitle.trim().toLowerCase();
  const normalizedPageTitle = displayPageTitle.trim().toLowerCase();
  const seenCrumbs = new Set<string>([
    'home',
    'courses',
    normalizedCourseTitle,
    normalizedCoursePath,
  ]);

  breadcrumbs.forEach((b, idx) => {
    const rawLabel = (b.label || '').trim();
    const normLabel = rawLabel.toLowerCase();
    const linkTarget = b.to || b.url;
    const normTarget = (linkTarget || '').replace(/\/+$/, '').toLowerCase();
    const isLast = idx === breadcrumbs.length - 1;

    if (!normLabel) return;
    if (normLabel === 'home' || normTarget === '/') return;
    if (normLabel === 'courses' || normTarget === '/courses') return;
    if (normLabel === normalizedCourseTitle || normTarget === normalizedCoursePath) return;
    if (isLast && normLabel === normalizedPageTitle) return;

    const targetKey = normTarget ? `to:${normTarget}` : '';
    const labelKey = `label:${normLabel}`;
    if ((targetKey && seenCrumbs.has(targetKey)) || seenCrumbs.has(labelKey)) return;

    if (targetKey) seenCrumbs.add(targetKey);
    seenCrumbs.add(labelKey);
    middleBreadcrumbs.push({ label: rawLabel, linkTarget });
  });

  return (
    <div className="min-h-screen pt-16 bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 dark:from-[#050811] dark:via-[#070b16] dark:to-[#050811] text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      <Navbar />
      {/* Top Breadcrumb Bar */}
      <div className="border-b border-slate-200/90 dark:border-slate-800/80 bg-white/95 dark:bg-[#0b1120]/95 backdrop-blur-md sticky top-16 z-30 px-4 py-2.5 shadow-xs">
        <div
          className="absolute top-0 left-0 h-[2.5px] bg-gradient-to-r from-indigo-600 via-blue-500 to-cyan-400 transition-all duration-150"
          style={{ width: `${scrollProgress}%` }}
        />
        <div className="w-full flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 overflow-x-auto whitespace-nowrap">
            {/* Mobile & Desktop Sidebar Toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white mr-1"
              title="Toggle Syllabus Navigation"
            >
              {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
            </button>
            <button
              onClick={() => setDesktopSidebarOpen(!desktopSidebarOpen)}
              className="hidden lg:inline-flex p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white mr-1"
              title={desktopSidebarOpen ? 'Hide Syllabus Sidebar' : 'Show Syllabus Sidebar'}
            >
              <Menu size={15} />
            </button>

            <Link to="/" className="flex items-center gap-1 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              <Home size={14} />
              <span>Home</span>
            </Link>
            <ChevronRight size={13} className="text-slate-400 dark:text-slate-600" />

            <Link to="/courses" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
              Courses
            </Link>
            <ChevronRight size={13} className="text-slate-400 dark:text-slate-600" />

            <Link to={`/courses/${courseSlug}/`} className="text-indigo-600 dark:text-indigo-400 font-medium hover:underline">
              {displayCourseTitle}
            </Link>

            {middleBreadcrumbs.map((b, idx) => (
              <React.Fragment key={idx}>
                <ChevronRight size={13} className="text-slate-400 dark:text-slate-600" />
                {b.linkTarget ? (
                  <Link to={b.linkTarget} className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                    {b.label}
                  </Link>
                ) : (
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{b.label}</span>
                )}
              </React.Fragment>
            ))}

            <ChevronRight size={13} className="text-slate-400 dark:text-slate-600" />
            <span className="text-slate-900 dark:text-slate-200 font-semibold truncate max-w-[200px]">
              {displayPageTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to={`/courses/${courseSlug}/`}
              className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 px-2.5 py-1 rounded-lg transition-colors"
            >
              <BookOpen size={12} />
              <span>Syllabus</span>
            </Link>
            <span className="hidden sm:inline-flex text-[11px] font-semibold text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 px-2.5 py-1 rounded-full">
              Official Syllabus
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-amber-400 transition-colors"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun size={14} /> : <Moon size={14} />}
            </button>
          </div>
        </div>
      </div>

      {/* Main Container with Sidebar + Content */}
      <div className="w-full flex-1 flex">
        {/* Course Sidebar Navigation */}
        <aside
          className={`
            fixed top-16 lg:sticky lg:top-[110px] left-0 h-[calc(100vh-64px)] lg:h-[calc(100vh-110px)] w-72 shrink-0 bg-[#f8fafc] dark:bg-[#0b1120] border-r border-slate-200/90 dark:border-slate-800/80 z-40
            overflow-y-auto transition-transform duration-300
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            ${desktopSidebarOpen ? 'lg:block' : 'lg:hidden'}
          `}
        >
          <div className="px-4 py-3.5 border-b border-slate-200/90 dark:border-slate-800/80 flex items-center justify-between bg-white/60 dark:bg-slate-900/50">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-indigo-600/10 dark:bg-indigo-500/20 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <BookOpen size={14} className="text-indigo-600 dark:text-indigo-400" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs text-slate-900 dark:text-slate-100 truncate">
                  {displayCourseTitle}
                </div>
                {flatNavItems.length > 0 && (
                  <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                    {flatNavItems.length} Topics
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          {/* Navigation Tree */}
          <div className="p-2.5 space-y-1">
            {navTree.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 text-center">
                Loading syllabus structure...
              </div>
            ) : (
              navTree.map((item, idx) => {
                const isActive = item.url_path === currentPath;
                const hasChildren = item.children && item.children.length > 0;
                const isExpanded = Boolean(expandedSections[item.page_id]);

                return (
                  <div key={item.page_id} className="space-y-1">
                    <div className="flex items-center gap-1">
                      <Link
                        to={item.url_path}
                        onClick={() => setSidebarOpen(false)}
                        className={`
                          flex-1 flex items-start gap-2.5 px-3 py-2 rounded-xl text-[12.5px] leading-snug font-medium transition-all
                          ${isActive
                            ? 'bg-indigo-600 text-white font-semibold shadow-sm shadow-indigo-600/25'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'}
                        `}
                      >
                        <span
                          className={`mt-0.5 text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="line-clamp-2 break-words">{item.title}</span>
                      </Link>

                      {hasChildren && (
                        <button
                          onClick={() => toggleSection(item.page_id)}
                          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white shrink-0"
                          title="Toggle subtopics"
                        >
                          {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                      )}
                    </div>

                    {/* Sub topics */}
                    {hasChildren && isExpanded && (
                      <div className="pl-3.5 ml-3 border-l-2 border-slate-200 dark:border-slate-800 space-y-1 mt-1">
                        {item.children!.map((child) => {
                          const isChildActive = child.url_path === currentPath;
                          return (
                            <Link
                              key={child.page_id}
                              to={child.url_path}
                              onClick={() => setSidebarOpen(false)}
                              className={`
                                flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
                                ${isChildActive
                                  ? 'bg-indigo-50 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 font-semibold border-l-2 border-indigo-600 dark:border-indigo-400'
                                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800/50'}
                              `}
                            >
                              <span className="line-clamp-2 break-words">{child.title}</span>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}

            {linkedVideos.length > 0 && (
              <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800/80">
                <div className="px-3 mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
                  <span>Video Lectures</span>
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                    {linkedVideos.length}
                  </span>
                </div>
                <div className="space-y-1">
                  {linkedVideos.map((v) => (
                    <Link
                      key={v.video_id}
                      to={`/videos/${slugifySeo(displayCourseTitle || courseSlug) || 'course'}/${slugifySeo(v.title) || v.video_id}`}
                      onClick={() => setSidebarOpen(false)}
                      className="flex items-start gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors"
                    >
                      <PlayCircle size={14} className="text-indigo-500 dark:text-indigo-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 break-words">{v.title}</div>
                        {v.duration && (
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">{v.duration}</div>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Backdrop for mobile */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/40 dark:bg-black/60 backdrop-blur-sm z-30 lg:hidden"
          />
        )}

        {/* Main Content Area */}
        <main key={currentPath} className="flex-1 min-w-0 p-3 sm:p-6 lg:px-8 lg:py-8 overflow-x-hidden">
          <div className="max-w-5xl mx-auto bg-white dark:bg-[#0d1424] rounded-2xl border border-slate-200/90 dark:border-slate-800/80 shadow-md shadow-slate-200/60 dark:shadow-2xl overflow-hidden">
            <div className="h-1.5 w-full bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500" />
            <div className="p-5 sm:p-8 lg:p-10">
          {/* Page Title Header */}
          <div className="mb-8 pb-6 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-500/25">
                <BookOpen size={12} />
                {displayCourseTitle}
              </span>
              {currentNavIdx >= 0 && flatNavItems.length > 0 && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  Topic {currentNavIdx + 1} of {flatNavItems.length}
                </span>
              )}
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-500/20">
                Interactive Guide
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight mb-3">
              {displayPageTitle}
            </h1>
            {seoDescription && (
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-3xl">
                {seoDescription}
              </p>
            )}
          </div>

          {/* Rendered Page Content */}
          <div
            ref={contentBodyRef}
            className="cms-page-body prose dark:prose-invert max-w-none"
            onClick={(e) => {
              const target = e.target as HTMLElement | null;
              const openBtn = target?.closest('.open-codelab-btn') as HTMLElement | null;
              if (openBtn) {
                const rawLang = (
                  openBtn.getAttribute('data-lang') ||
                  openBtn.closest('[data-lang]')?.getAttribute('data-lang') ||
                  'python'
                ).toLowerCase();
                const launchTarget = openBtn.getAttribute('data-target') || 'compiler';
                const codeBlock = openBtn.closest('.cms-code-block, .cms-code-block-wrapper');
                const codeText = codeBlock?.querySelector('pre')?.textContent?.trim() || '';
                const langAlias: Record<string, string> = {
                  py: 'python',
                  js: 'javascript',
                  ts: 'typescript',
                  'c++': 'cpp',
                  'c#': 'csharp',
                };
                const normLang = langAlias[rawLang] || rawLang;

                if (codeText) {
                  try {
                    sessionStorage.setItem(
                      'skiltrix_compiler_prefill',
                      JSON.stringify({ code: codeText, language: normLang, timestamp: Date.now() })
                    );
                  } catch {
                    // ignore storage errors
                  }
                }

                if (launchTarget === 'codelab') {
                  navigate('/codelab', { state: { prefillCode: codeText, prefillLang: normLang } });
                } else {
                  navigate(`/compilers/${normLang}-compiler`, {
                    state: { prefillCode: codeText, prefillLang: normLang },
                  });
                }
                return;
              }

              const copyBtn = target?.closest('.copy-code-btn') as HTMLElement | null;
              if (!copyBtn) return;
              const codeBlock = copyBtn.closest('.cms-code-block');
              const preText = codeBlock?.querySelector('pre')?.textContent;
              if (preText !== undefined && preText !== null && navigator.clipboard) {
                navigator.clipboard.writeText(preText.trim());
                copyBtn.textContent = 'Copied!';
                setTimeout(() => {
                  copyBtn.textContent = 'Copy';
                }, 2000);
              }
            }}
          >
            {children}
          </div>

          {/* Bottom Next / Prev Navigation Footer */}
          <div className="mt-16 pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            {resolvedPrevPage ? (
              <Link
                to={resolvedPrevPage.url || resolvedPrevPage.path || "#"}
                onClick={() => {
                  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                  if (document.documentElement) document.documentElement.scrollTop = 0;
                  if (document.body) document.body.scrollTop = 0;
                }}
                className="w-full sm:w-auto flex items-center gap-3 px-5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:bg-indigo-50/40 dark:hover:bg-slate-800/80 shadow-xs transition-all group"
              >
                <ArrowLeft size={18} className="text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:-translate-x-1 transition-all" />
                <div className="text-left">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                    Previous Topic
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                    {resolvedPrevPage.title}
                  </div>
                </div>
              </Link>
            ) : <div />}

            {resolvedNextPage ? (
              <Link
                to={resolvedNextPage.url || resolvedNextPage.path || "#"}
                onClick={() => {
                  window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                  if (document.documentElement) document.documentElement.scrollTop = 0;
                  if (document.body) document.body.scrollTop = 0;
                }}
                className="w-full sm:w-auto flex items-center justify-end gap-3 px-5 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-indigo-400 dark:hover:border-indigo-500/50 hover:bg-indigo-50/40 dark:hover:bg-slate-800/80 shadow-xs transition-all group"
              >
                <div className="text-right">
                  <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500">
                    Next Topic
                  </div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                    {resolvedNextPage.title}
                  </div>
                </div>
                <ArrowRight size={18} className="text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
              </Link>
            ) : <div />}
          </div>
          </div>
          </div>
        </main>
      </div>
    </div>
  );
};
export default CoursePageShell;
