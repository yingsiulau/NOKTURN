import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

// Render sets RENDER_EXTERNAL_URL; the admin is served from that same address
const adminUrl = process.env.RENDER_EXTERNAL_URL

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    // Drop idle connections, so a serverless database such as Neon can sleep
    databaseDriverOptions: { pool: { min: 0, max: 8, idleTimeoutMillis: 30000 } },
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: (process.env.ADMIN_CORS ?? adminUrl)!,
      authCors: (process.env.AUTH_CORS ?? adminUrl)!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    }
  }
})
