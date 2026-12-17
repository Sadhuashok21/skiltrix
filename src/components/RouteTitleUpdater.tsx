import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const LANDING_TITLE =
  "SkilTrix — Learn, Practice & Code Online | SAP ABAP, CodeLab, SQL, Django";

const STATIC_ROUTE_TITLES: Record<string, string> = {
  "/": LANDING_TITLE,
  "/tutorials": "Tutorials | SkilTrix",
  "/courses": "Courses | SkilTrix",
  "/roadmaps": "Learning Roadmaps | SkilTrix",
  "/dashboard": "Dashboard | SkilTrix",
  "/videos": "Video Lessons | SkilTrix",
  "/quizzes": "Quizzes | SkilTrix",
  "/progress": "My Progress | SkilTrix",
  "/community": "Community | SkilTrix",
  "/interview": "Interview Preparation | SkilTrix",
  "/jobs-internships": "Jobs & Internships | SkilTrix",
  "/internships": "Jobs & Internships | SkilTrix",
  "/jobs": "Jobs & Internships | SkilTrix",
  "/profile": "Profile | SkilTrix",
  "/notifications": "Notifications | SkilTrix",
  "/about": "About | SkilTrix",
  "/codelab": "CodeLab | SkilTrix",
  "/codelab/company-assessments": "Placement Preparation | SkilTrix",
  "/assessments": "Assessments | SkilTrix",
  "/hardware": "Hardware Lab | SkilTrix",
  "/hardware/simulator": "Circuit Simulator | SkilTrix",
  "/abap": "SAP ABAP Lab | SkilTrix",
  "/abap/pricing": "SAP ABAP Pricing | SkilTrix",
  "/abap/payments": "SAP ABAP Payments | SkilTrix",
  "/abap/editor": "SAP ABAP Editor | SkilTrix",
  "/compilers/abap-oops": "SAP ABAP OOPs Guide | SkilTrix",
  "/compilers/abap-compiler": "SAP ABAP Online Compiler | SkilTrix",
  "/compilers/abap-online-compiler": "SAP ABAP Online Compiler | SkilTrix",
  "/compilers/abap-practice": "SAP ABAP Practice | SkilTrix",
  "/compilers/abap-programs": "SAP ABAP Programs | SkilTrix",
  "/compilers/abap-interview-questions": "SAP ABAP Interview Questions | SkilTrix",
  "/sql-practice": "SQL Practice | SkilTrix",
  "/php-guide": "PHP Tutorials | SkilTrix",
  "/php-tutorials": "PHP Tutorials | SkilTrix",
  "/django-tutorials": "Django Tutorials | SkilTrix",
  "/login": "Sign In | SkilTrix",
  "/auth/callback": "Sign In | SkilTrix",
};

const ACRONYMS = new Set(["ai", "api", "abap", "c", "cpp", "css", "html", "ide", "js", "pcb", "php", "sap", "sql", "ts", "ui", "ux"]);

function formatSlug(slug: string): string {
  return decodeURIComponent(slug)
    .split(/[-_]+/)
    .filter(Boolean)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS.has(lower)) return lower.toUpperCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

/**
 * Resolves a page title from the current pathname (route-based).
 */
export function getTitleForPathname(pathname: string): string {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  if (STATIC_ROUTE_TITLES[normalized]) {
    return STATIC_ROUTE_TITLES[normalized];
  }

  if (normalized === "/compiler" || normalized === "/compilers") {
    return "Online Compilers | SkilTrix";
  }

  const segments = normalized.split("/").filter(Boolean);

  if (segments[0] === "courses" && segments.length >= 2) {
    if (segments.length === 2) {
      return `${formatSlug(segments[1])} | SkilTrix`;
    }
    const pageTitle = formatSlug(segments[segments.length - 1]);
    const courseTitle = formatSlug(segments[1]);
    return `${pageTitle} | ${courseTitle} - SkilTrix`;
  }

  if ((segments[0] === "compiler" || segments[0] === "compilers") && segments.length >= 2) {
    return `${formatSlug(segments[1])} | SkilTrix`;
  }

  if (segments[0] === "tutorials") {
    if (segments.length === 2) {
      return `${formatSlug(segments[1])} Tutorials | SkilTrix`;
    }
    if (segments.length === 3) {
      return `${formatSlug(segments[2])} | ${formatSlug(segments[1])} Tutorials - SkilTrix`;
    }
    if (segments.length >= 4 && segments[3] === "try") {
      return `Try ${formatSlug(segments[2])} | ${formatSlug(segments[1])} Tutorials - SkilTrix`;
    }
  }

  if (segments[0] === "roadmaps" && segments.length >= 2) {
    return `${formatSlug(segments[1])} Roadmap | SkilTrix`;
  }

  if (segments[0] === "certificates" && segments.length >= 2) {
    return `Certificate | SkilTrix`;
  }

  if (segments[0] === "codelab" && segments[1] === "project") {
    return "CodeLab IDE | SkilTrix";
  }

  if (
    segments[0] === "assessments" ||
    segments[0] === "assessment" ||
    (segments[0] === "codelab" && segments[1] === "assessment")
  ) {
    return "Coding Assessment | SkilTrix";
  }

  if (segments[0] === "hardware") {
    if (segments[1] === "ide") return "Firmware IDE | SkilTrix";
    if (segments[1] === "pcb") return "PCB Workspace | SkilTrix";
    if (segments[1] === "simulator") return "Circuit Simulator | SkilTrix";
  }

  if (segments[0] === "abap" && segments[1] === "studio") {
    return "SAP ABAP Studio | SkilTrix";
  }

  if (segments.length > 0) {
    const label = segments.map(formatSlug).join(" - ");
    return `${label} | SkilTrix`;
  }

  return LANDING_TITLE;
}

export default function RouteTitleUpdater() {
  const { pathname } = useLocation();

  useEffect(() => {
    const nextTitle = getTitleForPathname(pathname);
    if (nextTitle) {
      document.title = nextTitle;
    }
  }, [pathname]);

  return null;
}
