import type { Logger, NotificationTypes } from "@medusajs/framework/types"
import {
  AbstractNotificationProviderService,
  MedusaError,
} from "@medusajs/framework/utils"

type Options = { api_key: string; from: string; from_name: string }

/**
 * Sends email through Brevo's HTTP API. Render's free plan blocks the SMTP
 * ports, so a normal mail server is not an option.
 */
class BrevoNotificationService extends AbstractNotificationProviderService {
  static identifier = "brevo"
  protected logger_: Logger
  protected options_: Options

  constructor({ logger }: { logger: Logger }, options: Options) {
    super()
    this.logger_ = logger
    this.options_ = options
  }

  async send(
    notification: NotificationTypes.ProviderSendNotificationDTO
  ): Promise<NotificationTypes.ProviderSendNotificationResultsDTO> {
    const { api_key, from, from_name } = this.options_
    const shop = { email: from, name: from_name }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": api_key, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: shop,
        replyTo: shop,
        to: [{ email: notification.to }],
        // The shop gets a copy, which doubles as the new order alert
        bcc: [{ email: from }],
        subject: notification.content?.subject,
        htmlContent: notification.content?.html,
      }),
      signal: AbortSignal.timeout(15000),
    })
    const body = await response.json().catch(() => ({}))

    if (!response.ok) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        `Brevo refused the email: ${response.status} ${body.code ?? ""} ${body.message ?? ""}`
      )
    }
    this.logger_.info(`Sent ${notification.template} email`)
    return { id: body.messageId }
  }
}

export default BrevoNotificationService
