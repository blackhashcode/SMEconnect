"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowRight, BadgeCheck, Building2, Check, Handshake, LoaderCircle, ShieldCheck, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Photo } from "@/components/ui/Photo";
import { FormAlert, FormField } from "@/components/auth/FormField";
import { GoogleButton, OrDivider } from "@/components/auth/GoogleButton";
import { api, type FieldErrors } from "@/lib/client-api";
import { saveOnboardingDraft } from "@/lib/onboarding-draft";
import { images } from "@/data/images";
import { cn } from "@/lib/cn";
import { useTranslations } from "next-intl";

const roles = [
  {
    id: "business",
    perks: ["perk1", "perk2", "perk3"],
    icon: Building2,
    image: images["signup-business"],
    imagePosition: "object-[center_40%]",
  },
  {
    id: "investor",
    perks: ["perk1", "perk2", "perk3"],
    icon: TrendingUp,
    image: images["signup-investor"],
    imagePosition: "object-[center_25%]",
  },
] as const;

type RoleId = (typeof roles)[number]["id"];

// Category names shared with the backend so discovery filters line up.
const categories = ["Food", "Fashion", "Handicrafts", "Cosmetics", "Gadgets", "Home Décor", "Other"];
const categoryKeys = ["food", "fashion", "handicrafts", "cosmetics", "gadgets", "homeDecor", "other"] as const;

export function RoleSelector({ googleEnabled = false }: { googleEnabled?: boolean }) {
  const router = useRouter();
  const t = useTranslations("signup");
  const tAuth = useTranslations("auth");
  const tCat = useTranslations("categories");
  const [selected, setSelected] = useState<RoleId>("business");
  const role = roles.find((item) => item.id === selected) ?? roles[0];
  const [form, setForm] = useState({ name: "", email: "", password: "", businessName: "", category: categories[0], location: "" });
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);

  const update = (key: keyof typeof form) => (event: { target: { value: string } }) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    if (fields[key]) setFields((current) => ({ ...current, [key]: undefined }));
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const local: FieldErrors = {};
    if (form.name.trim().length < 2) local.name = [t("errName")];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) local.email = [t("errEmail")];
    if (form.password.length < 8) local.password = [t("errPassword")];
    if (selected === "business" && form.businessName.trim().length < 2) local.businessName = [t("errBusinessName")];
    if (Object.keys(local).length) {
      setFields(local);
      setError(t("fixFields"));
      return;
    }

    setPending(true);
    setError(null);
    const email = form.email.trim().toLowerCase();
    const result = await api.post("/auth/sign-up/email", {
      name: form.name.trim(),
      email,
      password: form.password,
      signupRole: selected === "business" ? "OWNER" : "INVESTOR",
    });
    if (!result.ok) {
      setPending(false);
      setError(
        result.code === "USER_ALREADY_EXISTS" || result.status === 422
          ? t("exists")
          : result.status === 429
            ? tAuth("tooManyAttempts")
            : result.error,
      );
      return;
    }
    // The rest of the profile is completed after email verification; keep what
    // was typed so onboarding can pre-fill it.
    saveOnboardingDraft({ businessName: form.businessName.trim(), category: form.category, city: form.location.trim() });
    window.scrollTo({ top: 0 });
    router.push(`/verify-email?email=${encodeURIComponent(email)}&next=${encodeURIComponent("/onboarding")}`);
  }

  return (
    <div>
      <div className="grid gap-space-md md:grid-cols-2" role="radiogroup" aria-label={t("accountType")}>
        {roles.map((item) => (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-label={t(`${item.id}.title`)}
            onClick={() => setSelected(item.id)}
            aria-checked={selected === item.id}
            className={cn(
              "group overflow-hidden rounded-3xl border-2 bg-surface-container-lowest text-left card-shadow transition-all duration-300 ease-out-expo hover:-translate-y-1",
              selected === item.id ? "border-primary shadow-card-hover" : "border-transparent",
            )}
          >
            <div className="relative h-44">
              <Photo src={item.image} alt="" className="absolute inset-0" imgClassName={item.imagePosition} sizes="(min-width: 768px) 50vw, 100vw" priority zoomOnHover />
              <div className="absolute inset-0 bg-gradient-to-t from-inverse-surface/70 via-inverse-surface/10 to-transparent" />
              <span className="absolute bottom-space-md left-space-md flex h-11 w-11 items-center justify-center rounded-xl bg-white/90 text-primary">
                <item.icon className="h-5 w-5" aria-hidden />
              </span>
              <span
                className={cn(
                  "absolute right-space-md top-space-md flex h-7 w-7 items-center justify-center rounded-full bg-primary text-on-primary transition-all duration-300",
                  selected === item.id ? "scale-100 opacity-100" : "scale-50 opacity-0",
                )}
              >
                <Check className="h-4 w-4" aria-hidden />
              </span>
            </div>
            <div className="p-space-lg">
              <p className="text-headline-sm text-on-surface">{t(`${item.id}.title`)}</p>
              <p className="mt-space-sm text-body-md text-on-surface-variant">{t(`${item.id}.description`)}</p>
              <ul className="mt-space-md space-y-space-sm">
                {item.perks.map((perk) => (
                  <li key={perk} className="flex items-center gap-space-sm text-body-sm text-on-surface-variant">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-success" aria-hidden /> {t(`${item.id}.${perk}`)}
                  </li>
                ))}
              </ul>
            </div>
          </button>
        ))}
      </div>

      <form onSubmit={submit} noValidate className="mt-space-lg rounded-3xl bg-surface-container-lowest p-space-lg card-shadow md:p-space-xl">
        <div className="flex flex-wrap items-start justify-between gap-space-md">
          <div>
            <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t(`createAccount.${selected}`)}</p>
            <h2 className="mt-1 text-headline-md text-on-surface">{t(`${role.id}.cta`)}</h2>
          </div>
          <div className="flex flex-wrap gap-space-sm">
            <span className="flex items-center gap-1.5 rounded-full bg-success-container px-space-md py-1.5 text-body-sm font-medium text-success">
              <ShieldCheck className="h-4 w-4" aria-hidden /> {t("freeToJoin")}
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-primary-fixed px-space-md py-1.5 text-body-sm font-medium text-primary">
              <Handshake className="h-4 w-4" aria-hidden /> {t("directOnly")}
            </span>
          </div>
        </div>

        {error && (
          <div className="mt-space-md">
            <FormAlert>{error}</FormAlert>
          </div>
        )}

        <div className="mt-space-lg space-y-space-md">
          <GoogleButton available={googleEnabled} role={selected === "business" ? "OWNER" : "INVESTOR"} nextPath="/onboarding" label={t(`googleAs.${selected}`)} />
          <OrDivider />
        </div>

        <div className="mt-space-lg grid gap-space-md sm:grid-cols-2">
          <FormField label={t("fullName")} name="name" autoComplete="name" placeholder={t("fullNamePlaceholder")} value={form.name} onChange={update("name")} error={fields.name?.[0]} required />
          <FormField label={tAuth("email")} type="email" name="email" autoComplete="email" placeholder={tAuth("emailPlaceholder")} value={form.email} onChange={update("email")} error={fields.email?.[0]} required />
          <FormField
            label={tAuth("password")}
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder={t("passwordPlaceholder")}
            hint={t("passwordHint")}
            value={form.password}
            onChange={update("password")}
            error={fields.password?.[0]}
            required
          />
          {selected === "business" && (
            <>
              <FormField label={t("businessName")} name="businessName" autoComplete="organization" placeholder={t("businessNamePlaceholder")} value={form.businessName} onChange={update("businessName")} error={fields.businessName?.[0]} required className="animate-fade-in" />
              <div className="animate-fade-in">
                <label htmlFor="signup-category" className="mb-1.5 block text-label-md font-semibold text-on-surface">
                  {t("category")}
                </label>
                <select
                  id="signup-category"
                  value={form.category}
                  onChange={update("category")}
                  className="h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-space-md text-body-md text-on-surface transition-[border-color,box-shadow] hover:border-outline focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
                >
                  {categories.map((category, index) => (
                    <option key={category} value={category}>{tCat(categoryKeys[index])}</option>
                  ))}
                </select>
              </div>
            </>
          )}
          <FormField label={t("location")} name="location" autoComplete="address-level2" placeholder={t("locationPlaceholder")} value={form.location} onChange={update("location")} error={fields.location?.[0]} />
        </div>

        <div className="mt-space-lg flex flex-col-reverse items-stretch justify-between gap-space-md border-t border-surface-container-high pt-space-lg sm:flex-row sm:items-center">
          <p className="text-body-sm text-on-surface-variant">
            {t("haveAccount")}{" "}
            <Link href="/login" className="font-semibold text-primary hover:underline">
              {tAuth("logIn")}
            </Link>
          </p>
          <Button type="submit" variant="secondary" size="lg" disabled={pending}>
            {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {pending ? t("creating") : t(`${role.id}.cta`)}
            {!pending && <ArrowRight className="h-4 w-4" aria-hidden />}
          </Button>
        </div>
      </form>
    </div>
  );
}
