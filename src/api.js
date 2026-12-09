const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw new Error(body.error || 'Request failed')
  }
  return response.status === 204 ? null : response.json()
}

export function approvedSubmissions() {
  return request('/api/submissions')
}

export function getVisitorId() {
  let id = localStorage.getItem('visitorId')
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem('visitorId', id)
  }
  return id
}

export function mySubmissions(query = '') {
  const q = encodeURIComponent(query)
  return request(`/api/submissions/mine?visitor_id=${getVisitorId()}&q=${q}`)
}

export function submitText(text) {
  return request('/api/submissions', {
    method: 'POST',
    body: JSON.stringify({ text, visitor_id: getVisitorId() }),
  })
}

export function adminLogin(email, password) {
  return request('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export function adminSubmissions(token, status) {
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  return request(`/api/admin/submissions${query}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

export function updateSubmission(token, id, status) {
  return request(`/api/admin/submissions/${id}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ status }),
  })
}
