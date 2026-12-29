import type { ReactNode } from "react";
import { SiteShell } from "@/components/shell/site-shell";

export default function Layout({ children }: { children: ReactNode }) {
  return <SiteShell locale="hinglish">{children}</SiteShell>;
}
