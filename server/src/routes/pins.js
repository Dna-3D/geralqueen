import { Router } from 'express'
import { randomInt, randomUUID, timingSafeEqual } from 'node:crypto'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import { sql } from '../config/db.js'
import { env } from '../config/env.js'
import { authenticate } from '../middleware/auth.js'

const router = Router()
const resultCheckLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
})
const paymentSchema = z.object({
  term: z.string().trim().min(2).max(40),
  session: z.string().trim().min(4).max(20),
})

router.post('/initialize', authenticate, async (req, res, next) => {
  try {
    if (!env.FLW_ENABLED) {
      return res.status(503).json({ error: 'Flutterwave PIN purchases are temporarily disabled.' })
    }
    if (!['student', 'staff', 'admin'].includes(req.user.role)) {
      return res.status(403).json({ error: 'Your account cannot purchase a PIN.' })
    }
    const body = paymentSchema.parse(req.body)
    const accounts = await sql.query('SELECT id, email FROM users WHERE id = $1', [req.user.sub])
    if (!accounts[0]) return res.status(401).json({ error: 'Account no longer exists.' })
    const txRef = `gq-${req.user.sub}-${randomUUID()}`
    await sql.query(
      'INSERT INTO payment_intents (tx_ref, user_id, term, session, amount) VALUES ($1, $2, $3, $4, $5)',
      [txRef, req.user.sub, body.term, body.session, env.PIN_PRICE],
    )
    return res.status(201).json({
      tx_ref: txRef,
      amount: env.PIN_PRICE,
      currency: 'NGN',
      customer: { email: accounts[0].email },
      meta: { user_id: String(req.user.sub), term: body.term, session: body.session },
      redirect_url: env.FLW_REDIRECT_URL,
      customizations: {
        title: 'Geralqueen International School',
        description: `Result PIN — ${body.term}, ${body.session}`,
      },
    })
  } catch (error) {
    return next(error)
  }
})

router.post('/webhook', async (req, res, next) => {
  try {
    if (!env.FLW_ENABLED) {
      return res.status(503).json({ error: 'Flutterwave payments are temporarily disabled.' })
    }
    const received = req.get('verif-hash') || ''
    const expectedBuffer = Buffer.from(env.FLW_SECRET_HASH)
    const receivedBuffer = Buffer.from(received)
    if (expectedBuffer.length !== receivedBuffer.length || !timingSafeEqual(expectedBuffer, receivedBuffer)) {
      return res.status(401).json({ error: 'Webhook signature is invalid.' })
    }
    const transactionId = req.body?.data?.id
    const txRef = req.body?.data?.tx_ref
    if (!transactionId || !txRef) return res.status(400).json({ error: 'Webhook transaction details are missing.' })

    const verifiedResponse = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`, {
      headers: { Authorization: `Bearer ${env.FLW_SECRET_KEY}` },
    })
    const verified = await verifiedResponse.json()
    if (!verifiedResponse.ok || verified.status !== 'success' || verified.data?.status !== 'successful') {
      return res.status(400).json({ error: 'Flutterwave transaction could not be verified as successful.' })
    }
    const payment = verified.data
    const intents = await sql.query(
      'SELECT tx_ref, user_id, term, session, amount, status FROM payment_intents WHERE tx_ref = $1',
      [txRef],
    )
    const intent = intents[0]
    if (!intent || payment.tx_ref !== intent.tx_ref || Number(payment.amount) !== Number(intent.amount) ||
      payment.currency !== 'NGN' || String(payment.meta?.user_id) !== String(intent.user_id)) {
      return res.status(400).json({ error: 'Verified payment does not match an authorized PIN purchase.' })
    }
    if (intent.status === 'failed') return res.status(409).json({ error: 'Payment intent has been closed.' })

    const existing = await sql.query('SELECT id FROM pins WHERE tx_ref = $1', [txRef])
    if (!existing[0]) {
      const pinCode = String(randomInt(0, 1_000_000_000_000)).padStart(12, '0')
      const serialNo = `GQ-${Date.now().toString(36).toUpperCase()}-${randomInt(100000, 999999)}`
      await sql.query(
        `INSERT INTO pins (pin_code, serial_no, term, session, purchased_by, tx_ref)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (tx_ref) DO NOTHING`,
        [pinCode, serialNo, intent.term, intent.session, intent.user_id, txRef],
      )
    }
    await sql.query('UPDATE payment_intents SET status = $1 WHERE tx_ref = $2', ['paid', txRef])
    return res.status(200).json({ received: true })
  } catch (error) {
    return next(error)
  }
})

router.get('/mine', authenticate, async (req, res, next) => {
  try {
    const pins = await sql.query(
      `SELECT serial_no, pin_code, term, session, max_uses, uses_count, bound_admission_no, tx_ref, created_at
       FROM pins WHERE purchased_by = $1 ORDER BY created_at DESC`,
      [req.user.sub],
    )
    return res.json({ pins })
  } catch (error) {
    return next(error)
  }
})

router.post('/check-result', resultCheckLimiter, async (req, res, next) => {
  try {
    const body = z.object({
      admission_no: z.string().trim().min(2).max(40),
      session: z.string().trim().min(4).max(20),
      term: z.string().trim().min(2).max(40),
      pin_code: z.string().regex(/^\d{12}$/),
    }).parse(req.body)
    const rows = await sql.query(
      `WITH eligible AS (
         SELECT p.id, r.id AS result_id
         FROM pins p
         JOIN students s ON s.admission_no = $2
         JOIN results r ON r.admission_no = s.admission_no
           AND r.session = $3 AND r.term = $4 AND r.is_published = true
         WHERE p.pin_code = $1 AND p.session = $3 AND p.term = $4
           AND p.uses_count < p.max_uses
           AND (p.bound_admission_no IS NULL OR p.bound_admission_no = $2)
         FOR UPDATE OF p
       ), used AS (
         UPDATE pins p
         SET bound_admission_no = COALESCE(p.bound_admission_no, $2), uses_count = p.uses_count + 1
         FROM eligible e WHERE p.id = e.id
         RETURNING p.id
       )
       SELECT s.admission_no, s.full_name, s.class_name, s.section, s.age, s.passport_url,
         r.term, r.session, r.subjects, r.ratings, r.attendance, r.class_position,
         r.overall_average, r.teacher_remark, r.head_remark, r.promotion_status, r.next_term_begins
       FROM used u JOIN eligible e ON true
       JOIN results r ON r.id = e.result_id JOIN students s USING (admission_no)`,
      [body.pin_code, body.admission_no, body.session, body.term],
    )
    if (!rows[0]) return res.status(404).json({ error: 'No published result matches these details, or the PIN is expired, exhausted, or bound to another student.' })
    return res.json({ result: rows[0] })
  } catch (error) {
    return next(error)
  }
})

export default router
