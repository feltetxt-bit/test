"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { run, runBatch } from "@/lib/db";
import { ACTIVITY_TYPES, TASK_STATUSES } from "@/lib/constants";

/* ---------- Hilfsfunktionen ---------- */

function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

function required(fd: FormData, key: string, label: string): string {
  const v = text(fd, key);
  if (!v) throw new Error(`${label} ist ein Pflichtfeld.`);
  return v;
}

function id(fd: FormData, key: string): number | null {
  const v = text(fd, key);
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function requiredId(fd: FormData, key: string): number {
  const n = id(fd, key);
  if (!n) throw new Error(`Ungültige Angabe: ${key}`);
  return n;
}

function date(fd: FormData, key: string, label: string): string {
  const v = required(fd, key, label);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Error(`${label}: ungültiges Datum.`);
  return v;
}

function money(fd: FormData, key: string): number | null {
  const v = text(fd, key);
  if (!v) return null;
  // erlaubt "1.234,5" und "1234.5"
  const normalized = v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v;
  const n = Number(normalized);
  if (!Number.isFinite(n)) throw new Error("Bilanzsumme: bitte eine Zahl eingeben.");
  return n;
}

function oneOf<T extends readonly string[]>(value: string | null, list: T, fallback: T[number]) {
  return list.includes(value ?? "") ? (value as T[number]) : fallback;
}

/* ---------- Unternehmen ---------- */

export async function createCompany(fd: FormData) {
  const newId = await run(
    `INSERT INTO companies (name, region, total_assets, website) VALUES (?, ?, ?, ?)`,
    [required(fd, "name", "Unternehmensname"), text(fd, "region"), money(fd, "total_assets"), text(fd, "website")],
  );
  redirect(`/unternehmen/${newId}`);
}

export async function updateCompany(fd: FormData) {
  await run(
    `UPDATE companies SET name = ?, region = ?, total_assets = ?, website = ? WHERE id = ?`,
    [
      required(fd, "name", "Unternehmensname"),
      text(fd, "region"),
      money(fd, "total_assets"),
      text(fd, "website"),
      requiredId(fd, "id"),
    ],
  );
  refresh();
}

export async function deleteCompany(fd: FormData) {
  const companyId = requiredId(fd, "id");
  await runBatch([
    { sql: `UPDATE contacts SET company_id = NULL WHERE company_id = ?`, args: [companyId] },
    { sql: `DELETE FROM companies WHERE id = ?`, args: [companyId] },
  ]);
  redirect("/unternehmen");
}

/* ---------- Kontakte ---------- */

export async function createContact(fd: FormData) {
  const newId = await run(
    `INSERT INTO contacts (company_id, title, first_name, last_name, email) VALUES (?, ?, ?, ?, ?)`,
    [
      id(fd, "company_id"),
      text(fd, "title"),
      required(fd, "first_name", "Vorname"),
      required(fd, "last_name", "Nachname"),
      text(fd, "email"),
    ],
  );
  if (fd.get("stay") === "1") {
    refresh();
    return;
  }
  redirect(`/kontakte/${newId}`);
}

export async function updateContact(fd: FormData) {
  await run(
    `UPDATE contacts SET company_id = ?, title = ?, first_name = ?, last_name = ?, email = ? WHERE id = ?`,
    [
      id(fd, "company_id"),
      text(fd, "title"),
      required(fd, "first_name", "Vorname"),
      required(fd, "last_name", "Nachname"),
      text(fd, "email"),
      requiredId(fd, "id"),
    ],
  );
  refresh();
}

export async function deleteContact(fd: FormData) {
  const contactId = requiredId(fd, "id");
  await runBatch([
    { sql: `DELETE FROM tasks WHERE contact_id = ?`, args: [contactId] },
    { sql: `DELETE FROM activities WHERE contact_id = ?`, args: [contactId] },
    { sql: `DELETE FROM contacts WHERE id = ?`, args: [contactId] },
  ]);
  redirect("/kontakte");
}

/* ---------- Kontakthistorie ---------- */

export async function createActivity(fd: FormData) {
  const contactId = requiredId(fd, "contact_id");
  const stmts = [
    {
      sql: `INSERT INTO activities (contact_id, date, type, note) VALUES (?, ?, ?, ?)`,
      args: [
        contactId,
        date(fd, "date", "Datum"),
        oneOf(text(fd, "type"), ACTIVITY_TYPES, "Termin"),
        text(fd, "note"),
      ],
    },
  ];
  // Optional direkt eine Folgeaufgabe anlegen
  const followTitle = text(fd, "follow_title");
  if (followTitle) {
    stmts.push({
      sql: `INSERT INTO tasks (contact_id, title, due_date) VALUES (?, ?, ?)`,
      args: [contactId, followTitle, date(fd, "follow_due", "Fälligkeit der Folgeaufgabe")],
    });
  }
  await runBatch(stmts);
  refresh();
}

export async function deleteActivity(fd: FormData) {
  await run(`DELETE FROM activities WHERE id = ?`, [requiredId(fd, "id")]);
  refresh();
}

/* ---------- Aufgaben ---------- */

export async function createTask(fd: FormData) {
  await run(`INSERT INTO tasks (contact_id, title, due_date, note) VALUES (?, ?, ?, ?)`, [
    requiredId(fd, "contact_id"),
    required(fd, "title", "Aufgabentitel"),
    date(fd, "due_date", "Fälligkeitsdatum"),
    text(fd, "note"),
  ]);
  refresh();
}

export async function updateTask(fd: FormData) {
  await run(`UPDATE tasks SET title = ?, due_date = ?, note = ?, status = ? WHERE id = ?`, [
    required(fd, "title", "Aufgabentitel"),
    date(fd, "due_date", "Fälligkeitsdatum"),
    text(fd, "note"),
    oneOf(text(fd, "status"), TASK_STATUSES, "Nicht gestartet"),
    requiredId(fd, "id"),
  ]);
  refresh();
}

export async function setTaskStatus(fd: FormData) {
  await run(`UPDATE tasks SET status = ? WHERE id = ?`, [
    oneOf(text(fd, "status"), TASK_STATUSES, "Nicht gestartet"),
    requiredId(fd, "id"),
  ]);
  refresh();
}

export async function deleteTask(fd: FormData) {
  await run(`DELETE FROM tasks WHERE id = ?`, [requiredId(fd, "id")]);
  refresh();
}
