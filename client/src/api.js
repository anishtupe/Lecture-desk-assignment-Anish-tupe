import { useEffect, useState } from 'react'

const base = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '')
export const session = () => JSON.parse(sessionStorage.getItem('lectureDesk'))

export async function api(path, body, signal) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (session()) headers.Authorization = 'Bearer ' + session().token
  let response
  try {
    response = await fetch(base + path, {
      method: body ? 'POST' : 'GET', headers, signal, body: JSON.stringify(body)
    })
  } catch {
    throw new Error('Cannot reach Lecture Desk. Check your connection and try again.')
  }
  if (!response.ok) {
    if (response.status === 401 && session()) window.dispatchEvent(new Event('expired'))
    const data = await response.json().catch(() => ({}))
    const error = new Error(data.message || 'Unable to complete the request.')
    error.status = response.status
    throw error
  }
  return path.endsWith('/image') ? response.blob() : response.json()
}

export function useData(path) {
  const [state, set] = useState({})
  const [version, refresh] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    set(previous => previous.data ? previous : {})
    api(path, undefined, controller.signal)
      .then(data => { if (!controller.signal.aborted) set({ data }) })
      .catch(error => { if (!controller.signal.aborted) set({ error }) })
    return () => controller.abort()
  }, [path, version])
  return { ...state, reload: () => refresh(v => v + 1) }
}

export function useSubmit(action) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    setBusy(true)
    setError(null)
    try {
      await action(Object.fromEntries(new FormData(form)), form)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, submit, clear: () => setError(null) }
}
