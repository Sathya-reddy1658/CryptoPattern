import Link from "next/link";
import type { Locale } from "@/lib/contracts";
import { href } from "@/lib/ui/i18n";

export function NotFoundView({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <div className="floor">
      <div className="shell py-16 md:py-28">
        <h1>{en ? "This page is not here" : "Yeh page yahan nahi hai"}</h1>
        <p className="mt-4 max-w-[44ch]">{en ? "The link may be old or typed wrong. These pages work:" : "Link purana ya galat ho sakta hai. Yeh pages chalte hain:"}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="btn btn-solid" href={href(locale, "/")}>
            {en ? "Home" : "Home"}
          </Link>
          <Link className="btn btn-line" href={href(locale, "/learn")}>
            {en ? "Lessons" : "Lessons"}
          </Link>
          <Link className="btn btn-line" href={href(locale, "/play")}>
            {en ? "Candle game" : "Candle game"}
          </Link>
        </div>
      </div>
    </div>
  );
}
