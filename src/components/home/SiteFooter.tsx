import Link from "next/link";
import PrepzoLogo from "@/components/PrepzoLogo";
import { t } from "@/lib/i18n";

const PAGES = [
  ["/explore-courses", "home.nav.courses"],
  ["/contact", "home.footer.contact"],
] as const;
const POLICIES = [
  ["/privacy-policy", "home.footer.privacy"],
  ["/terms-conditions", "home.footer.terms"],
  ["/refund-cancellation", "home.footer.refund"],
] as const;
const LINK = "inline-block py-1.5 text-gray-700 hover:text-primary hover:underline underline-offset-4";

/** Contact details and policy links at the end of the public pages. */
export function SiteFooter() {
  return (
    <footer className="border-t border-gray-200 bg-gray-50">
      <div className="mx-auto max-w-7xl px-5 pb-8 pt-12 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div>
            <PrepzoLogo variant="dark" size="md" />
            <p className="mt-4 max-w-[34ch] leading-7 text-gray-600">{t("home.footer.address")}</p>
          </div>
          <nav aria-label={t("home.footer.explore")}>
            <h2 className="mb-2 font-semibold">{t("home.footer.explore")}</h2>
            <ul>{PAGES.map(([href, label]) => <li key={href}><Link href={href} className={LINK}>{t(label)}</Link></li>)}</ul>
          </nav>
          <nav aria-label={t("home.footer.policies")}>
            <h2 className="mb-2 font-semibold">{t("home.footer.policies")}</h2>
            <ul>{POLICIES.map(([href, label]) => <li key={href}><Link href={href} className={LINK}>{t(label)}</Link></li>)}</ul>
          </nav>
          <div>
            <h2 className="mb-2 font-semibold">{t("home.footer.talk")}</h2>
            <a href="tel:+919311623522" className={`${LINK} block`}>{t("home.footer.phone1")}</a>
            <a href="tel:+918796339455" className={`${LINK} block`}>{t("home.footer.phone2")}</a>
            <a href="mailto:contact@prepzo.com" className={`${LINK} block`}>{t("home.footer.email")}</a>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-gray-200 pt-6 text-sm text-gray-600 sm:flex-row sm:justify-between">
          <span>{t("home.footer.copyright")}</span>
          <span>{t("home.footer.city")}</span>
        </div>
      </div>
    </footer>
  );
}
