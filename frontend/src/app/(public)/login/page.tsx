import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormAlert } from "@/components/auth/FormField";
import { LoginForm } from "@/components/auth/LoginForm";
import { images } from "@/data/images";
import { BackendUnavailableError } from "@/lib/backend/server";
import { safeNextPath } from "@/lib/profile";
import { getCurrentUser } from "@/lib/session";
import { authOptions } from "@/lib/api";
import { getTranslations } from "next-intl/server";

export async function generateMetadata() {
  const t = await getTranslations("meta");
  return { title: t("login") };
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; loggedOut?: string; error?: string }> }) {
  const params = await searchParams;
  const nextPath = safeNextPath(params.next);
  const t = await getTranslations("auth");

  let apiDown = false;
  let googleEnabled = false;
  try {
    if (await getCurrentUser()) redirect(nextPath);
    googleEnabled = (await authOptions()).google;
  } catch (error) {
    if (!(error instanceof BackendUnavailableError)) throw error;
    apiDown = true;
  }

  return (
    <AuthShell title={t("welcomeBack")} subtitle={t("welcomeBackSub")} image={images["bakery-workers"]}>
      {apiDown && (
        <div className="mb-space-md">
          <FormAlert>{t("backendDown")}</FormAlert>
        </div>
      )}
      {params.error === "google" && (
        <div className="mb-space-md">
          <FormAlert>{t("googleFailed")}</FormAlert>
        </div>
      )}
      <LoginForm
        nextPath={nextPath}
        notice={params.loggedOut ? t("loggedOut") : undefined}
        googleEnabled={googleEnabled}
      />
    </AuthShell>
  );
}
