import Link from "next/link";
import { Suspense } from "react";
import { createContact } from "@/app/actions";
import { ModalForm } from "@/components/client";
import { Avatar, ContactFields, Empty, PageHeader, TableSkeleton } from "@/components/ui";
import { getCompanyOptions, getContacts } from "@/lib/data";
import { formatDate, fullName } from "@/lib/format";

export default function ContactsPage({ searchParams }: PageProps<"/kontakte">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Kontakte" />
          <TableSkeleton />
        </>
      }
    >
      <Contacts searchParams={searchParams} />
    </Suspense>
  );
}

async function Contacts({ searchParams }: { searchParams: PageProps<"/kontakte">["searchParams"] }) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim() || undefined;
  const [contacts, companies] = await Promise.all([getContacts(q), getCompanyOptions()]);

  return (
    <>
      <PageHeader
        title="Kontakte"
        actions={
          <ModalForm trigger="Kontakt anlegen" title="Neuer Kontakt" action={createContact}>
            <ContactFields companies={companies} />
          </ModalForm>
        }
      />

      <div className="mb-4 flex items-center gap-3">
        <form action="/kontakte">
          <input
            name="q"
            defaultValue={q}
            placeholder="Suchen (Name, E-Mail, Unternehmen)"
            className="input w-80 rounded-full"
          />
        </form>
        {q && (
          <Link href="/kontakte" className="text-sm text-sky-700 hover:underline">
            Suche zurücksetzen
          </Link>
        )}
        <span className="ml-auto text-sm text-slate-500">{contacts.length} Kontakte</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="th">Name</th>
              <th className="th">E-Mail</th>
              <th className="th">Unternehmen</th>
              <th className="th">Offene Aufgaben</th>
              <th className="th">Zuletzt kontaktiert</th>
            </tr>
          </thead>
          <tbody>
            {contacts.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="td">
                  <Link href={`/kontakte/${c.id}`} className="flex items-center gap-2">
                    <Avatar name={`${c.first_name} ${c.last_name}`} />
                    <span className="link">{fullName(c)}</span>
                  </Link>
                </td>
                <td className="td">
                  {c.email ? (
                    <a href={`mailto:${c.email}`} className="text-slate-700 hover:underline">
                      {c.email}
                    </a>
                  ) : (
                    <span className="text-slate-400">–</span>
                  )}
                </td>
                <td className="td">
                  {c.company_id && c.company_name ? (
                    <Link href={`/unternehmen/${c.company_id}`} className="link">
                      {c.company_name}
                    </Link>
                  ) : (
                    <span className="text-slate-400">–</span>
                  )}
                </td>
                <td className="td">{Number(c.open_tasks)}</td>
                <td className="td text-slate-600">{formatDate(c.last_contacted)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {contacts.length === 0 && <Empty>{q ? "Keine Kontakte gefunden." : "Noch keine Kontakte angelegt."}</Empty>}
      </div>
    </>
  );
}
