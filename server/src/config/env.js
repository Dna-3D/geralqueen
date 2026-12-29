import 'dotenv/config'
import { z } from 'zod'

const optionalSecret = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.string().min(1).optional(),
)
const optionalWebhookHash = z.preprocess(
  (value) => value === '' ? undefined : value,
  z.string().min(24).optional(),
)

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default('12h'),
  STAFF_INVITE_CODE: z.string().min(12),
  FLW_ENABLED: z.enum(['true', 'false']).default('false'),
  FLW_SECRET_KEY: optionalSecret,
  FLW_SECRET_HASH: optionalWebhookHash,
  FLW_WEBHOOK_HASH: optionalWebhookHash,
  FLW_REDIRECT_URL: z.string().url().optional(),
  PIN_PRICE: z.coerce.number().positive().default(1000),
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
}).superRefine((value, context) => {
  if (value.FLW_ENABLED !== 'true') return
  if (!value.FLW_SECRET_KEY) {
    context.addIssue({
      code: 'custom',
      path: ['FLW_SECRET_KEY'],
      message: 'Set FLW_SECRET_KEY when FLW_ENABLED=true.',
    })
  }
  if (!(value.FLW_SECRET_HASH || value.FLW_WEBHOOK_HASH)) {
    context.addIssue({
      code: 'custom',
      path: ['FLW_SECRET_HASH'],
      message: 'Set FLW_SECRET_HASH (or FLW_WEBHOOK_HASH) when FLW_ENABLED=true.',
    })
  }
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
  FLW_ENABLED: parsed.data.FLW_ENABLED === 'true',
  FLW_SECRET_HASH: webhookHash,
  FLW_WEBHOOK_HASH: webhookHash,
  FLW_REDIRECT_URL: parsed.data.FLW_REDIRECT_URL || redirectFallback,
}
