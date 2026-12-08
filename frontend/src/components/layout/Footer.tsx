import Link from "next/link";
import { useTranslations } from "next-intl";
import { BadgeCheck } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";

const links = [
  { key: "howItWorks", href: "/#how-it-works" },
  { key: "forBusinesses", href: "/#for-businesses" },
  { key: "forInvestors", href: "/#for-investors" },
  { key: "trust", href: "/#trust" },
  { key: "explore", href: "/explore" },
];

export function Footer({ publicPage = false }: { publicPage?: boolean }) {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");
  return (
    <footer className="w-full border-t border-surface-container-high bg-surface-container-low">
      <div className="mx-auto w-full max-w-shell px-margin py-space-xl md:px-gutter-desktop">
        {publicPage && (
          <div className="mb-space-lg">
            <BrandLogo />
          </div>
        )}
        <div className="flex flex-col gap-space-lg border-b border-outline-variant/60 pb-space-lg md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-space-md">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface-container-highest text-primary">
              <BadgeCheck className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-label-md font-semibold text-on-surface">{t("tagline")}</p>
              <p className="mt-1 max-w-md text-body-sm text-on-surface-variant">
                {t("promise")}
              </p>
            </div>
          </div>
          <nav className="flex flex-wrap gap-x-space-lg gap-y-space-sm" aria-label={t("navigation")}>
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="link-underline text-label-md text-on-surface-variant transition-colors hover:text-primary"
              >
                {nav(link.key)}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-space-sm pt-space-md text-body-sm text-outline sm:flex-row sm:items-center sm:justify-between">
          <p>{t("copyright", { year: new Date().getFullYear() })}</p>
          <LanguageSwitcher compact placement="up" signedIn={!publicPage} />
          <p>{t("noMoney")}</p>
        </div>
      </div>
    </footer>
  );
}
