import api from "./client"

export const getMyProfile = async () => {
  const userId = localStorage.getItem("user_id")
  if (!userId) return null
  const response = await api.get("/profiles/", { params: { user_id: userId } })
  return Array.isArray(response.data) ? response.data[0] ?? null : response.data
}

export const getPublicProfile = async (identifier: string) => {
  const response = await api.get(`/profiles/${encodeURIComponent(identifier)}/public/`)
  return response.data as {
    profile: Record<string, unknown> & {
      user?: {
        user_id?: string
        username?: string
        name?: string
        lastname?: string
        profile?: string
      }
      bio?: string
      avatar_url?: string
      banner_url?: string
      xp?: number
      streak?: number
      earned_badges?: string[]
      created_at?: string
    }
    stats?: {
      courses_enrolled: number
      courses_completed: number
      problems_solved: number
      quizzes_passed: number
      discussions_count: number
    }
    courses?: Array<{
      course_id: string
      name: string
      description?: string
      progress_percent: number
      is_completed: boolean
      enrolled_at?: string
      completed_at?: string
    }>
    skills?: string[]
    badges?: Array<{
      badge_id: string
      name: string
      icon?: string
      description?: string
    }>
    activity?: Array<{
      date: string
      problems_solved?: number
      quizzes_completed?: number
      xp_earned?: number
      minutes_spent?: number
    }>
  }
}

export const updateProfile = async (data: {
  bio?: string
  name?: string
  avatar_url?: string
  banner_url?: string
}) => {
  const userId = localStorage.getItem("user_id")
  if (!userId) throw new Error("Sign in before updating your profile.")
  const response = await api.patch(`/profiles/${encodeURIComponent(userId)}/`, data)
  return response.data
}
