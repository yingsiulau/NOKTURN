import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  sendNotificationsStep,
  useQueryGraphStep,
} from "@medusajs/medusa/core-flows"
import {
  buildOrderConfirmation,
  type ConfirmationOrder,
} from "../lib/order-confirmation"

export const ORDER_CONFIRMATION = "order-confirmation"

/** Confirms an order by email. An order that was already confirmed is skipped. */
export const sendOrderConfirmationWorkflow = createWorkflow(
  "send-order-confirmation",
  function (input: { order_id: string }) {
    const { data: orders } = useQueryGraphStep({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "email",
        "total",
        "shipping_total",
        "metadata",
        "items.*",
        "shipping_address.*",
      ],
      filters: { id: input.order_id },
      options: { throwIfKeyNotFound: true },
    })

    const notifications = transform({ orders }, ({ orders: [order] }) => [
      {
        to: order.email as string,
        channel: "email",
        template: ORDER_CONFIRMATION,
        content: buildOrderConfirmation(order as unknown as ConfirmationOrder, {
          twintNumber: process.env.TWINT_NUMBER,
          storefrontUrl: process.env.STOREFRONT_URL ?? "http://localhost:8000",
        }),
        trigger_type: "order.placed",
        resource_type: "order",
        resource_id: order.id,
        idempotency_key: `${ORDER_CONFIRMATION}:${order.id}`,
      },
    ])

    return new WorkflowResponse(sendNotificationsStep(notifications))
  }
)
