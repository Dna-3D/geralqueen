import 'dotenv/config'
import { z } from 'zod'

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('12h'),
  STAFF_INVITE_CODE: z.string().min(12),
  FLW_SECRET_KEY: z.string().min(1),
  FLW_SECRET_HASH: z.string().min(24).optional(),
  FLW_WEBHOOK_HASH: z.string().min(24).optional(),
  FLW_REDIRECT_URL: z.string().url().optional(),
  PIN_PRICE: z.coerce.number().positive().default(1000),
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
}).refine((value) => value.FLW_SECRET_HASH || value.FLW_WEBHOOK_HASH, {
  path: ['FLW_SECRET_HASH'],
  message: 'Set FLW_SECRET_HASH (or the legacy FLW_WEBHOOK_HASH).',
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  console.error('Invalid server environment:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL
const redirectFallback = process.env.NODE_ENV === 'production' && vercelHost
  ? `https://${vercelHost}/student?payment=complete`
  : 'http://localhost:5173/student?payment=complete'
const webhookHash = parsed.data.FLW_SECRET_HASH || parsed.data.FLW_WEBHOOK_HASH

export const env = {
  ...parsed.data,
  FLW_SECRET_HASH: webhookHash,
  FLW_WEBHOOK_HASH: webhookHash,
  FLW_REDIRECT_URL: parsed.data.FLW_REDIRECT_URL || redirectFallback,
}
