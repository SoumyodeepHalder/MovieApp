import { useEffect, useState } from 'react'

export const image = (path, size = 'w342') =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null

/** Fetch JSON from the Django API. Pass null to skip. */
export function useApi(url) {
  const [state, setState] = useState({ url: null, data: null, error: null })

  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => null)
        if (!response.ok || !body) {
          throw new Error(body?.error || 'The server is not responding. Is Django running?')
        }
        setState({ url, data: body, error: null })
      })
      .catch((error) => {
        if (error.name !== 'AbortError') setState({ url, data: null, error: error.message })
      })
    return () => controller.abort()
  }, [url])

  // Never show the previous page's data under a new URL.
  const current = state.url === url
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: Boolean(url) && !current,
  }
}

/** Call the API with the CSRF token Django expects on anything that changes data. */
export async function send(url, { method = 'GET', body } = {}) {
  const token = document.cookie.match(/(?:^|; )csrftoken=([^;]+)/)?.[1]
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && method !== 'GET' && { 'X-CSRFToken': token }),
    },
    body: body && JSON.stringify(body),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) {
    const error = new Error(data?.error || 'Something went wrong. Is Django running?')
    error.status = response.status
    error.fields = data?.errors
    throw error
  }
  return data
}
