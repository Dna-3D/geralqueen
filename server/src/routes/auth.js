import { Router } from 'express'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { z } from 'zod'
import { sql } from '../config/db.js'
import { env } from '../config/env.js'

const router = Router()
const credentials = z.object({
  email: z.string().email().max(254).transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
})

function issueToken(user) {
  const token = jwt.sign(
    { sub: String(user.id), email: user.email, role: user.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN },
  )
  return { token, user: { id: String(user.id), email: user.email, role: user.role } }
}

router.post('/register', async (req, res, next) => {
  try {
    const body = credentials.extend({
      role: z.enum(['student', 'staff']),
      admission_no: z.string().trim().min(2).max(40).optional(),
      invite_code: z.string().optional(),
    }).parse(req.body)
    if (body.role === 'staff' && body.invite_code !== env.STAFF_INVITE_CODE) {
      return res.status(403).json({ error: 'A valid staff invitation code is required.' })
    }
    if (body.role === 'student' && !body.admission_no) {
      return res.status(400).json({ error: 'Admission number is required for student registration.' })
    }
    const existing = body.role === 'student'
      ? await sql.query('SELECT admission_no, user_id FROM students WHERE admission_no = $1', [body.admission_no])
      : []
    if (body.role === 'student' && (!existing.length || existing[0].user_id)) {
      return res.status(400).json({ error: 'Admission number was not found or is already linked to an account.' })
    }
    const passwordHash = await bcrypt.hash(body.password, 12)
    const created = await sql.query(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, email, role',
      [body.email, passwordHash, body.role],
    )
    const user = created[0]
    if (body.role === 'student') {
      await sql.query('UPDATE students SET user_id = $1 WHERE admission_no = $2 AND user_id IS NULL', [user.id, body.admission_no])
    }
    return res.status(201).json(issueToken(user))
  } catch (error) {
    if (error?.code === '23505') return res.status(409).json({ error: 'An account with this email already exists.' })
    return next(error)
  }
})

router.post('/login', async (req, res, next) => {
  try {
    const body = credentials.extend({ role: z.enum(['student', 'staff', 'admin']) }).parse(req.body)
    const rows = await sql.query('SELECT id, email, password_hash, role FROM users WHERE email = $1', [body.email])
    const user = rows[0]
    const roleMatches = user && (body.role === 'staff'
      ? user.role === 'staff' || user.role === 'admin'
      : user.role === body.role)
    if (!user || !roleMatches || !(await bcrypt.compare(body.password, user.password_hash))) {
      return res.status(401).json({ error: 'Email, password, or account type is incorrect.' })
    }
    return res.json(issueToken(user))
  } catch (error) {
    return next(error)
  }
})

router.get('/me', async (req, res, next) => {
  try {
    const rows = await sql.query('SELECT id, email, role FROM users WHERE id = $1', [req.user.sub])
    if (!rows[0]) return res.status(401).json({ error: 'Account no longer exists.' })
    return res.json({ user: rows[0] })
  } catch (error) {
    return next(error)
  }
})

export default router
