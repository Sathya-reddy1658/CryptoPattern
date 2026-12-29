import Link from "next/link";
import { AccountPage } from "@/components/account/account-page";
import { SignInForm } from "@/components/account/sign-in-form";
import type { Locale } from "@/lib/contracts";
import { courseCards } from "@/lib/ui/course";
import { href } from "@/lib/ui/i18n";

export function AccountView({ locale }: { locale: Locale }) {
  return (
    <div data-room="academy" className="room-light">
      <div className="shell pb-24 pt-28 md:pt-36">
        <AccountPage locale={locale} levels={courseCards(locale)} />
      </div>
    </div>
  );
}

export function SignInView({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <div className="shell pb-16 pt-28 md:pt-36">
      <h1 className="lesson-title">
        {/* Fixed line break: otherwise the page jumps when the font arrives. */}
        {en ? "Keep your" : "Apni progress"}
        <br />
        {en ? "progress" : "sambhalo"}
      </h1>
      <p className="mb-1 mt-4 max-w-[52ch]">
        {en ? "Your lessons, streak and journal, the same on every device. Lessons and tools work without an account." : "Aapke lessons, streak aur journal, har device par ek jaise. Lessons aur tools bina account ke bhi chalte hain."}
      </p>
      <p className="mb-6">
        <Link className="link inline-flex min-h-11 items-center" href={href(locale, "/privacy")}>
          Privacy page
        </Link>
      </p>
      <SignInForm locale={locale} />
    </div>
  );
}
