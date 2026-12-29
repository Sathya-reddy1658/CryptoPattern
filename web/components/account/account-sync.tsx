"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/contracts";
import { getSession, syncProgress } from "@/lib/ui/api";
import { REFRESH } from "@/lib/ui/store";

let last = 0;

/** Lives in the shell. Checks the account once per page load, when the connection returns, and when the tab is looked at again. */
export function AccountSync({ locale }: { locale: Locale }) {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_API_MODE !== "live") return;
    const check = async (tell: boolean) => {
      last = Date.now();
      try {
        const session = await getSession();
        if (!session.signedIn) return;
        await syncProgress(locale);
        if (tell) window.dispatchEvent(new Event(REFRESH));
      } catch {
        // Offline: "online" below tries again.
      }
    };
    if (Date.now() - last > 20_000) void check(false);
    const online = () => void check(true);
    const seen = () => {
      if (document.visibilityState === "visible" && Date.now() - last > 20_000) void check(true);
    };
    window.addEventListener("online", online);
    document.addEventListener("visibilitychange", seen);
    return () => {
      window.removeEventListener("online", online);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [locale]);
  return null;
}
