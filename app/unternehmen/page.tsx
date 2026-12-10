import Link from "next/link";
import { Suspense } from "react";
import { createCompany } from "@/app/actions";
import { ModalForm } from "@/components/client";
import { Avatar, CompanyFields, Empty, PageHeader, TableSkeleton } from "@/components/ui";
import { getCompanies } from "@/lib/data";
import { formatAssets, websiteHref, websiteLabel } from "@/lib/format";

export default function CompaniesPage({ searchParams }: PageProps<"/unternehmen">) {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Unternehmen" />
          <TableSkeleton />
        </>
      }
    >
      <Companies searchParams={searchParams} />
    </Suspense>
  );
}

async function Companies({ searchParams }: { searchParams: PageProps<"/unternehmen">["searchParams"] }) {
  const sp = await searchParams;
  const q = (typeof sp.q === "string" ? sp.q : "").trim() || undefined;
  const companies = await getCompanies(q);

  return (
    <>
      <PageHeader
        title="Unternehmen"
        actions={
          <ModalForm trigger="Unternehmen anlegen" title="Neues Unternehmen" action={createCompany}>
            <CompanyFields />
          </ModalForm>
        }
      />

      <div className="mb-4 flex items-center gap-3">
        <form action="/unternehmen">
          <input name="q" defaultValue={q} placeholder="Suchen (Name, Region)" className="input w-80 rounded-full" />
        </form>
        {q && (
          <Link href="/unternehmen" className="text-sm text-sky-700 hover:underline">
            Suche zurücksetzen
          </Link>
        )}
        <span className="ml-auto text-sm text-slate-500">{companies.length} Unternehmen</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="th">Unternehmensname</th>
              <th className="th">Region</th>
              <th className="th text-right">Bilanzsumme</th>
              <th className="th">Webseite</th>
              <th className="th">Kontakte</th>
              <th className="th">Offene Aufgaben</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="td">
                  <Link href={`/unternehmen/${c.id}`} className="flex items-center gap-2">
                    <Avatar name={c.name} square />
                    <span className="link">{c.name}</span>
                  </Link>
                </td>
                <td className="td">{c.region ?? <span className="text-slate-400">–</span>}</td>
                <td className="td text-right tabular-nums">{formatAssets(c.total_assets)}</td>
                <td className="td">
                  {c.website ? (
                    <a href={websiteHref(c.website)} target="_blank" rel="noreferrer" className="text-sky-700 hover:underline">
                      {websiteLabel(c.website)}
                    </a>
                  ) : (
                    <span className="text-slate-400">–</span>
                  )}
                </td>
                <td className="td">{Number(c.contact_count)}</td>
                <td className="td">{Number(c.open_tasks)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {companies.length === 0 && (
          <Empty>{q ? "Keine Unternehmen gefunden." : "Noch keine Unternehmen angelegt."}</Empty>
        )}
      </div>
    </>
  );
}
