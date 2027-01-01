import { before, beforeEach, after, test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import mongoose from 'mongoose'
import { MongoMemoryServer } from 'mongodb-memory-server-core'
import { createApp } from '../src/app.js'
import { seedAccounts } from '../src/accounts.js'
import { connect, Lecture, User } from '../src/models.js'

const password = randomBytes(16).toString('hex')
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
const course = { name: 'Data Structures', description: 'Trees and graphs', level: 'Advanced', image }
let db, server, base, admin, asha, rahul, first, second

async function request(path, token, data) {
  const response = await fetch(base + path, {
    method: data ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (token ?? '') },
    body: JSON.stringify(data)
  })
  return { status: response.status, body: await response.json() }
}

async function login(name) {
  const result = await request('/auth/login', null, { email: name + '@lecturedesk.test', password })
  assert.equal(result.status, 200)
  return result.body
}

function book(id, instructor, date) {
  return request('/courses/' + id + '/lectures', admin.token, { instructor, date })
}

before(async () => {
  db = await MongoMemoryServer.create()
  await connect(db.getUri())
  await seedAccounts(password)
  const app = createApp({ secret: randomBytes(32).toString('hex'), origin: 'http://localhost:5173' })
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  base = 'http://127.0.0.1:' + server.address().port + '/api'
  admin = await login('admin')
  asha = await login('asha')
  rahul = await login('rahul')
  for (const name of [course.name, 'Algorithms']) {
    const result = await request('/courses', admin.token, { ...course, name })
    assert.equal(result.status, 201)
    if (name === course.name) first = result.body._id
    else second = result.body._id
  }
})

beforeEach(async () => {
  await Lecture.deleteMany({})
})

after(async () => {
  server?.close()
  await mongoose.disconnect()
  await db?.stop()
})

test('seed is repeatable and instructors exclude passwords and admins', async () => {
  await seedAccounts(password)
  assert.equal(await User.countDocuments(), 5)
  const { body } = await request('/instructors', admin.token)
  assert.equal(body.length, 4)
  assert.ok(body.every(user => !user.passwordHash && user._id !== admin.user.id))
})

test('rejects invalid credentials and missing or forged tokens', async () => {
  const bad = await request('/auth/login', null, { email: 'admin@lecturedesk.test', password: 'wrong' })
  assert.equal(bad.status, 401)
  assert.equal((await request('/courses')).status, 401)
  assert.equal((await request('/instructors', 'invalid')).status, 401)
})

test('enforces role boundaries on every protected route', async () => {
  for (const path of ['/instructors', '/courses', '/courses/' + first, '/courses/' + first + '/image']) {
    assert.equal((await request(path, asha.token)).status, 403)
  }
  assert.equal((await request('/courses', asha.token, course)).status, 403)
  assert.equal((await request('/courses/' + first + '/lectures', asha.token, {})).status, 403)
  assert.equal((await request('/lectures/me', admin.token)).status, 403)
})

test('keeps the image out of lists and returns the original bytes separately', async () => {
  const { body } = await request('/courses', admin.token)
  assert.equal(body.length, 2)
  assert.ok(body.every(item => !item.image))
  const result = await fetch(base + '/courses/' + first + '/image', {
    headers: { Authorization: 'Bearer ' + admin.token }
  })
  assert.equal(result.headers.get('content-type'), 'image/png')
  assert.equal(Buffer.from(await result.arrayBuffer()).toString('base64'), image.split(',')[1])
})

test('validates course fields, dates and instructor roles', async () => {
  for (const fields of [{ name: ' ' }, { level: 1 }, { image: 'invalid' }, { description: 'x'.repeat(3001) }]) {
    assert.equal((await request('/courses', admin.token, { ...course, ...fields })).status, 400)
  }
  for (const date of ['2027-02-29', '2027-2-01', '2027-02-01T00:00:00Z', null]) {
    assert.equal((await book(first, asha.user.id, date)).status, 400)
  }
  assert.equal((await book(first, admin.user.id, '2027-03-01')).status, 400)
  assert.equal((await book(new mongoose.Types.ObjectId(), asha.user.id, '2027-03-01')).status, 404)
})

test('one instructor cannot teach twice on the same day, even across courses', async () => {
  const date = '2027-03-10'
  assert.equal((await book(first, asha.user.id, date)).status, 201)
  for (const id of [first, second]) {
    const conflict = await book(id, asha.user.id, date)
    assert.equal(conflict.status, 409)
    assert.match(conflict.body.message, /Asha Rao already has a lecture on 2027-03-10/)
  }
  assert.equal((await book(first, rahul.user.id, date)).status, 201)
  assert.equal((await book(first, asha.user.id, '2027-03-09')).status, 201)
  const detail = await request('/courses/' + first, admin.token)
  assert.equal(detail.body.lectures.length, 3)
})

test('schedule ignores requested instructor IDs and returns only the signed-in user’s lectures', async () => {
  const neha = await login('neha')
  await book(first, asha.user.id, '2028-02-27')
  const path = '/lectures/me?instructor=' + asha.user.id
  assert.deepEqual((await request(path, neha.token)).body, [])
  await book(second, neha.user.id, '2028-02-29')
  await book(first, neha.user.id, '2028-02-28')
  const { body } = await request(path, neha.token)
  assert.deepEqual(body.map(item => [item.date, item.course.name]), [
    ['2028-02-28', course.name], ['2028-02-29', 'Algorithms']
  ])
})

test('named batches appear on the schedule and update both admin counts', async () => {
  const path = '/courses/' + first + '/lectures'
  const booking = { date: '2027-01-18', instructor: asha.user.id, batch: 'Morning A' }
  assert.equal((await request(path, admin.token, { ...booking, batch: ' ' })).status, 400)
  assert.equal((await request(path, admin.token, booking)).status, 201)
  assert.equal((await request('/lectures/me', asha.token)).body[0].batch, booking.batch)
  for (const [route, id] of [['/courses', first], ['/instructors', asha.user.id]]) {
    const { body } = await request(route, admin.token)
    assert.equal(body.find(item => item._id === id).lectureCount, 1)
  }
})

test('two simultaneous bookings persist exactly one lecture', async () => {
  const date = '2027-03-20'
  const instructor = rahul.user.id
  const results = await Promise.all([book(first, instructor, date), book(second, instructor, date)])
  assert.deepEqual(results.map(result => result.status).sort(), [201, 409])
  assert.equal(await Lecture.countDocuments({ instructor, date }), 1)
})
