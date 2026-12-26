import Link from "next/link";
import PrepzoLogo from "@/components/PrepzoLogo";
import { t } from "@/lib/i18n";

/** Contact details and policy links at the end of the public pages. */
export function SiteFooter() {
  return (
    <footer className="bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="max-w-md">
            <PrepzoLogo variant="dark" size="md" />
            <p className="mt-3 text-xs leading-5 text-[#477663]">
              {t("home.footer.address")}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-bold text-[#005c42]">
              <a href="tel:+919311623522" className="hover:underline">{t("home.footer.phone1")}</a>
              <a href="tel:+918796339455" className="hover:underline">{t("home.footer.phone2")}</a>
              <a href="mailto:contact@prepzo.com" className="hover:underline">{t("home.footer.email")}</a>
            </div>
          </div>
          <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-[#005c42]">
            <Link href="/contact" className="hover:underline">{t("home.footer.contact")}</Link>
            <Link href="/privacy-policy" className="hover:underline">{t("home.footer.privacy")}</Link>
            <Link href="/terms-conditions" className="hover:underline">{t("home.footer.terms")}</Link>
            <Link href="/refund-cancellation" className="hover:underline">{t("home.footer.refund")}</Link>
          </nav>
        </div>
        <div className="border-t border-[#005c42]/10 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#477663]">
          <span>{t("home.footer.copyright")}</span>
          <span>{t("home.footer.city")}</span>
        </div>
      </div>
    </footer>
  );
}
