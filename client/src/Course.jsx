import React, { useState } from 'react'
import { api, useData, useSubmit } from './api'
import { Back, Cover, Notice, Pending, Table, formatDate } from './ui'

function Booking({ course, onSaved }) {
  const teachers = useData('/instructors')
  const [saved, setSaved] = useState(false)
  const { submit, busy, error, clear } = useSubmit(async (values, form) => {
    await api('/courses/' + course._id + '/lectures', values)
    form.reset()
    setSaved(true)
    onSaved()
  })
  if (!teachers.data) return <Pending resource={teachers} />
  if (!teachers.data.length) return <p>No instructors available.</p>
  const clash = error?.status === 409
  return <form className="panel pad" onSubmit={submit} onChange={event => {
    setSaved(false)
    if (event.target.name !== 'batch') clear()
  }}>
    <div><h2>Add lecture</h2><p>Assign a batch, instructor, and calendar date.</p></div>
    <Notice error={error} />
    {saved && <strong role="status">Lecture scheduled.</strong>}
    <label>Batch name<input name="batch" required maxLength={100} /></label>
    <label>Instructor<select name="instructor" required defaultValue="">
      <option value="" disabled>Select instructor</option>
      {teachers.data.map(user => <option value={user._id} key={user._id}>{user.name}</option>)}
    </select></label>
    <label>Date<input type="date" name="date" required aria-invalid={clash} /></label>
    <button disabled={busy || clash}>{busy ? 'Scheduling…' : 'Schedule lecture'}</button>
  </form>
}

export default function Course({ id }) {
  const resource = useData('/courses/' + id)
  const course = resource.data
  if (!course) return <div className="stack"><Back /><Pending resource={resource} /></div>
  return <div className="stack">
    <Back />
    <div className="summary"><Cover id={id} /><div>
      <div className="title"><h1>{course.name}</h1><span className="tag">{course.level}</span></div>
      <p>{course.description}</p>
    </div></div>
    <div className="split">
      <section><h2>Lecture batches</h2>
        {course.lectures.length ? <Table columns={['Batch', 'Instructor', 'Date']}>
          {course.lectures.map(item => <tr key={item._id}>
            <td><strong>{item.batch || 'Lecture'}</strong></td>
            <td>{item.instructor.name}</td><td>{formatDate(item.date)}</td>
          </tr>)}
        </Table> : <p className="panel pad">No lectures scheduled for this course.</p>}
      </section>
      <Booking course={course} onSaved={resource.reload} />
    </div>
  </div>
}
