import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import { mkdirSync } from "node:fs";

/**
 * Datenbank-Verbindung.
 *
 * Lokal: SQLite-Datei unter ./data/crm.db (wird automatisch angelegt).
 * Auf Vercel: Turso-Datenbank über die Umgebungsvariablen
 *   TURSO_DATABASE_URL und TURSO_AUTH_TOKEN.
 */
let client: Client | undefined;
let ready: Promise<void> | undefined;

function getClient(): Client {
  if (client) return client;
  const url = process.env.TURSO_DATABASE_URL;
  if (url) {
    client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  } else {
    if (process.env.VERCEL) {
      throw new Error(
        "TURSO_DATABASE_URL ist nicht gesetzt. Bitte in Vercel unter Settings → Environment Variables eintragen (siehe README).",
      );
    }
    mkdirSync("data", { recursive: true });
    client = createClient({ url: "file:data/crm.db" });
  }
  return client;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  region TEXT,
  total_assets REAL,
  website TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  title TEXT,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS activities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  type TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  contact_id INTEGER NOT NULL REFERENCES contacts(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Nicht gestartet',
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_contacts_company ON contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_activities_contact ON activities(contact_id);
CREATE INDEX IF NOT EXISTS idx_tasks_contact ON tasks(contact_id);
CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due_date);
`;

async function db(): Promise<Client> {
  const c = getClient();
  ready ??= c.executeMultiple(SCHEMA).catch((err) => {
    ready = undefined;
    throw err;
  });
  await ready;
  return c;
}

export async function query<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const c = await db();
  const res = await c.execute({ sql, args });
  return res.rows.map((row) => ({ ...row }) as T);
}

export async function queryOne<T>(sql: string, args: InValue[] = []): Promise<T | undefined> {
  return (await query<T>(sql, args))[0];
}

export async function run(sql: string, args: InValue[] = []): Promise<number> {
  const c = await db();
  const res = await c.execute({ sql, args });
  return Number(res.lastInsertRowid ?? 0);
}

/** Mehrere Schreib-Befehle als eine Transaktion. */
export async function runBatch(stmts: { sql: string; args: InValue[] }[]): Promise<void> {
  const c = await db();
  await c.batch(stmts, "write");
}
