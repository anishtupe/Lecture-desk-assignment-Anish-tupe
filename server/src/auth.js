import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { User } from './models.js'

export async function login(req, res) {
  const { email, password } = req.body ?? {}
  if (typeof email !== 'string' || !email.trim() || email.length > 254 ||
      typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ message: 'Enter a valid email and password.' })
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash')
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Incorrect email or password.' })
  }

  const token = jwt.sign({ sub: user.id }, req.app.locals.secret, { expiresIn: '2h' })
  res.json({ token, user: { id: user.id, name: user.name, role: user.role } })
}

export function requireRole(role) {
  return async (req, res, next) => {
    const token = req.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1]
    let claims
    try {
      claims = jwt.verify(token, req.app.locals.secret, { algorithms: ['HS256'] })
    } catch {
      return res.status(401).json({ message: 'Sign in to continue.' })
    }
    const user = await User.findById(claims.sub)
    if (!user) return res.status(401).json({ message: 'Account unavailable.' })
    if (user.role !== role) return res.status(403).json({ message: 'Access denied.' })
    req.user = user
    next()
  }
}
