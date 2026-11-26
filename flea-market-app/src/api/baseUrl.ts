export function getApiBaseUrl() {
  const baseUrl = import.meta.env.VITE_API_BASE_URL?.trim()
  return baseUrl ? baseUrl.replace(/\/$/, '') : undefined
}
