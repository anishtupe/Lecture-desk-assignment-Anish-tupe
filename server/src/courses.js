import { Router } from 'express'
import { isObjectIdOrHexString as validId } from 'mongoose'
import { Course, Lecture, User, validDate, withCounts } from './models.js'

export const courses = Router()

function readImage(value) {
  if (typeof value !== 'string') return
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value)
  if (!match) return
  const [, type, encoded] = match
  const image = Buffer.from(encoded, 'base64')
  if (image.length > 2 * 1024 * 1024 || image.length < 24) return
  const signatures = {
    png: image.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    jpeg: image.subarray(0, 3).toString('hex') === 'ffd8ff',
    webp: image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP'
  }
  if (signatures[type]) return { image, imageType: 'image/' + type }
}

courses.get('/', async (req, res) => {
  res.json(await withCounts(Course.find(), 'course'))
})

courses.post('/', async (req, res) => {
  const { name, level, description, image } = req.body ?? {}
  if (![name, level, description].every(field => typeof field === 'string' && field.trim())) {
    return res.status(400).json({ message: 'Name, level and description are required.' })
  }
  const upload = readImage(image)
  if (!upload) {
    return res.status(400).json({ message: 'Choose a PNG, JPEG or WebP image up to 2 MB.' })
  }
  const course = await Course.create({ name, level, description, ...upload })
  res.status(201).json({ _id: course.id, name: course.name, level: course.level, description: course.description })
})

courses.param('id', async (req, res, next, id) => {
  if (!validId(id)) return res.status(400).json({ message: 'Invalid course ID.' })
  const query = Course.findById(id)
  if (/\/image\/?$/i.test(req.path)) query.select('+image +imageType')
  req.course = await query
  if (!req.course) return res.status(404).json({ message: 'Course not found.' })
  next()
})

courses.get('/:id/image', (req, res) => {
  res.set('X-Content-Type-Options', 'nosniff').type(req.course.imageType).send(req.course.image)
})

courses.get('/:id', async (req, res) => {
  const lectures = await Lecture.find({ course: req.course.id })
    .populate('instructor', 'name').sort({ date: 1 })
  res.json({ ...req.course.toObject(), lectures })
})

courses.post('/:id/lectures', async (req, res) => {
  const { date, instructor, batch } = req.body ?? {}
  if (batch !== undefined && (typeof batch !== 'string' || !batch.trim() || batch.length > 100)) {
    return res.status(400).json({ message: 'Enter a batch name of 1 to 100 characters.' })
  }
  if (!validDate(date)) {
    return res.status(400).json({ message: 'Enter a real date in YYYY-MM-DD format.' })
  }
  const teacher = validId(instructor) && await User.findOne({ _id: instructor, role: 'instructor' })
  if (!teacher) return res.status(400).json({ message: 'Select a valid instructor.' })

  try {
    const lecture = await Lecture.create({ course: req.course.id, instructor, date, batch })
    res.status(201).json(lecture)
  } catch (error) {
    if (error.code !== 11000) throw error
    res.status(409).json({ message: teacher.name + ' already has a lecture on ' + date + '.' })
  }
})
