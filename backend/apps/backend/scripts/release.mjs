// Runs during the build on Render: builds Medusa, migrates and seeds the
// database, and creates the admin login if there is none yet.
import { spawnSync } from "node:child_process"
import path from "node:path"
import { fileURLToPath } from "node:url"
import pg from "pg"

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env

if (!DATABASE_URL) {
  console.error("DATABASE_URL is missing. Add the Neon connection string.")
  process.exit(1)
}

const medusa = (...args) => {
  const { status } = spawnSync("npx", ["medusa", ...args], {
    cwd: app,
    stdio: "inherit",
  })
  if (status !== 0) {
    console.error(`medusa ${args[0]} failed`)
    process.exit(1)
  }
}

medusa("build")
medusa("db:migrate")

const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(DATABASE_URL)
const client = new pg.Client({ connectionString: DATABASE_URL, ssl: !isLocal })
await client.connect()
const { rowCount } = await client.query('SELECT 1 FROM "user" LIMIT 1')
await client.end()
if (!rowCount) {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
    console.error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of 12+ characters.")
    process.exit(1)
  }
  medusa("user", "-e", ADMIN_EMAIL, "-p", ADMIN_PASSWORD)
}

medusa("exec", "./src/scripts/write-storefront-config.ts")
