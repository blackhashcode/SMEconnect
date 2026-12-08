import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";
import { images } from "@/data/images";
import { safeNextPath } from "@/lib/profile";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("verifyEmail") };
}

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ email?: string; next?: string }> }) {
  const { email, next } = await searchParams;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/signup");
  const t = await getTranslations("auth");

  return (
    <AuthShell title={t("checkEmail")} subtitle={t("checkEmailSub")} image={images["bakery-workers"]}>
      <VerifyEmailForm email={email} nextPath={safeNextPath(next, "/onboarding")} />
    </AuthShell>
  );
}
