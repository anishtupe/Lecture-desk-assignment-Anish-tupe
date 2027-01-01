import mongoose from 'mongoose'
import { connect } from './models.js'
import { seedAccounts } from './accounts.js'

const password = process.env.DEMO_PASSWORD
if (!password || password.length < 10 || Buffer.byteLength(password) > 72) {
  throw new Error('Set DEMO_PASSWORD to at least 10 characters and at most 72 bytes.')
}
try {
  await connect(process.env.MONGODB_URI)
  await seedAccounts(password)
  console.log('Demo accounts ready. Existing passwords were preserved.')
} finally {
  await mongoose.disconnect()
}
