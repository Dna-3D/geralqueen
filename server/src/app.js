import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { rateLimit } from 'express-rate-limit'
import { env } from './config/env.js'
import { authenticate } from './middleware/auth.js'
import authRoutes from './routes/auth.js'
import studentRoutes from './routes/students.js'
import resultRoutes from './routes/results.js'
import pinRoutes from './routes/pins.js'

const app = express()
app.disable('x-powered-by')
app.use(helmet())

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
].filter(Boolean).map((host) => `https://${host}`)
const allowedOrigins = new Set([env.CLIENT_ORIGIN, ...vercelOrigins])

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true)
    if (
      process.env.NODE_ENV !== 'production' &&
      /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    ) return callback(null, true)
    return callback(null, false)
  },
  credentials: false,
}))
app.use(express.json({ limit: '3mb' }))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }), (req, res, next) => {
  if (req.path === '/me') return authenticate(req, res, next)
  return next()
}, authRoutes)
app.use('/api/pins', pinRoutes)
app.use('/api/students', studentRoutes)
app.use('/api/results', resultRoutes)
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

app.use((error, _req, res, _next) => {
  if (error?.name === 'ZodError') {
    return res.status(400).json({ error: error.issues?.[0]?.message || 'Request data is invalid.' })
  }
  if (error?.statusCode === 400 || error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: error.message || 'Request data is invalid.' })
  }
  if (error?.status === 413 || error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request is too large.' })
  }
  if (error?.name === 'MulterError') {
    return res.status(400).json({
      error: error.code === 'LIMIT_FILE_SIZE'
        ? 'Passport image must be 4 MB or smaller.'
        : 'Passport upload is invalid.',
    })
  }
  console.error(error)
  return res.status(500).json({ error: 'An unexpected server error occurred.' })
})

if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(env.PORT, () => {
    console.log(`Geralqueen API listening on http://localhost:${env.PORT}`)
  })
}

export default app
