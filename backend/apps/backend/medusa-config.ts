import { loadEnv, defineConfig } from '@medusajs/framework/utils'

loadEnv(process.env.NODE_ENV || 'development', process.cwd())

// Render sets RENDER_EXTERNAL_URL; the admin is served from that same address
const adminUrl = process.env.RENDER_EXTERNAL_URL

// Medusa's migrations ignore sslmode in the URL, so encryption is set here.
// The server certificate is verified.
const databaseUrl = process.env.DATABASE_URL ?? ""
const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(databaseUrl)
const ssl = !isLocal || /sslmode=(require|verify)/.test(databaseUrl)

// Without these two, orders still work but nobody gets a confirmation email
const { BREVO_API_KEY, SHOP_EMAIL } = process.env
const emailProviders =
  BREVO_API_KEY && SHOP_EMAIL
    ? [
        {
          resolve: "./src/modules/brevo",
          id: "brevo",
          options: {
            channels: ["email"],
            api_key: BREVO_API_KEY,
            from: SHOP_EMAIL,
            from_name: "Nokturn",
          },
        },
      ]
    : []

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    // Drop idle connections, so a serverless database such as Neon can sleep
    databaseDriverOptions: {
      connection: { ssl: ssl && { rejectUnauthorized: true } },
      pool: { min: 0, max: 8, idleTimeoutMillis: 30000 },
    },
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: (process.env.ADMIN_CORS ?? adminUrl)!,
      authCors: (process.env.AUTH_CORS ?? adminUrl)!,
      jwtSecret: process.env.JWT_SECRET,
      cookieSecret: process.env.COOKIE_SECRET,
    }
  },
  modules: [
    {
      resolve: "@medusajs/medusa/notification",
      options: {
        providers: [
          {
            resolve: "@medusajs/medusa/notification-local",
            id: "local",
            options: { channels: ["feed"] },
          },
          ...emailProviders,
        ],
      },
    },
  ],
})
