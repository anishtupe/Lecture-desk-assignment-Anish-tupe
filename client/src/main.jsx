import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpen, Calendar, CalendarDays, LogOut, Mail, Users } from 'lucide-react'
import { api, session, useSubmit } from './api'
import { Notice } from './ui'
import { Courses, Instructors, Schedule } from './Lists'
import AddCourse from './AddCourse'
import Course from './Course'
import './style.css'
import './mobile.css'

function Brand({ institute }) {
  return <div className="brand"><span><Calendar /></span><div>Lecture Desk
    {institute && <small>Ideamagix Technical Institute</small>}</div></div>
}

function Login({ onLogin, expired }) {
  const { submit, busy, error } = useSubmit(async values => onLogin(await api('/auth/login', values)))
  return <main className="login"><div className="stack">
    <Brand institute />
    <section className="panel pad stack">
      <div><h2>Sign in</h2><p>Enter your institute credentials to open your schedule or admin workspace.</p></div>
      <form onSubmit={submit}>
        <label>Email address<span className="email"><Mail /><input name="email" type="email" autoComplete="username" required /></span></label>
        <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <Notice error={error || (expired && new Error('Your session expired. Sign in again.'))} />
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </section>
    <small>Internal scheduling portal. Contact IT support for account access.</small>
  </div></main>
}

function App() {
  const [account, setAccount] = useState(session)
  const [expired, setExpired] = useState(false)
  const [hash, setHash] = useState(location.hash)
  function signOut(timeout) {
    sessionStorage.removeItem('lectureDesk')
    setAccount(null)
    setExpired(timeout)
    location.hash = ''
  }
  useEffect(() => {
    const change = () => { setHash(location.hash); window.scrollTo(0, 0) }
    const expire = () => signOut(true)
    window.addEventListener('hashchange', change)
    window.addEventListener('expired', expire)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('expired', expire)
    }
  }, [])
  if (!account) return <Login expired={expired} onLogin={data => {
    sessionStorage.setItem('lectureDesk', JSON.stringify(data))
    setAccount(data)
  }} />

  const admin = account.user.role === 'admin'
  const [page, id] = hash.slice(1).split('/')
  const courses = page === 'courses'
  const links = admin ? [['instructors', 'Instructors', Users], ['courses', 'Courses', BookOpen]]
    : [['lectures', 'My Lectures', CalendarDays]]
  const active = admin ? (courses ? 'courses' : 'instructors') : 'lectures'
  let content = admin ? <Instructors /> : <Schedule />
  if (admin && courses) {
    content = !id ? <Courses /> : id === 'new' ? <AddCourse /> : <Course key={id} id={id} />
  }
  return <div className="layout">
    <aside>
      <Brand />
      <nav aria-label="Workspace">{links.map(([path, label, Icon]) =>
        <a key={path} href={'#' + path} aria-current={active === path ? 'page' : undefined}><Icon />{label}</a>
      )}</nav>
      <footer>
        <div>{account.user.name}<small>{admin ? 'Academic Coordinator' : 'Instructor'}</small></div>
        <button aria-label="Sign out" onClick={() => signOut(false)}><LogOut /><span>Sign out</span></button>
      </footer>
    </aside>
    <main>{content}</main>
  </div>
}

createRoot(document.getElementById('root')).render(<App />)
