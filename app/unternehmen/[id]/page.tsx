import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { createContact, deleteCompany, updateCompany } from "@/app/actions";
import { ConfirmSubmit, ModalForm } from "@/components/client";
import { Avatar, Card, CompanyFields, ContactFields, Empty, TableSkeleton } from "@/components/ui";
import { getCompany, getContactsOfCompany } from "@/lib/data";
import { formatAssets, formatDate, fullName, websiteHref, websiteLabel } from "@/lib/format";

export default function CompanyPage({ params }: PageProps<"/unternehmen/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <CompanyDetail params={params} />
    </Suspense>
  );
}

async function CompanyDetail({ params }: { params: PageProps<"/unternehmen/[id]">["params"] }) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const [company, contacts] = await Promise.all([getCompany(id), getContactsOfCompany(id)]);
  if (!company) notFound();

  return (
    <>
      <Link href="/unternehmen" className="mb-4 inline-block text-sm text-slate-500 hover:text-slate-800">
        ← Alle Unternehmen
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-4">
        <span className="scale-150">
          <Avatar name={company.name} square />
        </span>
        <div className="ml-2">
          <h1 className="text-2xl font-semibold text-slate-900">{company.name}</h1>
          <p className="text-sm text-slate-500">
            {[company.region, company.total_assets !== null ? `Bilanzsumme ${formatAssets(company.total_assets)}` : null]
              .filter(Boolean)
              .join(" · ") || "Keine weiteren Angaben"}
            {company.website && (
              <>
                {" · "}
                <a href={websiteHref(company.website)} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">
                  {websiteLabel(company.website)}
                </a>
              </>
            )}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="flex flex-col gap-6">
          <Card title="Unternehmensdaten">
            <form action={updateCompany} className="flex flex-col gap-4">
              <input type="hidden" name="id" value={id} />
              <CompanyFields company={company} />
              <button type="submit" className="btn-primary self-start">
                Änderungen speichern
              </button>
            </form>
          </Card>
          <form action={deleteCompany}>
            <input type="hidden" name="id" value={id} />
            <ConfirmSubmit message={`Unternehmen „${company.name}" löschen? Die Kontakte bleiben erhalten.`}>
              Unternehmen löschen
            </ConfirmSubmit>
          </form>
        </div>

        <Card
          title={`Kontakte (${contacts.length})`}
          actions={
            <ModalForm
              trigger="+ Kontakt"
              triggerClassName="btn-secondary !py-1"
              title={`Neuer Kontakt bei ${company.name}`}
              action={createContact}
            >
              <input type="hidden" name="stay" value="1" />
              <ContactFields companies={[]} fixedCompanyId={id} />
            </ModalForm>
          }
        >
          {contacts.length === 0 ? (
            <Empty>Diesem Unternehmen sind noch keine Kontakte zugeordnet.</Empty>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="th">Name</th>
                  <th className="th">E-Mail</th>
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
                        <a href={`mailto:${c.email}`} className="hover:underline">
                          {c.email}
                        </a>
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
          )}
        </Card>
      </div>
    </>
  );
}
