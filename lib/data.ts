import "server-only";
import { connection } from "next/server";
import { query, queryOne } from "./db";
import { todayISO } from "./format";

export type Company = {
  id: number;
  name: string;
  region: string | null;
  total_assets: number | null;
  website: string | null;
};

export type CompanyRow = Company & { contact_count: number; open_tasks: number };

export type Contact = {
  id: number;
  company_id: number | null;
  title: string | null;
  first_name: string;
  last_name: string;
  email: string | null;
};

export type ContactRow = Contact & {
  company_name: string | null;
  open_tasks: number;
  last_contacted: string | null;
};

export type Activity = {
  id: number;
  contact_id: number;
  date: string;
  type: string;
  note: string | null;
};

export type Task = {
  id: number;
  contact_id: number;
  title: string;
  due_date: string;
  status: string;
  note: string | null;
};

export type TaskRow = Task & {
  contact_title: string | null;
  first_name: string;
  last_name: string;
  company_id: number | null;
  company_name: string | null;
  last_contacted: string | null;
};


const LAST_CONTACTED = `(SELECT MAX(a.date) FROM activities a WHERE a.contact_id = c.id)`;

/* ---------- Aufgaben ---------- */

export type TaskView = "offen" | "heute" | "ueberfaellig" | "bevorstehend" | "erledigt";

const TASK_SORTS: Record<string, string> = {
  faellig: "t.due_date",
  titel: "t.title COLLATE NOCASE",
  phase: "t.status",
  kontakt: "c.last_name COLLATE NOCASE",
  unternehmen: "co.name COLLATE NOCASE",
  kontaktiert: "last_contacted",
  erstellt: "t.created_at",
};

export async function getTasks(opts: {
  view: TaskView;
  today: string;
  q?: string;
  sort?: string;
  dir?: "asc" | "desc";
}): Promise<TaskRow[]> {
  const where: string[] = [];
  const args: (string | number)[] = [];

  switch (opts.view) {
    case "offen":
      where.push("t.status <> 'Erledigt'");
      break;
    case "heute":
      where.push("t.status <> 'Erledigt'", "t.due_date = ?");
      args.push(opts.today);
      break;
    case "ueberfaellig":
      where.push("t.status <> 'Erledigt'", "t.due_date < ?");
      args.push(opts.today);
      break;
    case "bevorstehend":
      where.push("t.status <> 'Erledigt'", "t.due_date > ?");
      args.push(opts.today);
      break;
    case "erledigt":
      where.push("t.status = 'Erledigt'");
      break;
  }

  if (opts.q) {
    where.push(
      "(t.title LIKE ? OR c.first_name LIKE ? OR c.last_name LIKE ? OR co.name LIKE ? OR (c.first_name || ' ' || c.last_name) LIKE ?)",
    );
    const like = `%${opts.q}%`;
    args.push(like, like, like, like, like);
  }

  const sortCol = TASK_SORTS[opts.sort ?? ""] ?? TASK_SORTS.faellig;
  const dir = opts.dir === "desc" ? "DESC" : "ASC";

  return query<TaskRow>(
    `SELECT t.*, c.title AS contact_title, c.first_name, c.last_name, c.company_id,
            co.name AS company_name, ${LAST_CONTACTED} AS last_contacted
       FROM tasks t
       JOIN contacts c ON c.id = t.contact_id
       LEFT JOIN companies co ON co.id = c.company_id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY ${sortCol} IS NULL, ${sortCol} ${dir}, t.due_date ASC, t.id ASC`,
    args,
  );
}

export async function getTaskCounts(today: string) {
  const row = await queryOne<Record<TaskView, number>>(
    `SELECT
       SUM(status <> 'Erledigt') AS offen,
       SUM(status <> 'Erledigt' AND due_date = ?1) AS heute,
       SUM(status <> 'Erledigt' AND due_date < ?1) AS ueberfaellig,
       SUM(status <> 'Erledigt' AND due_date > ?1) AS bevorstehend,
       SUM(status = 'Erledigt') AS erledigt
     FROM tasks`,
    [today],
  );
  return {
    offen: Number(row?.offen ?? 0),
    heute: Number(row?.heute ?? 0),
    ueberfaellig: Number(row?.ueberfaellig ?? 0),
    bevorstehend: Number(row?.bevorstehend ?? 0),
    erledigt: Number(row?.erledigt ?? 0),
  };
}

export async function getTasksForContact(contactId: number) {
  return query<Task>(
    `SELECT * FROM tasks WHERE contact_id = ?
      ORDER BY status = 'Erledigt', due_date ASC, id ASC`,
    [contactId],
  );
}

/* ---------- Kontakte ---------- */

export async function getContacts(q?: string): Promise<ContactRow[]> {
  const args: string[] = [];
  let where = "";
  if (q) {
    where = `WHERE c.first_name LIKE ? OR c.last_name LIKE ? OR c.email LIKE ? OR co.name LIKE ?
             OR (c.first_name || ' ' || c.last_name) LIKE ?`;
    const like = `%${q}%`;
    args.push(like, like, like, like, like);
  }
  return query<ContactRow>(
    `SELECT c.*, co.name AS company_name,
            (SELECT COUNT(*) FROM tasks t WHERE t.contact_id = c.id AND t.status <> 'Erledigt') AS open_tasks,
            ${LAST_CONTACTED} AS last_contacted
       FROM contacts c
       LEFT JOIN companies co ON co.id = c.company_id
      ${where}
      ORDER BY c.last_name COLLATE NOCASE, c.first_name COLLATE NOCASE`,
    args,
  );
}

export async function getContactOptions() {
  return query<{ id: number; label: string }>(
    `SELECT c.id,
            TRIM(COALESCE(c.title || ' ', '') || c.first_name || ' ' || c.last_name)
              || COALESCE(' (' || co.name || ')', '') AS label
       FROM contacts c LEFT JOIN companies co ON co.id = c.company_id
      ORDER BY c.last_name COLLATE NOCASE, c.first_name COLLATE NOCASE`,
  );
}

export async function getContact(id: number) {
  return queryOne<Contact & { company_name: string | null }>(
    `SELECT c.*, co.name AS company_name
       FROM contacts c LEFT JOIN companies co ON co.id = c.company_id
      WHERE c.id = ?`,
    [id],
  );
}

export async function getActivities(contactId: number) {
  return query<Activity>(
    `SELECT * FROM activities WHERE contact_id = ? ORDER BY date DESC, id DESC`,
    [contactId],
  );
}

/* ---------- Unternehmen ---------- */

export async function getCompanies(q?: string): Promise<CompanyRow[]> {
  const args: string[] = [];
  let where = "";
  if (q) {
    where = "WHERE co.name LIKE ? OR co.region LIKE ?";
    args.push(`%${q}%`, `%${q}%`);
  }
  return query<CompanyRow>(
    `SELECT co.*,
            (SELECT COUNT(*) FROM contacts c WHERE c.company_id = co.id) AS contact_count,
            (SELECT COUNT(*) FROM tasks t JOIN contacts c ON c.id = t.contact_id
              WHERE c.company_id = co.id AND t.status <> 'Erledigt') AS open_tasks
       FROM companies co
      ${where}
      ORDER BY co.name COLLATE NOCASE`,
    args,
  );
}

export async function getCompanyOptions() {
  return query<{ id: number; name: string }>(
    `SELECT id, name FROM companies ORDER BY name COLLATE NOCASE`,
  );
}

export async function getCompany(id: number) {
  return queryOne<Company>(`SELECT * FROM companies WHERE id = ?`, [id]);
}

export async function getContactsOfCompany(companyId: number) {
  return query<ContactRow>(
    `SELECT c.*, NULL AS company_name,
            (SELECT COUNT(*) FROM tasks t WHERE t.contact_id = c.id AND t.status <> 'Erledigt') AS open_tasks,
            ${LAST_CONTACTED} AS last_contacted
       FROM contacts c
      WHERE c.company_id = ?
      ORDER BY c.last_name COLLATE NOCASE, c.first_name COLLATE NOCASE`,
    [companyId],
  );
}

/** Heutiges Datum – pro Anfrage berechnet (nicht beim Vorab-Rendern). */
export async function getToday(): Promise<string> {
  await connection();
  return todayISO();
}
