import axios from "axios"
import { API_ORIGIN } from "./client"

const authApi = axios.create({
  baseURL: API_ORIGIN,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
})

export const getGlobalSignInUrl = (returnTo?: string) => {
  let target = returnTo || (window.location.pathname + window.location.search + window.location.hash)
  let safeReturnTo = "/"
  try {
    if (target.startsWith("/") && !target.startsWith("//") && !target.includes("\\")) {
      safeReturnTo = target
    } else {
      const parsed = new URL(target, window.location.origin)
      if (parsed.origin === window.location.origin) {
        safeReturnTo = parsed.pathname + parsed.search + parsed.hash
      }
    }
  } catch {
    safeReturnTo = "/"
  }
  if (/^\/(login|signup|auth)(\/|\?|$)/i.test(safeReturnTo)) {
    safeReturnTo = "/"
  }
  try {
    sessionStorage.setItem("sso_return_to", safeReturnTo)
  } catch {
    // Ignore storage quota issues in private browsing
  }
  return new URL("/login", window.location.origin).toString()
}

export const logoutUser = () => {
  const token = localStorage.getItem("skiltrix_access_token") || localStorage.getItem("access_token")
  const signout = authApi.post("/api/accounts/logout/", {}, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })
  localStorage.removeItem("user_id")
  localStorage.removeItem("access_token")
  localStorage.removeItem("refresh_token")
  localStorage.removeItem("skiltrix_access_token")
  sessionStorage.removeItem("skiltrix_access_token")
  return signout.catch(() => undefined).finally(() => { window.location.href = "/" })
}
