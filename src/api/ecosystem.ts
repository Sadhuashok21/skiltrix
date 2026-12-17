import api from "./client"

export const getEcoTechnologies = async () => {
  const res = await api.get("/ecosystem/technologies/")
  return res.data
}

export const getEcoLearningPaths = async (category?: string) => {
  const res = await api.get("/ecosystem/learning-paths/", { params: category ? { category } : {} })
  return res.data
}

export const getEcoLearningPathDetail = async (pathKey: string) => {
  const res = await api.get(`/ecosystem/learning-paths/${encodeURIComponent(pathKey)}/`)
  return res.data
}

export const getMarketplaceProjects = async (params?: {
  category?: string
  difficulty?: string
  technology?: string
  free?: string
  q?: string
  page?: number
}) => {
  const res = await api.get("/ecosystem/projects/", { params })
  return res.data
}

export const getMarketplaceProjectDetail = async (projectKey: string) => {
  const res = await api.get(`/ecosystem/projects/${encodeURIComponent(projectKey)}/`)
  return res.data
}

export const submitMarketplaceProject = async (
  projectKey: string,
  payload: { github_url: string; live_demo_url?: string; notes?: string; mark_completed?: boolean }
) => {
  const res = await api.post(`/ecosystem/projects/${encodeURIComponent(projectKey)}/submit/`, payload)
  return res.data
}

export const getCourseEcosystemMeta = async (courseId: string) => {
  const res = await api.get(`/ecosystem/courses/${encodeURIComponent(courseId)}/`)
  return res.data
}

export const getSmartRecommendations = async () => {
  const res = await api.get("/ecosystem/recommendations/")
  return res.data
}
