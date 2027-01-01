import bcrypt from 'bcrypt'
import { User } from './models.js'

const accounts = [
  ['Admin', 'admin'],
  ['Asha Rao', 'asha'],
  ['Rahul Shah', 'rahul'],
  ['Neha Singh', 'neha'],
  ['Arjun Patel', 'arjun']
]

export async function seedAccounts(password) {
  for (const [name, login] of accounts) {
    const email = login + '@lecturedesk.test'
    if (await User.exists({ email })) continue
    const role = login === 'admin' ? 'admin' : 'instructor'
    const passwordHash = await bcrypt.hash(password, 12)
    await User.updateOne({ email }, {
      $setOnInsert: { name, email, role, passwordHash }
    }, { upsert: true })
  }
}
