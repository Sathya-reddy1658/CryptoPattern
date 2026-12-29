import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  // The site itself is dark. This area is light, whatever the site's own colours are.
  return (
    <div className="min-h-dvh bg-white text-base text-neutral-900 [color-scheme:light]">
      <div className="mx-auto max-w-5xl p-4 sm:p-8">{children}</div>
    </div>
  );
}
