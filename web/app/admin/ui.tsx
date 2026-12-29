import type { ComponentProps, ReactNode } from "react";

const LINKS = [
  ["/admin", "Overview"],
  ["/admin/signals", "Signals"],
  ["/admin/breakdowns", "Breakdowns"],
  ["/admin/content", "Pages"],
  ["/admin/pro", "PRO"],
  ["/admin/waitlist", "Waiting list"],
  ["/admin/flags", "Settings"],
  ["/admin/security", "Security"],
  ["/admin/audit", "Audit log"],
] as const;

export function AdminHeader({ title }: { title: string }) {
  return (
    <header className="mb-6 border-b border-neutral-300 pb-4">
      <nav className="flex flex-wrap items-center gap-4">
        {LINKS.map(([href, label]) => (
          <a key={href} href={href} className="py-2 underline">
            {label}
          </a>
        ))}
        <form method="post" action="/api/admin/auth/sign-out" className="ml-auto">
          <button className="cursor-pointer underline">Sign out</button>
        </form>
      </nav>
      <h1 className="mt-4 text-2xl font-bold">{title}</h1>
    </header>
  );
}

export function Field({ label, hint, ...input }: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-sm text-neutral-600">{hint}</span>}
      <input {...input} className="mt-1 w-full rounded border border-neutral-500 p-2" />
    </label>
  );
}

export function TextArea({ label, ...input }: { label: string } & ComponentProps<"textarea">) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      <textarea rows={4} {...input} className="mt-1 w-full rounded border border-neutral-500 p-2" />
    </label>
  );
}

export function Confirm() {
  return (
    <label className="flex gap-2">
      <input type="checkbox" name="confirm" value="yes" required />
      <span>I am sure. This can never be edited or deleted.</span>
    </label>
  );
}

export function Submit({ children }: { children: ReactNode }) {
  return <button className="cursor-pointer rounded bg-neutral-900 px-4 py-2 text-white">{children}</button>;
}

const india = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Kolkata" });

export function Time({ at }: { at: Date }) {
  return <time dateTime={at.toISOString()}>{india.format(at)} IST</time>;
}

export const percent = (fraction: number) => `${fraction > 0 ? "+" : ""}${(fraction * 100).toFixed(2)}%`;

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left [&_td]:border-t [&_td]:border-neutral-300 [&_td]:p-2 [&_th]:p-2">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

/** Shown when the last code is more than an hour old, before the person fills in a form that would be refused. */
export function FreshCode({ page }: { page: string }) {
  return (
    <form method="post" action="/api/admin/auth/mfa" className="mb-8 max-w-xl space-y-3 rounded border border-neutral-500 p-4">
      <input type="hidden" name="next" value={page} />
      <Field label="Enter a new code before you change anything here" hint="Your last code is more than an hour old." name="code" required autoComplete="one-time-code" />
      <Submit>Continue</Submit>
    </form>
  );
}
