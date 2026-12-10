# Mein CRM

Kleines CRM mit **Kontakten**, **Unternehmen**, **Kontakthistorie** und **Aufgaben**.
Gebaut mit Next.js und einer SQLite-kompatiblen Datenbank (libSQL).

## Lokal starten

```bash
npm install
npm run dev
```

Dann http://localhost:3000 öffnen. Die Daten liegen lokal in `data/crm.db`
(wird automatisch angelegt, nicht im Git).

## Auf Vercel veröffentlichen

Auf Vercel gibt es keine dauerhafte lokale Datei, daher braucht die Online-Version
eine Datenbank in der Cloud. Empfohlen: **Turso** (kostenloser Tarif reicht).

1. Projekt auf GitHub pushen und in Vercel importieren (Framework wird automatisch erkannt).
2. In Vercel: **Storage → Marketplace → Turso** hinzufügen *oder* selbst unter
   https://turso.tech eine Datenbank anlegen.
3. Unter **Settings → Environment Variables** eintragen:
   - `TURSO_DATABASE_URL` (z. B. `libsql://mein-crm-xyz.turso.io`)
   - `TURSO_AUTH_TOKEN`
4. Neu deployen. Die Tabellen werden beim ersten Aufruf automatisch angelegt.

> Hinweis: Die Seite hat noch keinen Login. Wer die URL kennt, sieht die Daten.
> Vor echtem Einsatz z. B. Vercel „Deployment Protection“ (Passwortschutz) aktivieren.
