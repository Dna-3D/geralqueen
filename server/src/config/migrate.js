import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { sql } from './db.js'

const path = fileURLToPath(new URL('../../migrations/001_initial.sql', import.meta.url))
const migration = await readFile(path, 'utf8')
for (const statement of migration.split(';').map((item) => item.trim()).filter(Boolean)) {
  await sql.query(statement)
}
console.log('Database migration applied.')
