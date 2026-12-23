# Nokturn Backend (Medusa)

Verwaltet Bestellungen, Zahlungen und Preise für den Webshop.

## Starten

```bash
npm install
npm run shop
```

Der erste Start legt Datenbank, Artikel und Admin-Login an. Stoppen mit Ctrl+C, die Daten bleiben erhalten.

- Shop: http://localhost:8000
- Admin: http://localhost:9000/app
- Login: `LOCAL_ADMIN_EMAIL` und `LOCAL_ADMIN_PASSWORD` in `apps/backend/.env` (nicht im Repo)

## Ablauf einer Bestellung

1. Die Bestellung erscheint im Admin unter **Orders**, die Zahlung ist noch offen (Authorized).
2. TWINT-Angaben von Hand per E-Mail an die Kundschaft schicken. Medusa verschickt noch keine Mails.
3. Sobald das Geld da ist: Bestellung öffnen, **Capture payment**.
4. Nach dem Versand: **Fulfill items**. Eine Rückerstattung im Admin wird nur verbucht, das Geld per TWINT selbst zurücksenden.

## Gut zu wissen

- Preise kommen aus Medusa. Name, Text, Fotos und Grössen der Karten stehen in `../index.html`, verbunden über die SKU `NKT-<id>-<Grösse>`.
- Versand CHF 9.00 (Schweiz und Liechtenstein) ist ein Platzhalter: Admin, **Settings → Locations & Shipping**.
- Live schalten: Backend und Postgres hosten, eigene Secrets setzen, die Shop-Adresse in `STORE_CORS` eintragen und `url` und `key` in `../shop-config.js` ausfüllen.
