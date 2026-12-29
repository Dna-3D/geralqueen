import { Router } from 'express'
import { z } from 'zod'
import { sql } from '../config/db.js'
import { authenticate, allowRoles } from '../middleware/auth.js'
import { normalizeSubjects } from '../lib/results.js'
import { parse } from 'csv-parse/sync'

const router = Router()
const resultSchema = z.object({
  admission_no: z.string().trim().min(2).max(40),
  term: z.string().trim().min(2).max(40),
  session: z.string().trim().min(4).max(20),
  section: z.enum(['Nursery', 'Primary', 'JSS', 'SSS']),
  subjects: z.array(z.object({
    subject: z.string(), ca1: z.number(), ca2: z.number(), exam: z.number(),
    position: z.number().optional(), remark: z.string().optional(),
  })).min(1).max(30),
  ratings: z.object({
    cognitive: z.record(z.string(), z.coerce.number().int().min(1).max(5)).default({}),
    affective: z.record(z.string(), z.coerce.number().int().min(1).max(5)).default({}),
    psychomotor: z.record(z.string(), z.coerce.number().int().min(1).max(5)).default({}),
  }).default({ cognitive: {}, affective: {}, psychomotor: {} }),
  attendance: z.object({
    days_opened: z.coerce.number().int().min(0),
    present: z.coerce.number().int().min(0),
    absent: z.coerce.number().int().min(0),
  }).default({ days_opened: 0, present: 0, absent: 0 }),
  class_position: z.coerce.number().int().positive().nullable().optional(),
  teacher_remark: z.string().max(1000).default(''),
  head_remark: z.string().max(1000).default(''),
  promotion_status: z.string().max(100).default(''),
  next_term_begins: z.union([z.iso.date(), z.literal('')]).nullable().optional().transform((value) => value || null),
  is_published: z.boolean().default(false),
})

router.use(authenticate)

router.get('/', allowRoles('staff', 'admin'), async (req, res, next) => {
  try {
    const rows = await sql.query(
      `SELECT r.*, s.full_name, s.class_name, s.age, s.passport_url
       FROM results r JOIN students s USING (admission_no)
       ORDER BY r.session DESC, r.term, s.class_name, s.full_name`,
    )
    return res.json({ results: rows })
  } catch (error) {
    return next(error)
  }
})

router.post('/', allowRoles('staff', 'admin'), async (req, res, next) => {
  try {
    const input = resultSchema.parse(req.body)
    const subjects = normalizeSubjects(input.subjects)
    const total = subjects.reduce((sum, item) => sum + item.total, 0)
    const overallAverage = Math.round((total / subjects.length) * 100) / 100
    const attendance = {
      ...input.attendance,
      percent: input.attendance.days_opened
        ? Math.round((input.attendance.present / input.attendance.days_opened) * 10000) / 100
        : 0,
    }
    if (attendance.present + attendance.absent > attendance.days_opened) {
      return res.status(400).json({ error: 'Present and absent days cannot exceed days opened.' })
    }
    const rows = await sql.query(
      `INSERT INTO results
         (admission_no, term, session, section, subjects, ratings, attendance, class_position,
          overall_average, teacher_remark, head_remark, promotion_status, next_term_begins, is_published)
       VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7::jsonb, $8, $9, $10, $11, $12, $13, $14)
       ON CONFLICT (admission_no, term, session) DO UPDATE SET
         section = EXCLUDED.section, subjects = EXCLUDED.subjects, ratings = EXCLUDED.ratings,
         attendance = EXCLUDED.attendance, class_position = EXCLUDED.class_position,
         overall_average = EXCLUDED.overall_average, teacher_remark = EXCLUDED.teacher_remark,
         head_remark = EXCLUDED.head_remark, promotion_status = EXCLUDED.promotion_status,
         next_term_begins = EXCLUDED.next_term_begins, is_published = EXCLUDED.is_published,
         updated_at = now()
       RETURNING *`,
      [input.admission_no, input.term, input.session, input.section, JSON.stringify(subjects),
        JSON.stringify(input.ratings), JSON.stringify(attendance), input.class_position ?? null,
        overallAverage, input.teacher_remark, input.head_remark, input.promotion_status,
        input.next_term_begins || null, input.is_published],
    )
    await sql.query(
      `WITH ranked AS (
         SELECT r.id, rank() OVER (ORDER BY r.overall_average DESC) AS position
         FROM results r JOIN students s USING (admission_no)
         WHERE r.term = $1 AND r.session = $2 AND s.class_name = (
           SELECT class_name FROM students WHERE admission_no = $3
         )
       )
       UPDATE results r SET class_position = ranked.position
       FROM ranked WHERE r.id = ranked.id`,
      [input.term, input.session, input.admission_no],
    )
    const finalRows = await sql.query(
      `SELECT r.*, s.full_name, s.class_name, s.age, s.passport_url
       FROM results r JOIN students s USING (admission_no)
       WHERE r.admission_no = $1 AND r.term = $2 AND r.session = $3`,
      [input.admission_no, input.term, input.session],
    )
    return res.status(200).json({ result: finalRows[0] })
  } catch (error) {
    if (error.message?.startsWith('Provide between') || error.message?.startsWith('Invalid subject')) {
      return res.status(400).json({ error: error.message })
    }
    if (error?.code === '23503') return res.status(404).json({ error: 'Student not found.' })
    return next(error)
  }
})

router.post('/import', allowRoles('staff', 'admin'), async (req, res, next) => {
  try {
    const content = String(req.body?.csv || '')
    if (!content || content.length > 2_000_000) {
      return res.status(400).json({ error: 'Upload a CSV file smaller than 2 MB.' })
    }
    const rows = parse(content, { columns: true, skip_empty_lines: true, trim: true, bom: true })
    const grouped = new Map()
    for (const row of rows) {
      const key = `${row.admission_no}|${row.term}|${row.session}|${row.section}`
      if (!grouped.has(key)) grouped.set(key, { ...row, subjects: [] })
      grouped.get(key).subjects.push({
        subject: row.subject,
        ca1: Number(row.ca1),
        ca2: Number(row.ca2),
        exam: Number(row.exam),
      })
    }
    const prepared = [...grouped.values()].map((record) => {
      const body = resultSchema.parse({
        ...record, attendance: {
          days_opened: Number(record.days_opened || 0),
          present: Number(record.present || 0),
          absent: Number(record.absent || 0),
        },
        ratings: {}, is_published: false,
      })
      const subjects = normalizeSubjects(body.subjects)
      if (body.attendance.present + body.attendance.absent > body.attendance.days_opened) {
        throw new Error('CSV attendance exceeds days opened.')
      }
      const attendance = {
        ...body.attendance,
        percent: body.attendance.days_opened
          ? Math.round((body.attendance.present / body.attendance.days_opened) * 10000) / 100
          : 0,
      }
      const overallAverage = Math.round(subjects.reduce((sum, item) => sum + item.total, 0) / subjects.length * 100) / 100
      return { body, subjects, attendance, overallAverage }
    })
    const requestedAdmissions = [...new Set(prepared.map(({ body }) => body.admission_no))]
    const existingStudents = await sql.query(
      'SELECT admission_no FROM students WHERE admission_no = ANY($1::text[])',
      [requestedAdmissions],
    )
    if (existingStudents.length !== requestedAdmissions.length) {
      const existing = new Set(existingStudents.map((student) => student.admission_no))
      const missing = requestedAdmissions.find((admissionNo) => !existing.has(admissionNo))
      return res.status(404).json({ error: `Unknown admission number in CSV: ${missing}.` })
    }
    for (const { body, subjects, attendance, overallAverage } of prepared) {
      await sql.query(
        `INSERT INTO results (admission_no, term, session, section, subjects, ratings, attendance, overall_average)
         VALUES ($1, $2, $3, $4, $5::jsonb, '{}'::jsonb, $6::jsonb, $7)
         ON CONFLICT (admission_no, term, session) DO UPDATE SET
           section = EXCLUDED.section, subjects = EXCLUDED.subjects, attendance = EXCLUDED.attendance,
           overall_average = EXCLUDED.overall_average, updated_at = now()`,
        [body.admission_no, body.term, body.session, body.section, JSON.stringify(subjects),
          JSON.stringify(attendance), overallAverage],
      )
    }
    const termSessions = [...new Map(prepared.map(({ body }) => [`${body.term}|${body.session}`, body])).values()]
    for (const { term, session } of termSessions) {
      await sql.query(
        `WITH ranked AS (
           SELECT r.id, rank() OVER (PARTITION BY s.class_name ORDER BY r.overall_average DESC) AS position
           FROM results r JOIN students s USING (admission_no)
           WHERE r.term = $1 AND r.session = $2
         )
         UPDATE results r SET class_position = ranked.position
         FROM ranked WHERE r.id = ranked.id`,
        [term, session],
      )
    }
    return res.json({ imported: prepared.reduce((count, item) => count + item.subjects.length, 0), admissions: requestedAdmissions })
  } catch (error) {
    if (error.code === '23503') return res.status(404).json({ error: 'CSV contains an unknown admission number.' })
    if (error.code?.startsWith('CSV_') || error instanceof z.ZodError ||
      error.message?.startsWith('Provide between') || error.message?.startsWith('Invalid subject') ||
      error.message === 'CSV attendance exceeds days opened.') {
      return res.status(400).json({ error: 'CSV data is invalid. Check the required columns and score ranges.' })
    }
    return next(error)
  }
})

export default router
