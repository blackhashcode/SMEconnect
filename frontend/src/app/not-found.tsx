import { Compass } from "lucide-react";
import { BrandLogo } from "@/components/layout/BrandLogo";
import { LinkButton } from "@/components/ui/Button";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("notFound") };
}

export default function NotFound() {
  const t = useTranslations("errors");
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-margin text-center">
      <BrandLogo />
      <span className="mt-space-xl flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-fixed text-primary">
        <Compass className="h-8 w-8" aria-hidden />
      </span>
      <h1 className="mt-space-lg text-headline-lg text-on-surface">{t("notFoundTitle")}</h1>
      <p className="mt-space-sm max-w-md text-body-md text-on-surface-variant">
        {t("notFoundText")}
      </p>
      <div className="mt-space-lg flex flex-wrap justify-center gap-space-sm">
        <LinkButton href="/feed">{t("goFeed")}</LinkButton>
        <LinkButton href="/" variant="outline">
          {t("backHome")}
        </LinkButton>
      </div>
    </div>
  );
}
