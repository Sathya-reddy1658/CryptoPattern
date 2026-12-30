import { Title } from "@/components/ui/lit";
import Link from "next/link";
import type { Locale } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";

export function NotFoundView({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <div className="shell flex min-h-[70svh] flex-col justify-center pb-16 pt-28">
      <h1><Title>{en ? "This page is not here" : "Yeh page yahan nahi hai"}</Title></h1>
      <p className="mt-5 max-w-[44ch] text-xl">{en ? "The link may be old or typed wrong." : "Link purana ya galat ho sakta hai."}</p>
      <Link className="btn btn-solid mt-8 self-start" href={href(locale, "/")}>
        {en ? "Go to the homepage" : "Homepage par jao"}
      </Link>
    </div>
  );
}
