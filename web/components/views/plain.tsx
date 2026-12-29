import Link from "next/link";
import { AccountPage } from "@/components/account/account-page";
import { SignInForm } from "@/components/account/sign-in-form";
import type { Locale } from "@/lib/contracts";
import { courseCards } from "@/lib/ui/course";
import { homeCopy } from "@/lib/ui/home-copy";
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

const soon = {
  academy: {
    en: ["Zero to Pro", "The free course is being put together now. The first lessons will open on this page."],
    hinglish: ["Zero se Pro", "Free course abhi ban raha hai. Pehle lessons isi page par khulenge."],
  },
  pro: {
    en: ["PRO is coming", "PRO will unlock every open signal the moment it is posted. The waitlist will open on this page."],
    hinglish: ["PRO aa raha hai", "PRO mein har open signal post hote hi khul jaayega. Waitlist isi page par khulegi."],
  },
};
export type SoonPage = keyof typeof soon;

/** Holds the address of a page that is still being built. */
export function SoonView({ locale, page }: { locale: Locale; page: SoonPage }) {
  const [title, text] = soon[page][locale];
  return (
    <div className="shell flex min-h-[70svh] flex-col justify-center pb-16 pt-28">
      <h1 className="fire-text pb-2">{title}</h1>
      <p className="mt-5 max-w-[44ch] text-xl">{text}</p>
      <Link href={`${href(locale, "/")}#signals`} className="btn btn-solid mt-8 self-start">
        {homeCopy[locale].scene2Hero.primaryButton}
      </Link>
    </div>
  );
}
