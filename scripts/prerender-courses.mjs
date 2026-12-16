import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const INDEX_HTML_PATH = path.join(DIST, 'index.html');
const MANIFEST_PATH = path.join(ROOT, 'src', 'generated-courses', 'manifest.json');
const SITEMAP_PATH = path.join(DIST, 'sitemap.xml');
const SITE_ORIGIN = 'https://skiltrix.ascentracoresolutions.com';

const COURSE_SEO = {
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

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatSlug(slug) {
  return decodeURIComponent(slug)
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

function replaceMetaTag(html, pattern, replacement) {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return html.replace('</head>', `    ${replacement}\n  </head>`);
}

function main() {
  if (!fs.existsSync(INDEX_HTML_PATH) || !fs.existsSync(MANIFEST_PATH)) {
    console.warn('[prerender] dist/index.html or manifest.json missing, skipping.');
    return;
  }

  const baseHtml = fs.readFileSync(INDEX_HTML_PATH, 'utf8');
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));

  // Group entries by courseSlug
  const courses = new Map();
  const allUrls = new Set();

  for (const [key, val] of Object.entries(manifest)) {
    const cleanKey = key.toLowerCase();
    if (!cleanKey.startsWith('courses/')) continue;
    const parts = cleanKey.split('/').filter(Boolean);
    if (parts.length < 2) continue;

    const courseSlug = (val?.courseSlug || parts[1]).toLowerCase();
    const pageSlug = val?.slug || parts.slice(2).join('/');
    const rawPath = val?.urlPath || `/courses/${courseSlug}/${pageSlug}/`;
    const normPath = rawPath.endsWith('/') ? rawPath : `${rawPath}/`;

    if (!courses.has(courseSlug)) {
      courses.set(courseSlug, {
        slug: courseSlug,
        title: val?.courseTitle || formatSlug(courseSlug),
        lessons: [],
      });
    }
    courses.get(courseSlug).lessons.push({
      title: val?.title || formatSlug(pageSlug),
      urlPath: normPath,
      order: typeof val?.order === 'number' ? val.order : 9999,
      description: val?.seo?.description || '',
    });

    allUrls.add(`${SITE_ORIGIN}/courses/${courseSlug}/`);
    allUrls.add(`${SITE_ORIGIN}${normPath}`);
  }

  let courseCount = 0;
  for (const [slug, course] of courses.entries()) {
    course.lessons.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

    const seo = COURSE_SEO[slug] || {
      title: `${course.title} Course — Syllabus & Lessons | SkilTrix`,
      description: `Learn ${course.title} step by step with ${course.lessons.length} structured chapters, tutorials, and practical examples on SkilTrix.`,
    };
    const canonical = `${SITE_ORIGIN}/courses/${slug}/`;

    const jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: course.title,
      description: seo.description,
      url: canonical,
      provider: {
        '@type': 'Organization',
        name: 'SkilTrix',
        sameAs: `${SITE_ORIGIN}/`,
      },
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'online',
      },
    });

    const lessonListHtml = course.lessons
      .map(
        (lesson) =>
          `        <li><a href="${escapeHtml(lesson.urlPath)}">${escapeHtml(lesson.title)}</a></li>`
      )
      .join('\n');

    const rootMarkup = `<div id="root">
      <main style="max-width:960px;margin:0 auto;padding:2rem 1rem;font-family:system-ui,sans-serif;">
        <nav aria-label="Breadcrumb"><a href="/">Home</a> &rsaquo; <a href="/courses">Courses</a> &rsaquo; <span>${escapeHtml(course.title)}</span></nav>
        <h1>${escapeHtml(course.title)}</h1>
        <p>${escapeHtml(seo.description)}</p>
        <section>
          <h2>Course Curriculum (${course.lessons.length} Chapters &amp; Topics)</h2>
          <ol>
${lessonListHtml}
          </ol>
        </section>
      </main>
    </div>`;

    let html = baseHtml;
    html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(seo.title)}</title>`);
    html = replaceMetaTag(
      html,
      /<meta\s+name="description"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(seo.description)}" />`
    );
    html = replaceMetaTag(
      html,
      /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
      `<link rel="canonical" href="${escapeHtml(canonical)}" />`
    );
    html = replaceMetaTag(
      html,
      /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:url" content="${escapeHtml(canonical)}" />`
    );
    html = replaceMetaTag(
      html,
      /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta property="og:title" content="${escapeHtml(seo.title)}" />`
    );
    html = replaceMetaTag(
      html,
      /<meta\s+property="og:description"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta property="og:description" content="${escapeHtml(seo.description)}" />`
    );
    html = replaceMetaTag(
      html,
      /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="twitter:title" content="${escapeHtml(seo.title)}" />`
    );
    html = replaceMetaTag(
      html,
      /<meta\s+name="twitter:description"\s+content="[\s\S]*?"\s*\/?>/i,
      `<meta name="twitter:description" content="${escapeHtml(seo.description)}" />`
    );
    html = html.replace(
      '</head>',
      `    <script type="application/ld+json">${jsonLd}</script>\n  </head>`
    );
    html = html.replace('<div id="root"></div>', rootMarkup);

    const outDir = path.join(DIST, 'courses', slug);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
    courseCount += 1;
  }

  // Merge course & lesson URLs into dist/sitemap.xml if present
  if (fs.existsSync(SITEMAP_PATH)) {
    let sitemap = fs.readFileSync(SITEMAP_PATH, 'utf8');
    const existingLocs = new Set(
      [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((m) => m[1])
    );
    const missingEntries = [...allUrls]
      .filter((u) => !existingLocs.has(u))
      .sort()
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeHtml(u)}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${u.split('/').filter(Boolean).length <= 4 ? '0.9' : '0.7'}</priority>\n  </url>`
      );

    if (missingEntries.length > 0 && sitemap.includes('</urlset>')) {
      sitemap = sitemap.replace('</urlset>', `${missingEntries.join('\n')}\n</urlset>`);
      fs.writeFileSync(SITEMAP_PATH, sitemap, 'utf8');
    }
    console.log(`[prerender] Added ${missingEntries.length} URLs to dist/sitemap.xml`);
  }

  console.log(`[prerender] Generated ${courseCount} prerendered course overview pages.`);
}

main();
