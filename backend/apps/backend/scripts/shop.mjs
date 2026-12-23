// Starts everything the shop needs on this machine: Postgres, Medusa and the
// storefront. The first run also creates .env, the database and an admin login.
import { spawn, spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { createRequire } from "node:module"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import EmbeddedPostgres from "embedded-postgres"

const app = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const site = path.resolve(app, "../../..")
const envFile = path.join(app, ".env")
const dbDir = path.join(app, ".pgdata")
const setupOnly = process.argv.includes("--setup-only")
const secret = (bytes) => randomBytes(bytes).toString("hex")

if (!existsSync(envFile)) {
  const values = {
    JWT_SECRET: secret(32),
    COOKIE_SECRET: secret(32),
    AUTH_MFA_ENCRYPTION_KEY: secret(32),
    LOCAL_ADMIN_EMAIL: "admin@nokturn.test",
    LOCAL_ADMIN_PASSWORD: secret(9),
  }
  const env = readFileSync(`${envFile}.template`, "utf8").replace(
    /^(\w+)=$/gm,
    (line, key) => (values[key] ? `${key}=${values[key]}` : line)
  )
  writeFileSync(envFile, env, { mode: 0o600 })
}
process.loadEnvFile(envFile)

// npm may skip install scripts; this one recreates the library symlinks that
// npm packages cannot contain. Running it again changes nothing.
const require = createRequire(import.meta.url)
const platform = `@embedded-postgres/${process.platform === "win32" ? "windows" : process.platform}-${process.arch}`
const embedded = createRequire(require.resolve("embedded-postgres"))
let pgPackage = path.dirname(embedded.resolve(platform))
while (!existsSync(path.join(pgPackage, "package.json"))) {
  pgPackage = path.dirname(pgPackage)
}
spawnSync(process.execPath, ["scripts/hydrate-symlinks.js"], { cwd: pgPackage })

const pg = new EmbeddedPostgres({
  databaseDir: dbDir,
  user: "postgres",
  password: "postgres",
  port: 5433,
  persistent: true,
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-c", "listen_addresses=localhost"],
  onLog: () => {},
  onError: (message) => message && console.error(String(message)),
})

if (!existsSync(path.join(dbDir, "PG_VERSION"))) {
  await pg.initialise()
}
await pg.start()

const medusa = (...args) => {
  const { status } = spawnSync("npx", ["medusa", ...args], {
    cwd: app,
    stdio: "inherit",
  })
  if (status !== 0) {
    throw new Error(`medusa ${args[0]} failed`)
  }
}

const children = []
const stop = async (code = 0) => {
  children.forEach((child) => child.kill("SIGTERM"))
  await pg.stop()
  process.exit(code)
}

try {
  const client = pg.getPgClient()
  await client.connect()
  const { rowCount } = await client.query(
    "SELECT 1 FROM pg_database WHERE datname = 'nokturn'"
  )
  await client.end()
  if (!rowCount) {
    await pg.createDatabase("nokturn")
  }

  medusa("db:migrate")

  const shop = pg.getPgClient("nokturn")
  await shop.connect()
  const users = await shop.query('SELECT 1 FROM "user" LIMIT 1')
  await shop.end()
  if (!users.rowCount) {
    const { LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD } = process.env
    medusa("user", "-e", LOCAL_ADMIN_EMAIL, "-p", LOCAL_ADMIN_PASSWORD)
  }
  if (!existsSync(path.join(site, "shop-config.local.js"))) {
    medusa("exec", "./src/scripts/write-storefront-config.ts")
  }
} catch (error) {
  console.error(error)
  await stop(1)
}

if (setupOnly) {
  await stop()
}

process.on("SIGINT", () => stop())
process.on("SIGTERM", () => stop())
const { createShopServer } = await import(
  pathToFileURL(path.join(app, "scripts/static-server.mjs")).href
)
createShopServer(site).listen(8000, "localhost")
const server = spawn("npx", ["medusa", "develop"], { cwd: app, stdio: "inherit" })
children.push(server)
server.on("exit", (code) => stop(code ?? 0))
console.log("\nShop:  http://localhost:8000\nAdmin: http://localhost:9000/app")
console.log(`Login: ${path.relative(site, envFile)} (LOCAL_ADMIN_*)\n`)
