export type ConfirmationOrder = {
  display_id: number
  total: number
  shipping_total: number
  metadata?: Record<string, unknown> | null
  items: {
    product_title: string
    variant_title: string
    quantity: number
    total: number
  }[]
  shipping_address: {
    first_name: string
    last_name: string
    address_1: string
    postal_code: string
    city: string
    country_code: string
  }
}

type Shop = { twintNumber?: string; storefrontUrl: string }

const texts = {
  de: {
    subject: "Deine Bestellung",
    hi: "Hallo",
    intro: "danke für deine Bestellung. Hiermit bestätigen wir sie dir.",
    shipping: "Versand",
    total: "Total",
    payTitle: "So bezahlst du",
    pay: "Schick den Betrag innert 10 Tagen mit TWINT an diese Nummer:",
    ref: "Schreib als Mitteilung dazu:",
    payLater: "Die TWINT-Angaben schicken wir dir gleich in einer separaten E-Mail.",
    ship: "Nach Zahlungseingang stellen wir deine Bestellung her und verschicken sie an:",
    help: "Stimmt etwas nicht? Antworte einfach auf diese E-Mail.",
    terms: "AGB und Rückgabe",
    privacy: "Datenschutz",
    imprint: "Impressum",
  },
  en: {
    subject: "Your order",
    hi: "Hi",
    intro: "thanks for your order. This email confirms it.",
    shipping: "Shipping",
    total: "Total",
    payTitle: "How to pay",
    pay: "Send the amount with TWINT within 10 days to this number:",
    ref: "Add this as the message:",
    payLater: "We will send you the TWINT details in a separate email shortly.",
    ship: "Once the payment has arrived, we make your order and ship it to:",
    help: "Something not right? Just reply to this email.",
    terms: "Terms and returns",
    privacy: "Privacy",
    imprint: "Imprint",
  },
  fr: {
    subject: "Ta commande",
    hi: "Salut",
    intro: "merci pour ta commande. Cet e-mail la confirme.",
    shipping: "Livraison",
    total: "Total",
    payTitle: "Comment payer",
    pay: "Envoie le montant par TWINT dans les 10 jours à ce numéro :",
    ref: "Ajoute ce message :",
    payLater: "On t’envoie les infos TWINT tout de suite dans un e-mail séparé.",
    ship: "Dès réception du paiement, on fabrique ta commande et on l’envoie à :",
    help: "Quelque chose ne va pas ? Réponds simplement à cet e-mail.",
    terms: "CGV et retours",
    privacy: "Confidentialité",
    imprint: "Mentions légales",
  },
}

const escapes: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
}
const esc = (value: unknown) =>
  String(value ?? "").replace(/[&<>"]/g, (char) => escapes[char])
const chf = (amount: number) => `CHF ${Number(amount).toFixed(2)}`

/** Builds the confirmation email in the language the order was placed in. */
export function buildOrderConfirmation(order: ConfirmationOrder, shop: Shop) {
  const lang = order.metadata?.lang
  const t = lang === "en" || lang === "fr" ? texts[lang] : texts.de
  const a = order.shipping_address
  const reference = `Nokturn #${order.display_id}`
  const legal = `${shop.storefrontUrl}/rechtliches.html`

  const row = (label: string, amount: number, style = "") =>
    `<tr><td style="padding:8px 0;border-bottom:1px solid #ddd;${style}">${label}</td><td style="padding:8px 0;border-bottom:1px solid #ddd;text-align:right;white-space:nowrap;${style}">${chf(amount)}</td></tr>`
  const items = order.items
    .map((item) =>
      row(
        `${item.quantity} × ${esc(item.product_title)}, ${esc(item.variant_title)}`,
        item.total
      )
    )
    .join("")
  const payment = shop.twintNumber
    ? `<p>${t.pay}<br><b style="font-size:20px">${esc(shop.twintNumber)}</b></p><p>${t.ref} <b>${reference}</b></p>`
    : `<p>${t.payLater}</p>`

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:24px 16px;background:#fff;color:#151217;font:16px/1.5 Arial,sans-serif"><div style="max-width:520px;margin:0 auto">
<p style="font-size:24px;font-weight:bold;letter-spacing:2px;margin:0 0 24px">NOKTURN</p>
<p>${t.hi} ${esc(a.first_name)}, ${t.intro}</p>
<h2 style="font-size:18px;margin:28px 0 4px">${t.subject} #${order.display_id}</h2>
<table role="presentation" style="width:100%;border-collapse:collapse;font-size:16px">${items}${row(t.shipping, order.shipping_total)}${row(t.total, order.total, "font-weight:bold;")}</table>
<h2 style="font-size:18px;margin:28px 0 4px">${t.payTitle}</h2>
${payment}
<p>${t.ship}<br>${esc(a.first_name)} ${esc(a.last_name)}<br>${esc(a.address_1)}<br>${esc(a.postal_code)} ${esc(a.city)}, ${esc(a.country_code).toUpperCase()}</p>
<p>${t.help}</p>
<p style="font-size:13px;color:#6b6570;margin-top:32px"><a href="${legal}#agb" style="color:#6b6570">${t.terms}</a> · <a href="${legal}#datenschutz" style="color:#6b6570">${t.privacy}</a> · <a href="${legal}#impressum" style="color:#6b6570">${t.imprint}</a></p>
</div></body></html>`

  return { subject: `${t.subject} #${order.display_id} · Nokturn`, html }
}
