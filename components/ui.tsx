import type { ReactNode } from "react";
import { initials } from "@/lib/format";
import { ACTIVITY_TYPES, TASK_STATUSES } from "@/lib/constants";

export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <div className="flex items-center gap-2">{actions}</div>
    </div>
  );
}

const AVATAR_COLORS = [
  "bg-sky-100 text-sky-700",
  "bg-rose-100 text-rose-700",
  "bg-emerald-100 text-emerald-700",
  "bg-amber-100 text-amber-800",
  "bg-violet-100 text-violet-700",
  "bg-teal-100 text-teal-700",
];

export function Avatar({ name, square = false }: { name: string; square?: boolean }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  const color = AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
  return (
    <span
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center text-[11px] font-semibold ${color} ${
        square ? "rounded-md" : "rounded-full"
      }`}
    >
      {initials(name) || "?"}
    </span>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Card({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {actions}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-slate-500">{children}</p>;
}

export function TableSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="my-3 h-5 rounded bg-slate-100" />
      ))}
    </div>
  );
}

/* ---------- Formularfelder ---------- */

export function ContactFields({
  companies,
  contact,
  fixedCompanyId,
}: {
  companies: { id: number; name: string }[];
  contact?: {
    title: string | null;
    first_name: string;
    last_name: string;
    email: string | null;
    company_id: number | null;
  };
  fixedCompanyId?: number;
}) {
  return (
    <>
      <div className="grid grid-cols-[1fr_2fr] gap-3">
        <Field label="Titel">
          <input name="title" className="input" placeholder="z. B. Dr." defaultValue={contact?.title ?? ""} />
        </Field>
        <Field label="Vorname *">
          <input name="first_name" className="input" required defaultValue={contact?.first_name ?? ""} />
        </Field>
      </div>
      <Field label="Nachname *">
        <input name="last_name" className="input" required defaultValue={contact?.last_name ?? ""} />
      </Field>
      <Field label="E-Mail-Adresse">
        <input name="email" type="email" className="input" defaultValue={contact?.email ?? ""} />
      </Field>
      {fixedCompanyId ? (
        <input type="hidden" name="company_id" value={fixedCompanyId} />
      ) : (
        <Field label="Unternehmen">
          <select name="company_id" className="input" defaultValue={contact?.company_id ?? ""}>
            <option value="">– kein Unternehmen –</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      )}
    </>
  );
}

export function CompanyFields({
  company,
}: {
  company?: { name: string; region: string | null; total_assets: number | null; website: string | null };
}) {
  return (
    <>
      <Field label="Unternehmensname *">
        <input name="name" className="input" required defaultValue={company?.name ?? ""} />
      </Field>
      <Field label="Region">
        <input name="region" className="input" placeholder="z. B. Bayern" defaultValue={company?.region ?? ""} />
      </Field>
      <Field label="Bilanzsumme (in Mio. €)" hint="Beispiel: 2450 für 2,45 Mrd. €">
        <input
          name="total_assets"
          className="input"
          inputMode="decimal"
          defaultValue={company?.total_assets ?? ""}
        />
      </Field>
      <Field label="Webseite">
        <input name="website" className="input" placeholder="www.beispiel.de" defaultValue={company?.website ?? ""} />
      </Field>
    </>
  );
}

export function TaskFields({
  contacts,
  fixedContactId,
  defaultDue,
}: {
  contacts?: { id: number; label: string }[];
  fixedContactId?: number;
  defaultDue: string;
}) {
  return (
    <>
      <Field label="Aufgabentitel *">
        <input name="title" className="input" required placeholder="z. B. Angebot nachfassen" />
      </Field>
      {fixedContactId ? (
        <input type="hidden" name="contact_id" value={fixedContactId} />
      ) : (
        <Field label="Kontakt *">
          <select name="contact_id" className="input" required defaultValue="">
            <option value="" disabled>
              Kontakt auswählen…
            </option>
            {contacts?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
      )}
      <Field label="Fällig am *">
        <input name="due_date" type="date" className="input" required defaultValue={defaultDue} />
      </Field>
      <Field label="Notiz">
        <textarea name="note" className="input min-h-20" />
      </Field>
    </>
  );
}

export function ActivityFields({ contactId, today }: { contactId: number; today: string }) {
  return (
    <>
      <input type="hidden" name="contact_id" value={contactId} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Datum *">
          <input name="date" type="date" className="input" required defaultValue={today} />
        </Field>
        <Field label="Art">
          <select name="type" className="input" defaultValue="Termin">
            {ACTIVITY_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Notiz / Gesprächsinhalt">
        <textarea name="note" className="input min-h-28" placeholder="Was wurde besprochen?" />
      </Field>
      <fieldset className="rounded-lg border border-slate-200 p-3">
        <legend className="px-1 text-xs font-medium text-slate-500">Optional: Folgeaufgabe anlegen</legend>
        <div className="grid grid-cols-[2fr_1fr] gap-3">
          <input name="follow_title" className="input" placeholder="z. B. Nachfassen" />
          <input name="follow_due" type="date" className="input" />
        </div>
      </fieldset>
    </>
  );
}

export const STATUS_STYLES: Record<string, string> = {
  "Nicht gestartet": "text-slate-700",
  "In Bearbeitung": "text-blue-700",
  Wartet: "text-amber-700",
  Erledigt: "text-emerald-700",
};

export { TASK_STATUSES };
