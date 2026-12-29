const API_URL = '/api'

export async function api(path, options = {}) {
  const token = localStorage.getItem('gq-token')
  const headers = new Headers(options.headers || {})
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    body: options.body && !(options.body instanceof FormData) ? JSON.stringify(options.body) : options.body,
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`)
  return data
}

export function saveSession({ token, user }) {
  localStorage.setItem('gq-token', token)
  localStorage.setItem('gq-user', JSON.stringify(user))
}

export function clearSession() {
  localStorage.removeItem('gq-token')
  localStorage.removeItem('gq-user')
}

export function readSession() {
  try {
    const user = JSON.parse(localStorage.getItem('gq-user') || 'null')
    return localStorage.getItem('gq-token') && user ? { token: localStorage.getItem('gq-token'), user } : null
  } catch {
    return null
  }
}
