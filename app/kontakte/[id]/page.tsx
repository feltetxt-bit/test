import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  createActivity,
  createTask,
  deleteActivity,
  deleteContact,
  deleteTask,
  setTaskStatus,
  updateContact,
  updateTask,
} from "@/app/actions";
import { AutoSubmitSelect, ConfirmSubmit, ModalForm } from "@/components/client";
import {
  ActivityFields,
  Avatar,
  Card,
  ContactFields,
  Empty,
  Field,
  STATUS_STYLES,
  TASK_STATUSES,
  TableSkeleton,
  TaskFields,
} from "@/components/ui";
import { getActivities, getToday, getCompanyOptions, getContact, getTasksForContact } from "@/lib/data";
import { formatDate, fullName } from "@/lib/format";

const TYPE_ICONS: Record<string, string> = { Termin: "📅", Telefonat: "📞", "E-Mail": "✉️", Notiz: "📝" };

export default function ContactPage({ params }: PageProps<"/kontakte/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <ContactDetail params={params} />
    </Suspense>
  );
}

async function ContactDetail({ params }: { params: PageProps<"/kontakte/[id]">["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const today = await getToday();
  const [contact, activities, tasks, companies] = await Promise.all([
    getContact(id),
    getActivities(id),
    getTasksForContact(id),
    getCompanyOptions(),
  ]);
  if (!contact) notFound();

  const name = fullName(contact);

  return (
    <>
      <Link href="/kontakte" className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-800">
        ← Alle Kontakte
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <span className="scale-150">
          <Avatar name={`${contact.first_name} ${contact.last_name}`} />
        </span>
        <div className="ml-2">
          <h1 className="text-2xl font-semibold text-slate-900">{name}</h1>
          <p className="text-sm text-slate-500">
            {contact.company_id ? (
              <Link href={`/unternehmen/${contact.company_id}`} className="link">
                {contact.company_name}
              </Link>
            ) : (
              "Kein Unternehmen"
            )}
            {contact.email && (
              <>
                {" · "}
                <a href={`mailto:${contact.email}`} className="hover:underline">
                  {contact.email}
                </a>
              </>
            )}
          </p>
        </div>
        <div className="ml-auto flex gap-2">
          <ModalForm trigger="Termin / Aktivität erfassen" title="Kontakthistorie: Eintrag hinzufügen" action={createActivity}>
            <ActivityFields contactId={id} today={today} />
          </ModalForm>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        {/* Stammdaten */}
        <div className="flex flex-col gap-6">
          <Card title="Kontaktdaten">
            <form action={updateContact} className="flex flex-col gap-4">
              <input type="hidden" name="id" value={id} />
              <ContactFields companies={companies} contact={contact} />
              <button type="submit" className="btn-primary self-start">
                Änderungen speichern
              </button>
            </form>
          </Card>
          <form action={deleteContact}>
            <input type="hidden" name="id" value={id} />
            <ConfirmSubmit message={`Kontakt „${name}" inklusive Historie und Aufgaben löschen?`}>
              Kontakt löschen
            </ConfirmSubmit>
          </form>
        </div>

        <div className="flex flex-col gap-6">
          {/* Aufgaben */}
          <div id="aufgaben" className="scroll-mt-6">
            <Card
              title={`Aufgaben (${tasks.filter((t) => t.status !== "Erledigt").length} offen)`}
              actions={
                <ModalForm
                  trigger="+ Aufgabe"
                  triggerClassName="btn-secondary !py-1"
                  title={`Neue Aufgabe für ${name}`}
                  action={createTask}
                >
                  <TaskFields fixedContactId={id} defaultDue={today} />
                </ModalForm>
              }
            >
              {tasks.length === 0 ? (
                <Empty>Keine Aufgaben für diesen Kontakt.</Empty>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {tasks.map((t) => {
                    const done = t.status === "Erledigt";
                    const overdue = !done && t.due_date < today;
                    return (
                      <li key={t.id} className="flex items-center gap-3 py-3">
                        <form action={setTaskStatus}>
                          <input type="hidden" name="id" value={t.id} />
                          <input type="hidden" name="status" value={done ? "Nicht gestartet" : "Erledigt"} />
                          <button
                            type="submit"
                            title={done ? "Wieder öffnen" : "Als erledigt markieren"}
                            className={`flex h-6 w-6 items-center justify-center rounded-full border text-xs ${
                              done
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-slate-300 text-transparent hover:border-emerald-500 hover:text-emerald-500"
                            }`}
                          >
                            ✓
                          </button>
                        </form>
                        <div className="min-w-0 flex-1">
                          <p className={`font-medium ${done ? "text-slate-400 line-through" : ""}`}>{t.title}</p>
                          {t.note && <p className="text-sm text-slate-500">{t.note}</p>}
                        </div>
                        <span className={`whitespace-nowrap text-sm ${overdue ? "font-semibold text-red-600" : "text-slate-600"}`}>
                          {formatDate(t.due_date)}
                        </span>
                        <form action={setTaskStatus}>
                          <input type="hidden" name="id" value={t.id} />
                          <AutoSubmitSelect
                            name="status"
                            defaultValue={t.status}
                            className={`rounded-md bg-transparent py-1 text-sm hover:bg-slate-100 ${STATUS_STYLES[t.status] ?? ""}`}
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </AutoSubmitSelect>
                        </form>
                        <ModalForm
                          trigger="✎"
                          triggerClassName="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          title="Aufgabe bearbeiten"
                          action={updateTask}
                        >
                          <input type="hidden" name="id" value={t.id} />
                          <Field label="Aufgabentitel *">
                            <input name="title" className="input" required defaultValue={t.title} />
                          </Field>
                          <div className="grid grid-cols-2 gap-3">
                            <Field label="Fällig am *">
                              <input name="due_date" type="date" className="input" required defaultValue={t.due_date} />
                            </Field>
                            <Field label="Aufgabenphase">
                              <select name="status" className="input" defaultValue={t.status}>
                                {TASK_STATUSES.map((s) => (
                                  <option key={s}>{s}</option>
                                ))}
                              </select>
                            </Field>
                          </div>
                          <Field label="Notiz">
                            <textarea name="note" className="input min-h-20" defaultValue={t.note ?? ""} />
                          </Field>
                        </ModalForm>
                        <form action={deleteTask}>
                          <input type="hidden" name="id" value={t.id} />
                          <ConfirmSubmit
                            message={`Aufgabe „${t.title}" löschen?`}
                            className="rounded-md px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            🗑
                          </ConfirmSubmit>
                        </form>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
          </div>

          {/* Kontakthistorie */}
          <Card title="Kontakthistorie">
            {activities.length === 0 ? (
              <Empty>Noch keine Einträge. Erfasse oben rechts deinen ersten Termin.</Empty>
            ) : (
              <ol className="relative ml-3 border-l border-slate-200">
                {activities.map((a) => (
                  <li key={a.id} className="group mb-6 ml-6 last:mb-0">
                    <span className="absolute -left-3.5 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-sm">
                      {TYPE_ICONS[a.type] ?? "•"}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{a.type}</span>
                      <span className="text-sm text-slate-500">{formatDate(a.date)}</span>
                      <form action={deleteActivity} className="ml-auto opacity-0 transition group-hover:opacity-100">
                        <input type="hidden" name="id" value={a.id} />
                        <ConfirmSubmit
                          message="Diesen Eintrag löschen?"
                          className="rounded-md px-2 py-1 text-xs text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          Löschen
                        </ConfirmSubmit>
                      </form>
                    </div>
                    {a.note && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{a.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
