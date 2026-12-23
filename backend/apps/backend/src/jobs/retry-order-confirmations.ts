import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  ORDER_CONFIRMATION,
  sendOrderConfirmationWorkflow,
} from "../workflows/send-order-confirmation"

const THREE_DAYS = 3 * 24 * 60 * 60 * 1000

/** Sends confirmations again that failed, for example while Brevo was down. */
export default async function retryOrderConfirmations(
  container: MedusaContainer
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const { data: failed } = await query.graph({
    entity: "notification",
    fields: ["resource_id"],
    filters: {
      template: ORDER_CONFIRMATION,
      status: "failure",
      created_at: { $gte: new Date(Date.now() - THREE_DAYS) },
    },
  })

  for (const { resource_id } of failed) {
    try {
      await sendOrderConfirmationWorkflow(container).run({
        input: { order_id: resource_id as string },
      })
    } catch (error) {
      logger.error(
        `Confirmation for ${resource_id} failed again: ${(error as Error).message}`
      )
    }
  }
}

export const config = {
  name: "retry-order-confirmations",
  schedule: "*/10 * * * *",
}
