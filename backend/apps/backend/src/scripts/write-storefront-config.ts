import { writeFile } from "node:fs/promises"
import path from "node:path"
import type { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/**
 * Writes shop-config.local.js next to the storefront's index.html, so the shop
 * on localhost talks to this backend. On Render it logs the line for
 * shop-config.js instead. The publishable key is public by design.
 */
export default async function writeStorefrontConfig({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const {
    data: [apiKey],
  } = await query.graph({
    entity: "api_key",
    fields: ["token"],
    filters: { type: "publishable" },
  })

  const liveUrl = process.env.RENDER_EXTERNAL_URL
  if (liveUrl) {
    const live = JSON.stringify({ url: liveUrl, key: apiKey.token })
    logger.info(`For shop-config.js: window.NOKTURN_SHOP=${live};`)
    return
  }

  const file = path.resolve(process.cwd(), "../../../shop-config.local.js")
  const config = { url: "http://localhost:9000", key: apiKey.token }
  await writeFile(file, `window.NOKTURN_SHOP=${JSON.stringify(config)};\n`)
  logger.info(`Wrote ${file}`)
}
