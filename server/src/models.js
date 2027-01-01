import mongoose from 'mongoose'

const { Schema, model } = mongoose
const requiredText = { type: String, required: true, trim: true }

export const User = model('User', new Schema({
  name: requiredText,
  email: { ...requiredText, lowercase: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: ['admin', 'instructor'] }
}))

export const Course = model('Course', new Schema({
  name: { ...requiredText, maxlength: 120 },
  level: { ...requiredText, maxlength: 50 },
  description: { ...requiredText, maxlength: 3000 },
  image: { type: Buffer, required: true, select: false },
  imageType: { ...requiredText, select: false }
}))

function reference(ref) {
  return { type: Schema.Types.ObjectId, ref, required: true }
}

export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

const lectureSchema = new Schema({
  batch: { type: String, trim: true, maxlength: 100 },
  course: reference('Course'),
  instructor: reference('User'),
  date: { type: String, required: true, validate: validDate }
})
lectureSchema.index({ instructor: 1, date: 1 }, { unique: true })
export const Lecture = model('Lecture', lectureSchema)

export async function withCounts(query, field) {
  const [items, totals] = await Promise.all([
    query.sort({ name: 1 }).lean(),
    Lecture.aggregate([{ $group: { _id: '$' + field, count: { $sum: 1 } } }])
  ])
  const counts = new Map(totals.map(row => [String(row._id), row.count]))
  return items.map(item => ({ ...item, lectureCount: counts.get(String(item._id)) ?? 0 }))
}

export async function connect(uri) {
  await mongoose.connect(uri)
  await Promise.all([User.createIndexes(), Lecture.createIndexes()])
}
