import { mkdir, writeFile } from 'node:fs/promises'
import mongoose from 'mongoose'

const directory = 'exports/' + new Date().toISOString().replaceAll(':', '-')
try {
  await mongoose.connect(process.env.MONGODB_URI, { autoIndex: false, autoCreate: false })
  await mkdir(directory, { recursive: true })
  for (const name of ['users', 'courses', 'lectures']) {
    const projection = name === 'users' ? { passwordHash: 0 } : {}
    const cursor = mongoose.connection.collection(name).find({}, { projection })
    const file = directory + '/' + name + '.json'
    async function* records() {
      for await (const record of cursor) {
        yield mongoose.mongo.BSON.EJSON.stringify(record) + '\n'
      }
    }
    await writeFile(file, records(), { flag: 'wx', mode: 0o600 })
  }
  console.log('Exported to ' + directory)
} finally {
  await mongoose.disconnect()
}
