"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";

/* ---------- Seitennavigation mit aktivem Eintrag ---------- */

export const NAV = [
  { href: "/aufgaben", label: "Aufgaben", icon: "✓" },
  { href: "/kontakte", label: "Kontakte", icon: "👤" },
  { href: "/unternehmen", label: "Unternehmen", icon: "🏢" },
];

export function NavLinks() {
  const pathname = usePathname();
  return <NavList active={pathname} />;
}

export function NavList({ active }: { active?: string }) {
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map((item) => {
        const isActive = active?.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? "bg-white/15 text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span className="w-5 text-center">{item.icon}</span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/* ---------- Modal mit Formular ---------- */

export function ModalForm({
  trigger,
  triggerClassName = "btn-primary",
  title,
  action,
  submitLabel = "Speichern",
  children,
}: {
  trigger: ReactNode;
  triggerClassName?: string;
  title: string;
  action: (fd: FormData) => Promise<void>;
  submitLabel?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close() {
    ref.current?.close();
    setError(null);
  }

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => ref.current?.showModal()}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        className="m-auto w-full max-w-lg rounded-xl p-0 shadow-2xl backdrop:bg-slate-900/40"
        onClose={() => setError(null)}
      >
        <form
          ref={formRef}
          action={(fd) => {
            startTransition(async () => {
              try {
                await action(fd);
                formRef.current?.reset();
                close();
              } catch (e) {
                // redirect() wirft absichtlich – das ist kein Fehler
                if (e && typeof e === "object" && "digest" in e && String(e.digest).startsWith("NEXT_REDIRECT")) {
                  close();
                  return;
                }
                setError(e instanceof Error ? e.message : "Speichern fehlgeschlagen.");
              }
            });
          }}
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-lg font-semibold">{title}</h2>
            <button type="button" onClick={close} className="text-2xl leading-none text-slate-400 hover:text-slate-700" aria-label="Schließen">
              ×
            </button>
          </div>
          <div className="flex flex-col gap-4 px-6 py-5">{children}</div>
          {error && <p className="mx-6 mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
            <button type="button" onClick={close} className="btn-secondary">
              Abbrechen
            </button>
            <button type="submit" className="btn-primary" disabled={pending}>
              {pending ? "Speichert…" : submitLabel}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

/* ---------- Select, das sein Formular sofort abschickt ---------- */

export function AutoSubmitSelect(props: React.ComponentProps<"select">) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}

/* ---------- Löschen mit Rückfrage ---------- */

export function ConfirmSubmit({
  message,
  children,
  className = "btn-danger",
}: {
  message: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
