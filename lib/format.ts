const TZ = "Europe/Berlin";

/** Heutiges Datum (deutsche Zeit) als YYYY-MM-DD. */
export function todayISO(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date());
}

/** "2026-12-10" → "10. Dez. 2026" */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "–";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Intl.DateTimeFormat("de-DE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Bilanzsumme ist in Mio. € gespeichert. */
export function formatAssets(mio: number | null | undefined): string {
  if (mio === null || mio === undefined) return "–";
  if (mio >= 1000) {
    return (
      new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(mio / 1000) + " Mrd. €"
    );
  }
  return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 }).format(mio) + " Mio. €";
}

export function fullName(c: {
  title?: string | null;
  first_name: string;
  last_name: string;
}): string {
  return [c.title, c.first_name, c.last_name].filter(Boolean).join(" ");
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((w) => w && !w.endsWith("."))
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export function websiteHref(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export function websiteLabel(url: string): string {
  return url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
}
