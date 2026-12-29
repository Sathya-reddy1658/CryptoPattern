import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

/** Every admin page depends on who is asking, so none of them is built in advance. */
export const instant = false;

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return <div className="mx-auto max-w-5xl p-4 text-base text-neutral-900 sm:p-8">{children}</div>;
}
