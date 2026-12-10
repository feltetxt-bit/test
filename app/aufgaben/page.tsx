import Link from "next/link";
import { Suspense } from "react";
import { createTask, deleteTask, setTaskStatus } from "@/app/actions";
import { AutoSubmitSelect, ConfirmSubmit, ModalForm } from "@/components/client";
import { Avatar, Empty, PageHeader, STATUS_STYLES, TASK_STATUSES, TableSkeleton, TaskFields } from "@/components/ui";
import { getContactOptions, getToday, getTaskCounts, getTasks, type TaskView } from "@/lib/data";
import { formatDate, fullName } from "@/lib/format";

const VIEWS: { key: TaskView; label: string }[] = [
  { key: "offen", label: "Alle offenen" },
  { key: "heute", label: "Heute fällig" },
  { key: "ueberfaellig", label: "Überfällig" },
  { key: "bevorstehend", label: "Bevorstehend" },
  { key: "erledigt", label: "Erledigt" },
];

const SORT_OPTIONS = [
  { key: "faellig", label: "Fälligkeitsdatum" },
  { key: "titel", label: "Aufgabentitel" },
  { key: "phase", label: "Aufgabenphase" },
  { key: "kontakt", label: "Kontakt (Nachname)" },
  { key: "unternehmen", label: "Unternehmen" },
  { key: "kontaktiert", label: "Zuletzt kontaktiert" },
  { key: "erstellt", label: "Erstellt am" },
];

export default function TasksPage({ searchParams }: PageProps<"/aufgaben">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Aufgaben" />
          <TableSkeleton />
        </>
      }
    >
      <Tasks searchParams={searchParams} />
    </Suspense>
  );
}

function param(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

async function Tasks({ searchParams }: { searchParams: PageProps<"/aufgaben">["searchParams"] }) {
  const sp = await searchParams;
  const view = (VIEWS.find((v) => v.key === param(sp.view))?.key ?? "offen") as TaskView;
  const q = param(sp.q)?.trim() || undefined;
  const sort = SORT_OPTIONS.some((o) => o.key === param(sp.sort)) ? param(sp.sort)! : "faellig";
  const dir = param(sp.dir) === "desc" ? "desc" : "asc";

  const today = await getToday();
  const [tasks, counts, contacts] = await Promise.all([
    getTasks({ view, today, q, sort, dir }),
    getTaskCounts(today),
    getContactOptions(),
  ]);

  const href = (overrides: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { view, q, sort, dir, ...overrides };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/aufgaben?${p.toString()}`;
  };

  const sortHeader = (col: string, children: string) => {
    const active = sort === col;
    const nextDir = active && dir === "asc" ? "desc" : "asc";
    return (
      <th key={col} className="th">
        <Link href={href({ sort: col, dir: nextDir })} className="inline-flex items-center gap-1 hover:text-slate-900">
          {children}
          <span className={active ? "text-slate-900" : "text-slate-300"}>{active && dir === "desc" ? "↓" : "↑"}</span>
        </Link>
      </th>
    );
  };

  return (
    <>
      <PageHeader
        title="Aufgaben"
        actions={
          contacts.length === 0 ? (
            <Link href="/kontakte" className="btn-primary">
              Erst einen Kontakt anlegen
            </Link>
          ) : (
            <ModalForm trigger="Aufgabe hinzufügen" title="Neue Aufgabe" action={createTask}>
              <TaskFields contacts={contacts} defaultDue={today} />
            </ModalForm>
          )
        }
      />

      {/* Ansichten */}
      <div className="mb-4 flex flex-wrap gap-1 border-b border-slate-200">
        {VIEWS.map((v) => (
          <Link
            key={v.key}
            href={href({ view: v.key })}
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
              view === v.key
                ? "border-slate-900 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {v.label}
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                v.key === "ueberfaellig" && counts.ueberfaellig > 0
                  ? "bg-red-100 text-red-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {counts[v.key]}
            </span>
          </Link>
        ))}
      </div>

      {/* Suche & Sortierung */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form action="/aufgaben" className="relative">
          <input type="hidden" name="view" value={view} />
          <input type="hidden" name="sort" value={sort} />
          <input type="hidden" name="dir" value={dir} />
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
          <input
            name="q"
            defaultValue={q}
            placeholder="Suchen (Aufgabe, Kontakt, Unternehmen)"
            className="input w-80 rounded-full pl-9"
          />
        </form>
        <form action="/aufgaben" className="flex items-center gap-2">
          <input type="hidden" name="view" value={view} />
          {q && <input type="hidden" name="q" value={q} />}
          <span className="text-sm text-slate-500">Sortieren nach</span>
          <AutoSubmitSelect name="sort" defaultValue={sort} className="input w-auto rounded-full">
            {SORT_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </AutoSubmitSelect>
          <AutoSubmitSelect name="dir" defaultValue={dir} className="input w-auto rounded-full">
            <option value="asc">aufsteigend</option>
            <option value="desc">absteigend</option>
          </AutoSubmitSelect>
        </form>
        {q && (
          <Link href={href({ q: undefined })} className="text-sm text-sky-700 hover:underline">
            Suche zurücksetzen
          </Link>
        )}
        <span className="ml-auto text-sm text-slate-500">{tasks.length} Aufgaben</span>
      </div>

      {/* Tabelle */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="th w-10" />
              {sortHeader("titel", "Aufgabentitel")}
              {sortHeader("phase", "Aufgabenphase")}
              {sortHeader("faellig", "Fällig am")}
              {sortHeader("kontakt", "Aufgabe → Kontakt")}
              {sortHeader("unternehmen", "Aufgabe → Unternehmen")}
              {sortHeader("kontaktiert", "Zuletzt kontaktiert")}
              <th className="th w-10" />
            </tr>
          </thead>
          <tbody>
            {tasks.map((t) => {
              const done = t.status === "Erledigt";
              const overdue = !done && t.due_date < today;
              const dueToday = !done && t.due_date === today;
              const name = fullName({ title: t.contact_title, first_name: t.first_name, last_name: t.last_name });
              return (
                <tr key={t.id} className="group hover:bg-slate-50">
                  <td className="td">
                    <form action={setTaskStatus}>
                      <input type="hidden" name="id" value={t.id} />
                      <input type="hidden" name="status" value={done ? "Nicht gestartet" : "Erledigt"} />
                      <button
                        type="submit"
                        title={done ? "Wieder öffnen" : "Als erledigt markieren"}
                        className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs transition ${
                          done
                            ? "border-emerald-500 bg-emerald-500 text-white"
                            : "border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-500"
                        }`}
                      >
                        ✓
                      </button>
                    </form>
                  </td>
                  <td className="td max-w-72">
                    <Link
                      href={`/kontakte/${t.contact_id}#aufgaben`}
                      className={`link block truncate ${done ? "text-slate-400 line-through" : ""}`}
                    >
                      {t.title}
                    </Link>
                    {t.note && <p className="truncate text-xs text-slate-500">{t.note}</p>}
                  </td>
                  <td className="td">
                    <form action={setTaskStatus}>
                      <input type="hidden" name="id" value={t.id} />
                      <AutoSubmitSelect
                        name="status"
                        defaultValue={t.status}
                        className={`cursor-pointer rounded-md bg-transparent py-1 pr-1 text-sm hover:bg-slate-100 ${STATUS_STYLES[t.status] ?? ""}`}
                      >
                        {TASK_STATUSES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </AutoSubmitSelect>
                    </form>
                  </td>
                  <td className="td whitespace-nowrap">
                    <span
                      className={
                        overdue ? "font-semibold text-red-600" : dueToday ? "font-semibold text-orange-600" : ""
                      }
                    >
                      {formatDate(t.due_date)}
                    </span>
                    {overdue && <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs text-red-600">überfällig</span>}
                    {dueToday && <span className="ml-2 rounded bg-orange-50 px-1.5 py-0.5 text-xs text-orange-600">heute</span>}
                  </td>
                  <td className="td">
                    <Link href={`/kontakte/${t.contact_id}`} className="flex items-center gap-2">
                      <Avatar name={`${t.first_name} ${t.last_name}`} />
                      <span className="link truncate">{name}</span>
                    </Link>
                  </td>
                  <td className="td">
                    {t.company_id && t.company_name ? (
                      <Link href={`/unternehmen/${t.company_id}`} className="flex items-center gap-2">
                        <Avatar name={t.company_name} square />
                        <span className="link max-w-56 truncate">{t.company_name}</span>
                      </Link>
                    ) : (
                      <span className="text-slate-400">–</span>
                    )}
                  </td>
                  <td className="td whitespace-nowrap text-slate-600">{formatDate(t.last_contacted)}</td>
                  <td className="td">
                    <form action={deleteTask} className="opacity-0 transition group-hover:opacity-100">
                      <input type="hidden" name="id" value={t.id} />
                      <ConfirmSubmit
                        message={`Aufgabe „${t.title}" löschen?`}
                        className="rounded-md px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        🗑
                      </ConfirmSubmit>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {tasks.length === 0 && (
          <Empty>{q ? "Keine Aufgaben zu dieser Suche gefunden." : "Keine Aufgaben in dieser Ansicht."}</Empty>
        )}
      </div>
    </>
  );
}
