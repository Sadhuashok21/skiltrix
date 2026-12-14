import { useEffect, useRef } from "react"
import { useLocation } from "react-router-dom"
import { API_ORIGIN } from "../api/client"

const UTM_STORAGE_KEY = "as_utm_data"
const VISIT_DEDUPE_MS = 1500
const ERROR_DEDUPE_MS = 3000

const recentVisits = new Map<string, number>()
const recentErrors = new Map<string, number>()

interface UtmPayload {
  utm_source?: string
  utm_medium?: string
  utm_campaign?: string
}

function getUtmParams(search?: string): UtmPayload {
  if (typeof window === "undefined") return {}
  try {
    const params = new URLSearchParams(search ?? window.location.search)
    const source = params.get("utm_source") || params.get("source") || params.get("ref")
    if (source) {
      const utm: UtmPayload = {
        utm_source: source,
        utm_medium: params.get("utm_medium") || undefined,
        utm_campaign: params.get("utm_campaign") || undefined,
      }
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utm))
      return utm
    }
    const raw = sessionStorage.getItem(UTM_STORAGE_KEY) || localStorage.getItem(UTM_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        utm_source: parsed.utm_source || undefined,
        utm_medium: parsed.utm_medium || undefined,
        utm_campaign: parsed.utm_campaign || undefined,
      }
    }
  } catch {
    // ignore storage/URL errors
  }
  return {}
}

function getCurrentUserId(): string | null {
  if (typeof window === "undefined") return null
  try {
    const direct = localStorage.getItem("user_id") || sessionStorage.getItem("user_id")
    if (direct && direct.trim()) return direct.trim()

    for (const key of ["skiltrix_user", "as_auth_user", "user"]) {
      const raw = localStorage.getItem(key) || sessionStorage.getItem(key)
      if (raw) {
        const parsed = JSON.parse(raw)
        const id = parsed?.user_id || parsed?.id || parsed?.username
        if (id) return String(id)
      }
    }
  } catch {
    // ignore storage parse errors
  }
  return null
}

function getInsertionsBase(): string {
  // In local dev, Vite proxies /insertions to Django port 8000; in production, use API_ORIGIN
  const origin = (API_ORIGIN || window.location.origin).replace(/\/+$/, "")
  return `${origin}/insertions`
}

export function logPageVisit(pathname: string, search: string = ""): void {
  if (typeof window === "undefined") return
  const key = `${pathname}${search}`
  const now = Date.now()
  const last = recentVisits.get(key)
  if (last && now - last < VISIT_DEDUPE_MS) return
  recentVisits.set(key, now)

  const utm = getUtmParams(search)
  const userId = getCurrentUserId()
  const cleanPath = pathname || "/"
  const activityId = (utm.utm_source ? `utm:${utm.utm_source}:${cleanPath}` : `visit:${cleanPath}`).slice(0, 50)

  const payload = {
    activity_id: activityId,
    user_id: userId,
    utm_source: utm.utm_source ? utm.utm_source.slice(0, 100) : null,
    utm_medium: utm.utm_medium ? utm.utm_medium.slice(0, 100) : null,
    utm_campaign: utm.utm_campaign ? utm.utm_campaign.slice(0, 100) : null,
    platform: "web",
    platform_name: "skiltrix",
    version: "1.0",
  }

  fetch(`${getInsertionsBase()}/sfs_insert`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
    credentials: "include",
  }).catch(() => {})
}

export function logClientError(
  errorMsg: string,
  errorCode: number = 500,
  activityPath?: string
): void {
  if (typeof window === "undefined") return
  const msg = (errorMsg || "Unknown error").trim()
  if (!msg) return

  const route = activityPath || `${window.location.pathname}${window.location.search}`
  if (route.includes("/insertions/")) return

  const dedupeKey = `${errorCode}:${route}:${msg.slice(0, 120)}`
  const now = Date.now()
  const last = recentErrors.get(dedupeKey)
  if (last && now - last < ERROR_DEDUPE_MS) return
  recentErrors.set(dedupeKey, now)

  const utm = getUtmParams()
  const userId = getCurrentUserId()

  const payload = {
    error_msg: msg.slice(0, 2000),
    error_code: errorCode || 500,
    activity: route.slice(0, 500),
    user_id: userId,
    utm_source: utm.utm_source ? utm.utm_source.slice(0, 100) : null,
    utm_medium: utm.utm_medium ? utm.utm_medium.slice(0, 100) : null,
    utm_campaign: utm.utm_campaign ? utm.utm_campaign.slice(0, 100) : null,
    platform: "web",
    platform_name: "skiltrix",
    version: "1.0",
  }

  fetch(`${getInsertionsBase()}/sfs_error`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
    credentials: "include",
  }).catch(() => {})
}

export function PageActivityLogger() {
  const { pathname, search } = useLocation()
  const isInitialMount = useRef(true)

  useEffect(() => {
    logPageVisit(pathname, search)

    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    const timer = window.setTimeout(() => {
      const gtagFn = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag
      if (typeof gtagFn === "function") {
        gtagFn("event", "page_view", {
          page_path: `${pathname}${search}`,
          page_location: window.location.href,
          page_title: document.title,
        })
      }
    }, 150)
    return () => window.clearTimeout(timer)
  }, [pathname, search])

  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      const msg = event.message || event.error?.message || "Uncaught script error"
      const loc = event.filename ? ` (${event.filename}:${event.lineno}:${event.colno})` : ""
      logClientError(`${msg}${loc}`, 500, window.location.pathname)
    }

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason
      const msg =
        reason instanceof Error
          ? reason.message
          : typeof reason === "string"
            ? reason
            : "Unhandled promise rejection"
      logClientError(msg, 500, window.location.pathname)
    }

    window.addEventListener("error", onError)
    window.addEventListener("unhandledrejection", onUnhandledRejection)
    return () => {
      window.removeEventListener("error", onError)
      window.removeEventListener("unhandledrejection", onUnhandledRejection)
    }
  }, [])

  return null
}
