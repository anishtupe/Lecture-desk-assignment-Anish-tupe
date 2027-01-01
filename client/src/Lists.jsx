import React from 'react'
import { CalendarOff, Plus } from 'lucide-react'
import { useData } from './api'
import { Cover, Heading, Pending, Table, formatDate } from './ui'

export function Instructors() {
  const faculty = useData('/instructors')
  return <div className="stack">
    <Heading title="Instructors" note="Faculty directory and current lecture assignments." />
    {!faculty.data ? <Pending resource={faculty} /> : faculty.data.length ?
      <Table columns={['Name', 'Email', 'Scheduled lectures']} variant="directory">
        {faculty.data.map(user => <tr key={user._id}>
          <td><strong>{user.name}</strong></td><td>{user.email}</td>
          <td><span className="mobile">Scheduled lectures · </span>{user.lectureCount}</td>
        </tr>)}
      </Table> : <p>No instructors registered.</p>}
  </div>
}

export function Courses() {
  const courses = useData('/courses')
  return <div className="stack">
    <Heading title="Courses" note="Active curriculum programs and scheduled lecture batches.">
      <a className="button" href="#courses/new"><Plus />Add course</a>
    </Heading>
    {!courses.data ? <Pending resource={courses} /> : courses.data.length ?
      <Table columns={['Course', 'Level', 'Batches', 'Action']} variant="catalog">
        {courses.data.map(item => <tr key={item._id}>
          <td><div className="summary"><Cover id={item._id} />
            <div><strong>{item.name}</strong><p>{item.description}</p></div>
          </div></td>
          <td><span className="tag">{item.level}</span></td>
          <td>{item.lectureCount}<span className="mobile"> batches</span></td>
          <td><a href={'#courses/' + item._id}>View batches</a></td>
        </tr>)}
      </Table> : <section className="panel empty"><h2>No courses yet</h2><p>Add a course to start scheduling lectures.</p></section>}
  </div>
}

export function Schedule() {
  const lectures = useData('/lectures/me')
  return <div className="stack schedule">
    <Heading title="My Lectures" note="Your assigned lecture dates and batches." />
    {!lectures.data ? <Pending resource={lectures} /> : lectures.data.length ?
      <Table columns={['Date', 'Course', 'Batch']} variant="dates">
        {lectures.data.map(item => <tr key={item._id}>
          <td>{formatDate(item.date, true)}</td>
          <td><strong>{item.course.name}</strong></td>
          <td><span className="tag">{item.batch || 'Lecture'}</span></td>
        </tr>)}
      </Table> : <section className="empty panel">
        <CalendarOff /><h2>No lectures scheduled</h2>
        <p>You do not have any lecture dates assigned yet. Check with the academic coordinator if you expect a batch assignment.</p>
        <button className="secondary" onClick={lectures.reload}>Refresh schedule</button>
      </section>}
  </div>
}
