import React, { useState } from 'react'
import { FileUp } from 'lucide-react'
import { api, useSubmit } from './api'
import { Back, Heading, Notice } from './ui'

async function readCover(file) {
  if (file.size > 2 * 1024 * 1024) throw new Error('Choose an image under 2 MB.')
  try {
    const bitmap = await createImageBitmap(file)
    bitmap.close()
  } catch {
    throw new Error('This image cannot be opened. Choose another file.')
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('Unable to read the selected file.'))
    reader.readAsDataURL(file)
  })
}

export default function AddCourse() {
  const [fileName, setFileName] = useState('')
  const { submit, busy, error } = useSubmit(async values => {
    const image = await readCover(values.image)
    const course = await api('/courses', { ...values, image })
    location.hash = 'courses/' + course._id
  })
  return <div className="stack create">
    <Back />
    <Heading title="Add course" note="Create a new course entry before scheduling lecture batches." />
    <form className="panel pad" onSubmit={submit}>
      <label>Course name<input name="name" required maxLength={120} /></label>
      <label>Level<select name="level">
        {['Beginner', 'Intermediate', 'Advanced'].map(level => <option key={level}>{level}</option>)}
      </select></label>
      <label>Description<textarea name="description" rows="5" required maxLength={3000} /></label>
      <label>Course image<span className="upload">
        <FileUp />{fileName || 'Choose a cover image'}
        <small>PNG, JPG or WebP up to 2 MB (16:9 recommended)</small>
        <input type="file" required name="image" accept="image/jpeg,image/png,image/webp"
          onChange={event => setFileName(event.target.files[0]?.name || '')} />
      </span></label>
      <Notice error={error} />
      <div className="actions"><a className="button secondary" href="#courses">Cancel</a>
        <button disabled={busy}>{busy ? 'Saving…' : 'Save course'}</button></div>
    </form>
  </div>
}
