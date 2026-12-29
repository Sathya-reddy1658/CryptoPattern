import { AccountPage } from "@/components/account/account-page";
import { SignInForm } from "@/components/account/sign-in-form";
import type { Locale } from "@/lib/contracts";
import { courseCards } from "@/lib/ui/course";

export function AccountView({ locale }: { locale: Locale }) {
  return (
    <div data-room="academy">
      <AccountPage locale={locale} levels={courseCards(locale)} />
    </div>
  );
}

export function SignInView({ locale }: { locale: Locale }) {
  return <SignInForm locale={locale} />;
}
