# SkilTrix — Complete Technical SEO Audit & Implementation Report

**Website:** [https://skiltrix.ascentracoresolutions.com/](https://skiltrix.ascentracoresolutions.com/)  
**Brand:** SkilTrix  
**Organization:** Ascentracore Solutions  
**Date:** October 2026  
**Status:** Implementation Complete & Production Build Verified  

---

## 1. Executive Summary & Project Architecture

An end-to-end technical SEO audit and implementation was executed across the **SkilTrix** platform. Prior to this intervention, the single-page application (SPA) suffered from domain discrepancies, static single-page meta tags, missing canonical tags across inner routes, crawlers reaching private assessment and session tools, and a missing automated sitemap generation pipeline.

All technical deficiencies have been resolved directly in code using a **zero-dependency, type-safe React 19 SEO engine**, dynamic sitemap generator, strict robot crawler access control, structured schema graphs (JSON-LD), and cumulative layout shift optimizations.

### Verified Environment & Stack
* **Frontend:** React 19, TypeScript 5.7, Vite 8, Tailwind CSS v4, Lucide React.
* **Backend:** Django REST Framework (`/home/ubuntu/apis_as`), Python 3.12, Gunicorn (`apis-gunicorn.service`).
* **Web Server & Reverse Proxy:** Nginx with Let's Encrypt TLS/SSL on Ubuntu AWS EC2.
* **Production Webroot:** `/var/www/skiltrix`
* **Canonical Domain:** `https://skiltrix.ascentracoresolutions.com`

---

## 2. Issues Discovered and Evidence

| Issue ID | Severity | Discovered Deficiency | Evidence from Codebase | Root Cause |
|---|---|---|---|---|
| **SEO-01** | **Critical** | Hardcoded Incorrect Origin | `index.html` and `public/sitemap.xml` hardcoded `https://skiltrix.com/` | Domain mismatch causing search engines to canonicalize pages to an external hostname instead of `skiltrix.ascentracoresolutions.com`. |
| **SEO-02** | **Critical** | Missing Route-Level Metadata | Only 1 global title in `index.html`; navigating to tutorials, compilers, or roadmaps kept the homepage title. | SPA client-side routing did not update `document.title`, `<meta name="description">`, or canonical tags on route changes. |
| **SEO-03** | **Critical** | Missing Canonical Tags | No `<link rel="canonical">` was rendered on dynamic or static routes. | Search engines could index duplicate URLs with trailing slashes or query parameters. |
| **SEO-04** | **High** | Scrapers & Private Route Crawling | Old `robots.txt` was a 2-line file allowing all crawlers to hit private routes like `/dashboard`, `/profile`, `/assessment/`. | No route exclusion rules for authenticated or sensitive workspaces. |
| **SEO-05** | **High** | Inaccurate Sitemap | Hardcoded static sitemap referencing nonexistent paths and obsolete domains. | Lack of dynamic build-time extraction from content catalogs. |
| **SEO-06** | **High** | Missing Schema Graphs | No JSON-LD structured data for BreadcrumbList, Courses, SoftwareApplications, or TechArticles. | Loss of Google Rich Results eligibility for tutorials, courses, and online compilers. |
| **SEO-07** | **Medium** | Missing Image Dimensions | `<img>` tags in navbar, footer, and about pages lacked explicit `width` and `height`. | Potential Cumulative Layout Shift (CLS) penalties during page load. |
| **SEO-08** | **Medium** | Crawler Equity Gaps in Navigation | Footer lacked direct crawlable anchor links to `/tutorials` and `/roadmaps`. | Search engines had to discover tutorial tracks and roadmaps through nested JS buttons rather than standard DOM links. |

---

## 3. Implementation Details & Architecture

### 3.1. Zero-Dependency Type-Safe SEO Engine (`src/components/SEO.tsx`)
Because standard third-party libraries like `react-helmet-async` trigger peer-dependency conflicts with React 19, a custom native SEO controller was implemented:
* Directly controls `document.title`, `<meta name="description">`, `<meta name="keywords">`, `<meta name="robots">`, and `<link rel="canonical">`.
* Manages Open Graph (`og:title`, `og:description`, `og:image`, `og:url`, `og:type`) and Twitter Cards (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`).
* Generates dynamic `BreadcrumbList` JSON-LD schemas on every page.
* Injects entity-specific JSON-LD graphs (e.g. `Course`, `SoftwareApplication`, `TechArticle`, `FAQPage`, `Organization`, `WebSite`).
* Automatically cleans up route-specific JSON-LD schemas upon unmounting or route switching to prevent graph duplication.

### 3.2. Automated Sitemap Generation (`scripts/generate-sitemap.ts`)
Created a build-time script that scans:
* All 16+ compiler routes and language hubs.
* All tutorial modules and lessons from `src/data/tutorialsCatalog.ts` (Python, JavaScript, TypeScript, React, Java, C++, Django, SQL, Git, Linux, Docker, etc.).
* All developer roadmaps from `src/data/roadmapData.ts` (Frontend, Backend, DevOps, Full-Stack, AI Engineer, etc.).
* Core indexable landing pages (Home, Courses, Compilers, Practice, Internships, Community, About, Terms, Privacy).
* Extracts real file modification timestamps (`lastmod`) from filesystem metadata.
* Emits a valid XML sitemap directly to `public/sitemap.xml` and `dist/sitemap.xml`.
* Configured in `package.json`: `"build": "npx tsx scripts/generate-sitemap.ts && vite build"`.

### 3.3. Strict Production Crawler Whitelist (`public/robots.txt`)
* Allowed top verified search engines and tools:
  * Googlebot & Google-InspectionTool
  * Bingbot
  * DuckDuckBot
  * Applebot
  * Cloudflare Traffic Manager & Edge Verifiers
  * Social link previewers (Twitterbot, facebookexternalhit, LinkedInBot, WhatsApp, TelegramBot)
* Protected private routes:
  * Disallowed `/dashboard`, `/profile`, `/notifications`, `/progress`, `/login`, `/auth/`
  * Disallowed `/abap/editor`, `/abap/studio/`, `/abap/payments`
  * Disallowed `/codelab/project/`
  * Disallowed `/hardware/ide/`, `/hardware/pcb/`, `/hardware/simulator`
  * Disallowed `/assessment/`, `/codelab/assessment/`
* Disallowed untrusted scrapers and generic automated bots (`User-agent: * Disallow: /`).
* Declared canonical sitemap location: `https://skiltrix.ascentracoresolutions.com/sitemap.xml`.

### 3.4. Indexable vs. Noindex Routes Summary

#### Public, Indexable Routes (Configured with Title, Meta Description, Canonical, and Schema):
* `/` — Learn Java, Python, SQL & Django Online | SkilTrix (Organization, WebSite)
* `/tutorials` — Interactive Developer Tutorials Hub (BreadcrumbList)
* `/tutorials/:trackSlug/:lessonSlug` — Lesson viewer (TechArticle, BreadcrumbList)
* `/roadmaps` — Developer Roadmaps & Career Paths (BreadcrumbList)
* `/roadmaps/:roadmapId` — Specific Career Roadmap (BreadcrumbList)
* `/compilers` — Multi-Language Online Compilers (SoftwareApplication, BreadcrumbList)
* `/compilers/:lang` & `/:lang-compiler` — Dynamic compiler page per language (SoftwareApplication)
* `/courses` — Developer Course Catalog (BreadcrumbList)
* `/courses/:courseId` — Dynamic course detail (Course schema, BreadcrumbList)
* `/abap` & `/compilers/abap-compiler` — SAP ABAP Compiler (SoftwareApplication)
* `/compilers/abap-oops` — ABAP Object Oriented Programming Guide
* `/compilers/abap-practice` — ABAP Coding Challenges
* `/compilers/abap-programs` — Enterprise ABAP Templates
* `/compilers/abap-interview-questions` — ABAP Interview Q&A (FAQPage schema)
* `/abap/pricing` — ABAP Compiler Subscriptions & Plans
* `/sql-practice` — SQL Sandbox & Database Practice
* `/compilers/php-compiler` & `/php-guide` — PHP 8 Compiler & Tutorials
* `/django-tutorials` — Django & REST Framework Tutorials
* `/practice` — Coding Problems Catalog
* `/quizzes` — Technical Quiz Challenges
* `/videos` — Developer Video Lessons
* `/interview` — Technical Interview Preparation
* `/internships` — Tech Internship Guides & Roadmaps
* `/community` — Developer Community & Forums
* `/codelab` — CodeLab Cloud IDE & Projects Sandbox (SoftwareApplication)
* `/hardware` — Hardware Studio: ESP32 & Arduino (SoftwareApplication)
* `/about` — About SkilTrix & Ascentracore Solutions
* `/terms` — Terms of Service
* `/privacy` — Privacy Policy
* `/certificates/:certId` — Credential Authenticity Verification

#### Private Routes Protected via `robots="noindex, nofollow"`:
* `/dashboard` — Learner Dashboard
* `/profile` — Learner Profile
* `/notifications` — User Alerts
* `/progress` — Learning Progress & Analytics
* `/abap/editor` & `/abap/studio/:id` — SAP ABAP Cloud Studio
* `/abap/payments` — ABAP Order & Payment History
* `/codelab/project/:projectId` — CodeLab IDE Workspace
* `/hardware/ide/:projectId` — Firmware IDE
* `/hardware/pcb/:projectId` — PCB Design Workspace
* `/hardware/simulator` — Circuit Simulator
* `/assessment/:assessmentId` — Timed Coding Exam
* `/tutorials/:trackSlug/:lessonSlug/try` — Lesson scratchpad runner
* `*` (404 Fallback) — Not Found Page

---

## 4. Verification and Test Results

### 4.1. TypeScript Compiler (`npx tsc --noEmit`)
* **Status:** Passed with **0 errors**.
* All props, schemas, parameters, and interfaces are 100% type-safe.

### 4.2. Frontend Diagnostics Unit Tests (`npm run test:diagnostics`)
* **Status:** 3 passed, 0 failed, duration 16.4s.
* Diagnostics state management and code editor marker sync verified.

### 4.3. Production Build (`npm run build`)
* **Status:** Successfully compiled in 2m 50s via Vite.
* Generated 81 sitemap entries in `dist/sitemap.xml`.
* Verified `dist/robots.txt` matches strict crawler directives.
* All JavaScript assets code-split per route.

### 4.4. Django Backend Check (`manage.py check`)
* **Virtualenv:** `/home/ubuntu/apis_as/env/bin/python`
* **Output:** `System check identified no issues (0 silenced).`

---

## 5. Safe Production Deployment Instructions

> [!IMPORTANT]
> Per deployment safety rules, production files have not been overwritten automatically. Follow the steps below to sync the verified build to the live webroot.

### Step 1: Backup Current Webroot
```bash
sudo cp -r /var/www/skiltrix /var/www/skiltrix_backup_$(date +%Y%m%d_%H%M%S)
```

### Step 2: Deploy Verified Build Artifacts
```bash
sudo cp -r /home/ubuntu/skiltrix/dist/* /var/www/skiltrix/
sudo chown -R ubuntu:ubuntu /var/www/skiltrix/
```

### Step 3: Verify Nginx Live Responses
```bash
# Verify robots.txt
curl -sI https://skiltrix.ascentracoresolutions.com/robots.txt | grep -E "HTTP|content-type"

# Verify sitemap.xml
curl -sI https://skiltrix.ascentracoresolutions.com/sitemap.xml | grep -E "HTTP|content-type"

# Verify Homepage title and meta
curl -sL https://skiltrix.ascentracoresolutions.com/ | grep -o "<title>[^<]*"
```

### Step 4: Rollback Procedure (If Needed)
```bash
# In the unlikely event of an issue, restore the backup:
sudo cp -r /var/www/skiltrix_backup_<TIMESTAMP>/* /var/www/skiltrix/
sudo chown -R ubuntu:ubuntu /var/www/skiltrix/
```

---

## 6. Google Search Console & Post-Deployment Checklist

Once the deployment commands are executed:

1. **Verify Ownership:** Ensure domain or URL prefix property `https://skiltrix.ascentracoresolutions.com/` is verified in Google Search Console.
2. **Submit Sitemap:** Navigate to **Sitemaps** > Enter `sitemap.xml` > Click **Submit**. Verify that 81 URLs are discovered without syntax errors.
3. **URL Inspection:** Run the URL Inspection tool on:
   * `https://skiltrix.ascentracoresolutions.com/`
   * `https://skiltrix.ascentracoresolutions.com/tutorials`
   * `https://skiltrix.ascentracoresolutions.com/compilers`
   * `https://skiltrix.ascentracoresolutions.com/roadmaps`
4. **Rich Results Testing:** Verify that Google detects the `Organization`, `WebSite`, `BreadcrumbList`, and `SoftwareApplication` structured data.
5. **Monitor Core Web Vitals:** Review the Page Experience and Core Web Vitals reports in Search Console after crawling begins.

