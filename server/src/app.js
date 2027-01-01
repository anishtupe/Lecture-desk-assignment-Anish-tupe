import express from 'express'
import cors from 'cors'
import { login, requireRole } from './auth.js'
import { courses } from './courses.js'
import { User, Lecture, withCounts } from './models.js'

export function createApp({ secret, origin }) {
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.')
  if (!origin) throw new Error('Set CLIENT_ORIGIN.')
  const app = express()
  app.locals.secret = secret
  app.use(cors({ origin }))
  app.get('/api/health', (req, res) => {
    const ready = User.db.readyState === 1
    res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'unavailable' })
  })
  app.use(express.json({ limit: '3mb' }))
  app.post('/api/auth/login', login)
  app.use('/api/courses', requireRole('admin'), courses)

  app.get('/api/instructors', requireRole('admin'), async (req, res) => {
    res.json(await withCounts(User.find({ role: 'instructor' }).select('name email'), 'instructor'))
  })

  app.get('/api/lectures/me', requireRole('instructor'), async (req, res) => {
    const lectures = await Lecture.find({ instructor: req.user.id })
      .select('date course batch').populate('course', 'name').sort({ date: 1 })
    res.json(lectures)
  })

  app.use((req, res) => res.status(404).json({ message: 'Route not found.' }))
  app.use((error, req, res, next) => {
    if (error.status === 413) return res.status(413).json({ message: 'Upload too large.' })
    if (error.status === 400) return res.status(400).json({ message: 'Invalid JSON request.' })
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Use up to 120 characters for name, 50 for level and 3000 for description.' })
    }
    console.error(error.name, error.code)
    res.status(500).json({ message: 'Unable to complete the request. Try again.' })
  })
  return app
}
