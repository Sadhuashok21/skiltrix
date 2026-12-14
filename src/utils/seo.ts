/**
 * Convert a title or course name into a clean, SEO-friendly URL slug.
 */
export function slugifySeo(text: string): string {
  return (text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Update document.title and meta description tag for SEO.
 */
export function setPageSeo(title: string, description?: string) {
  if (title) {
    document.title = title;
  }
  if (description) {
    const meta = document.querySelector('meta[name="description"]');
    if (meta) {
      meta.setAttribute("content", description);
    }
  }
}
