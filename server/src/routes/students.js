import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { sql } from '../config/db.js'
import { cloudinary } from '../config/cloudinary.js'
import { authenticate, allowRoles } from '../middleware/auth.js'

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      const error = new Error('Passport must be a JPEG, PNG, or WebP image.')
      error.statusCode = 400
      return done(error)
    }
    return done(null, true)
  },
})
const studentSchema = z.object({
  admission_no: z.string().trim().min(2).max(40),
  full_name: z.string().trim().min(2).max(160),
  class_name: z.string().trim().min(1).max(80),
  section: z.enum(['Nursery', 'Primary', 'JSS', 'SSS']),
  age: z.coerce.number().int().min(2).max(25).nullable().optional(),
})

router.use(authenticate, allowRoles('staff', 'admin'))

router.get('/', async (_req, res, next) => {
  try {
    const students = await sql.query(
      'SELECT admission_no, full_name, class_name, section, age, passport_url FROM students ORDER BY class_name, full_name',
    )
    return res.json({ students })
  } catch (error) {
    return next(error)
  }
})

router.post('/', async (req, res, next) => {
  try {
    const student = studentSchema.parse(req.body)
    const rows = await sql.query(
      'INSERT INTO students (admission_no, full_name, class_name, section, age) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [student.admission_no, student.full_name, student.class_name, student.section, student.age ?? null],
    )
    return res.status(201).json({ student: rows[0] })
  } catch (error) {
    if (error?.code === '23505') return res.status(409).json({ error: 'Admission number already exists.' })
    return next(error)
  }
})

router.patch('/:admissionNo', async (req, res, next) => {
  try {
    const changes = studentSchema.omit({ admission_no: true }).partial().parse(req.body)
    const keys = Object.keys(changes)
    if (!keys.length) return res.status(400).json({ error: 'Provide at least one field to update.' })
    const assignments = keys.map((key, index) => `${key} = $${index + 2}`).join(', ')
    const rows = await sql.query(
      `UPDATE students SET ${assignments} WHERE admission_no = $1 RETURNING *`,
      [req.params.admissionNo, ...keys.map((key) => changes[key])],
    )
    if (!rows[0]) return res.status(404).json({ error: 'Student not found.' })
    return res.json({ student: rows[0] })
  } catch (error) {
    return next(error)
  }
})

router.post('/:admissionNo/passport', upload.single('passport'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Choose a passport image to upload.' })
    const found = await sql.query('SELECT admission_no FROM students WHERE admission_no = $1', [req.params.admissionNo])
    if (!found[0]) return res.status(404).json({ error: 'Student not found.' })
    const uploaded = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'geralqueen/passports', public_id: req.params.admissionNo, overwrite: true, resource_type: 'image' },
        (error, result) => error ? reject(error) : resolve(result),
      )
      stream.end(req.file.buffer)
    })
    const rows = await sql.query(
      'UPDATE students SET passport_url = $1 WHERE admission_no = $2 RETURNING admission_no, passport_url',
      [uploaded.secure_url, req.params.admissionNo],
    )
    return res.json({ student: rows[0] })
  } catch (error) {
    return next(error)
  }
})

export default router
