"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import PrepzoLogo from "@/components/PrepzoLogo";
import { t } from "@/lib/i18n";

const NAV = [
  ["/explore-courses", "home.nav.courses"],
  ["/#inside", "home.nav.inside"],
  ["/#for-everyone", "home.nav.everyone"],
  ["/contact", "home.footer.contact"],
] as const;

const SIGN_IN = "inline-flex min-h-11 items-center whitespace-nowrap rounded-lg bg-primary px-5 font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/**
 * Top bar of the public pages.
 * @param onSignIn Opens the login box on the same page; without it the button leads to /login.
 */
export function SiteHeader({ onSignIn }: { onSignIn?: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:h-[4.75rem] sm:px-8">
        <Link href="/" className="inline-flex items-center py-1" aria-label={t("home.nav.home")}>
          <span className="sm:hidden"><PrepzoLogo variant="dark" size="md" /></span>
          <span className="hidden sm:block"><PrepzoLogo variant="dark" size="lg" /></span>
        </Link>
        <nav className="hidden items-center gap-1 font-medium text-gray-700 lg:flex">
          {NAV.map(([href, label]) => <Link key={href} href={href} className="rounded-lg px-3.5 py-2.5 transition-colors hover:bg-primary-50 hover:text-primary-700">{t(label)}</Link>)}
        </nav>
        <div className="flex items-center gap-2 sm:gap-5">
          <a href="tel:+919311623522" className="hidden items-center gap-2 font-semibold text-ink hover:text-primary xl:inline-flex"><Phone aria-hidden="true" size={18} className="text-primary" />{t("home.footer.phone1")}</a>
          {onSignIn
            ? <button type="button" onClick={onSignIn} className={SIGN_IN}>{t("home.nav.signIn")}</button>
            : <Link href="/login" className={SIGN_IN}>{t("home.nav.signIn")}</Link>}
          <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={t("home.nav.menu")} className="grid h-11 w-11 place-items-center rounded-lg text-ink hover:bg-gray-100 lg:hidden">{open ? <X size={24} /> : <Menu size={24} />}</button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-gray-200 px-5 py-2 lg:hidden">
          {NAV.map(([href, label]) => <Link key={href} href={href} onClick={() => setOpen(false)} className="flex min-h-12 items-center text-lg font-medium text-ink">{t(label)}</Link>)}
        </nav>
      )}
    </header>
  );
}
