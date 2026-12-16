const DEFAULT_API_URL = "https://apis.ascentracoresolutions.com"

/** Account and SSO endpoints are rooted at the API host, not the app API path. */
export function getApiOrigin(): string {
  const configured =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_ORIGIN ||
    DEFAULT_API_URL

  try {
    return new URL(configured).origin
  } catch {
    return DEFAULT_API_URL
  }
}
