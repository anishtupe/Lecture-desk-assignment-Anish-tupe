import React, { useState, useEffect } from 'react'
import { ArrowLeft, CircleAlert, ImageOff } from 'lucide-react'
import { useData } from './api'

export function Heading({ title, note, children }) {
  return <header><div><h1>{title}</h1><p>{note}</p></div>{children}</header>
}

export function Back() {
  return <a className="back" href="#courses"><ArrowLeft /> Courses</a>
}

export function Notice({ error }) {
  if (!error) return null
  return <div className="error" role="alert"><CircleAlert /><div>
    {error.status === 409 && <strong>Date clash detected</strong>}
    {error.message} {error.status === 409 && 'Select a different date or instructor.'}
  </div></div>
}

export function Pending({ resource }) {
  if (!resource.error) return <p role="status">Loading…</p>
  return <div><Notice error={resource.error} /><button onClick={resource.reload}>Try again</button></div>
}

export function Cover({ id }) {
  const { data, error, reload } = useData('/courses/' + id + '/image')
  const [src, setSrc] = useState()
  useEffect(() => {
    if (!data) return
    const url = URL.createObjectURL(data)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [data])
  if (error) return <button className="secondary" aria-label="Retry image" onClick={reload}><ImageOff /></button>
  return src ? <img className="cover" src={src} alt="" /> : <span className="cover" />
}

export function Table({ columns, children, variant = '' }) {
  return <div className="panel"><table className={variant}>
    <thead><tr>{columns.map(label => <th key={label}>{label}</th>)}</tr></thead>
    <tbody>{children}</tbody>
  </table></div>
}

export function formatDate(date, weekday = false) {
  return new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    weekday: weekday ? 'short' : undefined
  })
}
