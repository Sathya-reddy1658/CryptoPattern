"use client";

import Link from "next/link";
import type { Locale } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";
import { accountStore } from "@/lib/ui/store";

export function AccountLink({ locale }: { locale: Locale }) {
  const { signedIn } = accountStore.use();
  return (
    <Link href={href(locale, "/sign-in")} className="flex min-h-11 items-center px-1 text-base font-bold">
      {signedIn ? "Account" : "Sign in"}
    </Link>
  );
}
