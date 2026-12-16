import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { TUTORIAL_TRACKS } from "../src/data/tutorialsCatalog.ts"
import { OFFICIAL_ROADMAPS_DATA } from "../src/data/roadmapData.ts"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT_DIR = path.resolve(__dirname, "..")
const PUBLIC_SITEMAP_PATH = path.resolve(ROOT_DIR, "public/sitemap.xml")

const SITE_ORIGIN = "https://skiltrix.ascentracoresolutions.com"

interface SitemapEntry {
  path: string
  priority: string
  changefreq: "daily" | "weekly" | "monthly"
  lastmod?: string
}

// Get file mtime as YYYY-MM-DD
function getFileDate(filePath: string): string {
  try {
    const stats = fs.statSync(filePath)
    return stats.mtime.toISOString().split("T")[0]
  } catch {
    return new Date().toISOString().split("T")[0]
  }
}

const tutorialsDate = getFileDate(path.resolve(ROOT_DIR, "src/data/tutorialsCatalog.ts"))
const roadmapDate = getFileDate(path.resolve(ROOT_DIR, "src/data/roadmapData.ts"))
const appDate = getFileDate(path.resolve(ROOT_DIR, "src/App.tsx"))

const entries: SitemapEntry[] = [
  // Core Platform
  { path: "/", priority: "1.0", changefreq: "daily", lastmod: appDate },
  { path: "/tutorials", priority: "0.95", changefreq: "daily", lastmod: tutorialsDate },
  { path: "/roadmaps", priority: "0.90", changefreq: "weekly", lastmod: roadmapDate },
  { path: "/compilers", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compiler", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/practice", priority: "0.85", changefreq: "daily", lastmod: appDate },
  { path: "/courses", priority: "0.85", changefreq: "weekly", lastmod: appDate },

  // Programming Language Compilers
  { path: "/compilers/java-compiler", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/python-compiler", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/cpp-compiler", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/c-compiler", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/javascript-compiler", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/typescript-compiler", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/sql-compiler", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/html-compiler", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/css-compiler", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/php-compiler", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/rust-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/go-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/csharp-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/ruby-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/kotlin-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/swift-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/dart-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/r-compiler", priority: "0.80", changefreq: "weekly", lastmod: appDate },

  // SAP ABAP Learning & Compiler Suite
  { path: "/compilers/abap-compiler", priority: "0.95", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/abap-oops", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/abap-practice", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/abap-programs", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/compilers/abap-interview-questions", priority: "0.90", changefreq: "weekly", lastmod: appDate },
  { path: "/abap/pricing", priority: "0.80", changefreq: "monthly", lastmod: appDate },

  // Practice & Dedicated Topic Hubs
  { path: "/sql-practice", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/php-guide", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/php-tutorials", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/django-tutorials", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/placement-preparation", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/codelab", priority: "0.85", changefreq: "weekly", lastmod: appDate },
  { path: "/hardware", priority: "0.75", changefreq: "weekly", lastmod: appDate },
  { path: "/interview", priority: "0.80", changefreq: "weekly", lastmod: appDate },
  { path: "/internships", priority: "0.75", changefreq: "weekly", lastmod: appDate },
  { path: "/quizzes", priority: "0.75", changefreq: "weekly", lastmod: appDate },
  { path: "/videos", priority: "0.75", changefreq: "weekly", lastmod: appDate },
  { path: "/community", priority: "0.70", changefreq: "weekly", lastmod: appDate },

  // Institutional & Legal
  { path: "/about", priority: "0.60", changefreq: "monthly", lastmod: appDate },
  { path: "/terms", priority: "0.50", changefreq: "monthly", lastmod: appDate },
  { path: "/privacy", priority: "0.50", changefreq: "monthly", lastmod: appDate },
]

// Add Tutorial Tracks & Lessons
for (const track of TUTORIAL_TRACKS) {
  entries.push({
    path: `/tutorials/${track.id}`,
    priority: "0.85",
    changefreq: "weekly",
    lastmod: tutorialsDate,
  })

  for (const moduleItem of track.modules || []) {
    for (const lesson of moduleItem.lessons || []) {
      entries.push({
        path: `/tutorials/${track.id}/${lesson.slug}`,
        priority: "0.80",
        changefreq: "weekly",
        lastmod: tutorialsDate,
      })
    }
  }
}

// Add Official Roadmaps
for (const roadmap of OFFICIAL_ROADMAPS_DATA) {
  entries.push({
    path: `/roadmaps/${roadmap.key}`,
    priority: "0.85",
    changefreq: "weekly",
    lastmod: roadmapDate,
  })
}

// Deduplicate entries by path
const seenPaths = new Set<string>()
const uniqueEntries = entries.filter((entry) => {
  if (seenPaths.has(entry.path)) return false
  seenPaths.add(entry.path)
  return true
})

const xmlLines = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
]

for (const entry of uniqueEntries) {
  xmlLines.push("  <url>")
  xmlLines.push(`    <loc>${SITE_ORIGIN}${entry.path}</loc>`)
  if (entry.lastmod) {
    xmlLines.push(`    <lastmod>${entry.lastmod}</lastmod>`)
  }
  xmlLines.push(`    <changefreq>${entry.changefreq}</changefreq>`)
  xmlLines.push(`    <priority>${entry.priority}</priority>`)
  xmlLines.push("  </url>")
}

xmlLines.push("</urlset>")
xmlLines.push("")

const xmlContent = xmlLines.join("\n")
fs.writeFileSync(PUBLIC_SITEMAP_PATH, xmlContent, "utf8")
console.log(`[generate-sitemap] Successfully generated ${uniqueEntries.length} sitemap URLs at ${PUBLIC_SITEMAP_PATH}`)

