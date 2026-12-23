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
2. Die Kundschaft bekommt automatisch eine Bestätigung mit den TWINT-Angaben, der Shop eine Kopie davon.
3. Sobald das Geld da ist: Bestellung öffnen, **Capture payment**.
4. Nach dem Versand: **Fulfill items**. Eine Rückerstattung im Admin wird nur verbucht, das Geld per TWINT selbst zurücksenden.

## Gut zu wissen

- Preise kommen aus Medusa. Name, Text, Fotos und Grössen der Karten stehen in `../index.html`, verbunden über die SKU `NKT-<id>-<Grösse>`.
- Versand CHF 9.00 (Schweiz und Liechtenstein) ist ein Platzhalter: Admin, **Settings → Locations & Shipping**.

## Bestätigungsmails einrichten

Verschickt wird über Brevo (https://www.brevo.com). Ohne diese Werte nimmt der Shop weiter Bestellungen an, verschickt aber keine Mails.

1. Bei Brevo ein Konto anlegen und die Shop-E-Mail unter **Senders** als Absender bestätigen.
2. Unter **SMTP & API → API Keys** einen Schlüssel erstellen. Er ist geheim.
3. Unter **Security → Authorized IPs** das Blockieren unbekannter IP-Adressen ausschalten, die Adressen von Render wechseln.
4. Bei Render unter **Environment** eintragen und neu deployen:
   - `BREVO_API_KEY`: der Schlüssel
   - `SHOP_EMAIL`: die bestätigte Shop-E-Mail
   - `TWINT_NUMBER`: Nummer, an die bezahlt wird. Sie steht in jeder Mail.
   - `STOREFRONT_URL`: `https://yingsiulau.github.io/NOKTURN`

Fehlgeschlagene Mails werden drei Tage lang alle 10 Minuten nochmals versucht, solange der Server wach ist. Die Texte stehen in `apps/backend/src/lib/order-confirmation.ts`.

## Live schalten (gratis mit Neon und Render)

1. **Neon** (https://neon.com): Projekt in der Region Frankfurt anlegen. Unter **Connect** den Schalter „Connection pooling" ausschalten und die Adresse kopieren (`postgresql://…?sslmode=require…`). Sie enthält ein Passwort: nur bei Render eintragen, nie ins Repo oder in einen Chat.
2. **Render** (https://render.com): **New → Blueprint**, dieses Repo und den Branch wählen. Render liest `render.yaml` und fragt ab:
   - `DATABASE_URL`: die Adresse von Neon
   - `ADMIN_EMAIL` und `ADMIN_PASSWORD`: dein Login fürs Dashboard, mindestens 12 Zeichen
3. Der erste Build richtet Datenbank, Artikel und Login ein. Im Log steht am Ende eine Zeile `For shop-config.js: window.NOKTURN_SHOP=…`.
4. Diese Zeile in `../shop-config.js` anstelle der leeren einsetzen und pushen. Danach bestellt die Seite über Medusa.

Das Dashboard liegt unter `https://<name>.onrender.com/app`. `ADMIN_PASSWORD` gilt nur für den ersten Build, danach bei Render löschen und das Passwort im Dashboard verwalten.

Der Gratis-Server schläft nach 15 Minuten ohne Besuch ein, das Aufwachen dauert ein bis drei Minuten.
