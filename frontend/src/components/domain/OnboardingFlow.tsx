"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, BadgeCheck, CheckCircle2, FileUp, Hourglass, ImageMinus, ImageUp, LoaderCircle, ShieldAlert, ShieldCheck, UserRound, XCircle } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FormAlert, FormField } from "@/components/auth/FormField";
import { api, fieldError, type FieldErrors } from "@/lib/client-api";
import { compressImage } from "@/lib/image-compress";
import { clearOnboardingDraft, readOnboardingDraft } from "@/lib/onboarding-draft";
import type { SessionUser, UploadedFile, Verification } from "@/data/types";
import { useTranslations } from "next-intl";
import { categoryKey } from "@/i18n/labels";

type BusinessProfile = {
  shopName: string; slug: string; category: string; district: string; city: string; description: string;
  facebookUrl: string; instagramUrl: string; whatsappUrl: string; websiteUrl: string;
  runningSince: string; monthlyOrdersRange: string; monthlySalesMin: string; monthlySalesMax: string; growthStory: string;
};

const ORDER_RANGES = ["Under 50 orders/month", "50–100 orders/month", "100–300 orders/month", "300–1,000 orders/month", "1,000+ orders/month"];
const isUrl = (value: string) => /^https?:\/\/\S+\.\S+/i.test(value.trim());
type InvestorProfile = { minLendBdt: string; maxLendBdt: string; preferredCategories: string[]; district: string; city: string; bio: string };

const CATEGORIES = ["Food", "Fashion", "Handicrafts", "Cosmetics", "Gadgets", "Home Décor", "Other"];
const slugify = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const blank = (value: string) => (value.trim() ? value.trim() : undefined);

async function uploadFile(file: File, purpose: "AVATAR" | "COVER" | "ID_DOCUMENT" | "SALES_PROOF") {
  const form = new FormData();
  form.append("purpose", purpose);
  form.append("file", await compressImage(file));
  return api.upload<UploadedFile>("/uploads", form);
}

/**
 * After email verification: complete the role-specific profile, then submit
 * identity documents for admin review. Both are required before publishing a
 * loan request (owners) or making offers (investors).
 */
export function OnboardingFlow({
  user,
  initialProfile,
  verification,
}: {
  user: SessionUser;
  initialProfile: Record<string, unknown> | null;
  verification: Verification | null;
}) {
  const router = useRouter();
  const t = useTranslations("onboarding");
  const tCat = useTranslations("categories");
  const isOwner = user.role === "business";
  const who = isOwner ? "owner" : "investor";
  const catLabel = (name: string) => {
    const key = categoryKey(name);
    return key ? tCat(key) : name;
  };
  const p = initialProfile ?? {};
  const [business, setBusiness] = useState<BusinessProfile>({
    shopName: String(p.shopName ?? ""),
    slug: String(p.slug ?? ""),
    category: String(p.category ?? CATEGORIES[0]),
    district: String(p.district ?? ""),
    city: String(p.city ?? ""),
    description: String(p.description ?? ""),
    facebookUrl: String(p.facebookUrl ?? ""),
    instagramUrl: String(p.instagramUrl ?? ""),
    whatsappUrl: String(p.whatsappUrl ?? ""),
    websiteUrl: String(p.websiteUrl ?? ""),
    runningSince: p.runningSince ? String(p.runningSince).slice(0, 10) : "",
    monthlyOrdersRange: String(p.monthlyOrdersRange ?? ""),
    monthlySalesMin: p.monthlySalesMinBdt ? String(p.monthlySalesMinBdt) : "",
    monthlySalesMax: p.monthlySalesMaxBdt ? String(p.monthlySalesMaxBdt) : "",
    growthStory: String(p.growthStory ?? ""),
  });
  const [investor, setInvestor] = useState<InvestorProfile>({
    minLendBdt: String(p.minLendBdt ?? "20000"),
    maxLendBdt: String(p.maxLendBdt ?? "100000"),
    preferredCategories: Array.isArray(p.preferredCategories) ? (p.preferredCategories as string[]) : [],
    district: String(p.district ?? ""),
    city: String(p.city ?? ""),
    bio: String(p.bio ?? ""),
  });

  // Pre-fill from what was typed at sign-up (same tab only).
  useEffect(() => {
    if (initialProfile) return;
    const draft = readOnboardingDraft();
    if (isOwner && draft.businessName) {
      setBusiness((current) => ({ ...current, shopName: draft.businessName ?? "", slug: slugify(draft.businessName ?? ""), category: CATEGORIES.includes(draft.category ?? "") ? draft.category! : current.category, city: draft.city ?? "" }));
    } else if (draft.city) {
      setInvestor((current) => ({ ...current, city: draft.city ?? "" }));
    }
  }, [initialProfile, isOwner]);

  const [profileSaved, setProfileSaved] = useState(user.hasProfile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});

  /** Checks required fields before saving, so empty ones are highlighted right away. */
  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    const need = (key: string, value: string, message: string) => {
      if (!value.trim()) errors[key] = [message];
    };
    if (isOwner) {
      need("shopName", business.shopName, t("errShopName"));
      if (business.shopName.trim() && business.shopName.trim().length < 2) errors.shopName = [t("errMin2")];
      need("category", business.category, t("errCategory"));
      need("district", business.district, t("errDistrict"));
      need("city", business.city, t("errCity"));
      const slug = business.slug.trim() || slugify(business.shopName);
      if (slug.length < 3) errors.slug = [t("errSlug")];
      const min = Number(business.monthlySalesMin);
      const max = Number(business.monthlySalesMax);
      if (business.monthlySalesMin && (!Number.isFinite(min) || min <= 0)) errors.monthlySalesMin = [t("errTaka")];
      if (business.monthlySalesMax && (!Number.isFinite(max) || max <= 0)) errors.monthlySalesMax = [t("errTaka")];
      if (min > 0 && max > 0 && min > max) errors.monthlySalesMax = [t("errSalesOrder")];
      if (Boolean(business.monthlySalesMin) !== Boolean(business.monthlySalesMax)) errors[business.monthlySalesMin ? "monthlySalesMax" : "monthlySalesMin"] = [t("errSalesBoth")];
      for (const key of ["facebookUrl", "instagramUrl", "whatsappUrl", "websiteUrl"] as const) {
        if (business[key].trim() && !isUrl(business[key])) errors[key] = [t("errUrl")];
      }
    } else {
      const min = Number(investor.minLendBdt);
      const max = Number(investor.maxLendBdt);
      if (!investor.minLendBdt || !(min > 0)) errors.minLendBdt = [t("errMinLend")];
      if (!investor.maxLendBdt || !(max > 0)) errors.maxLendBdt = [t("errMaxLend")];
      if (min > 0 && max > 0 && min > max) errors.maxLendBdt = [t("errLendOrder")];
    }
    return errors;
  }

  async function saveProfile() {
    setProfileError(null);
    const local = validate();
    if (Object.keys(local).length) {
      setFields(local);
      setProfileError(t("fillFields"));
      // Bring the first problem into view.
      requestAnimationFrame(() => {
        const first = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.scrollIntoView({ behavior: "smooth", block: "center" });
        first?.focus({ preventScroll: true });
      });
      return;
    }
    setSavingProfile(true);
    setFields({});
    const profile = isOwner
      ? {
          shopName: business.shopName.trim(),
          slug: business.slug.trim() || slugify(business.shopName),
          category: business.category,
          district: business.district.trim(),
          city: business.city.trim(),
          description: blank(business.description),
          facebookUrl: blank(business.facebookUrl),
          instagramUrl: blank(business.instagramUrl),
          whatsappUrl: blank(business.whatsappUrl),
          websiteUrl: blank(business.websiteUrl),
          runningSince: blank(business.runningSince),
          monthlyOrdersRange: blank(business.monthlyOrdersRange),
          monthlySalesMinBdt: business.monthlySalesMin ? Number(business.monthlySalesMin) : undefined,
          monthlySalesMaxBdt: business.monthlySalesMax ? Number(business.monthlySalesMax) : undefined,
          growthStory: blank(business.growthStory),
        }
      : {
          minLendBdt: Number(investor.minLendBdt),
          maxLendBdt: Number(investor.maxLendBdt),
          preferredCategories: investor.preferredCategories,
          district: blank(investor.district),
          city: blank(investor.city),
          bio: blank(investor.bio),
        };
    const result = await api.patch("/me", { profile });
    setSavingProfile(false);
    if (!result.ok) {
      // Profile field errors are nested under "profile" by the API.
      const nested = Object.fromEntries(Object.entries(result.fields).map(([key, value]) => [key.replace(/^profile\./, ""), value]));
      setFields(nested);
      setProfileError(result.code === "VALIDATION_ERROR" ? t("fixFields") : result.error);
      return;
    }
    clearOnboardingDraft();
    setProfileSaved(true);
    router.refresh();
  }

  // ---------- Profile photo ----------
  const [avatar, setAvatar] = useState(user.avatar);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  // A returning member, or one who chose a blank photo, has finished this step.
  const [photoDone, setPhotoDone] = useState(Boolean(user.avatar) || user.hasProfile);
  async function changeAvatar(file: File | undefined) {
    if (!file) return;
    setAvatarBusy(true);
    setAvatarError(null);
    const uploaded = await uploadFile(file, "AVATAR");
    if (!uploaded.ok) {
      setAvatarBusy(false);
      return setAvatarError(uploaded.error);
    }
    const saved = await api.patch("/me", { image: uploaded.data.url });
    setAvatarBusy(false);
    if (!saved.ok) return setAvatarError(saved.error);
    setAvatar(uploaded.data.url);
    setPhotoDone(true);
    router.refresh();
  }
  async function useBlankPhoto() {
    setAvatarError(null);
    if (avatar) {
      setAvatarBusy(true);
      const saved = await api.patch("/me", { image: null });
      setAvatarBusy(false);
      if (!saved.ok) return setAvatarError(saved.error);
      setAvatar("");
      router.refresh();
    }
    setPhotoDone(true);
  }

  // ---------- Cover photo (optional; needs a saved profile to attach to) ----------
  const [cover, setCover] = useState(typeof p.coverUrl === "string" ? p.coverUrl : "");
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const canSetCover = user.hasProfile || profileSaved;
  async function saveCover(url: string | null) {
    const saved = await api.patch("/me", { profile: { coverUrl: url } });
    if (!saved.ok) return saved.error;
    setCover(url ?? "");
    router.refresh();
    return null;
  }
  async function changeCover(file: File | undefined) {
    if (!file) return;
    setCoverBusy(true);
    setCoverError(null);
    const uploaded = await uploadFile(file, "COVER");
    const problem = uploaded.ok ? await saveCover(uploaded.data.url) : uploaded.error;
    setCoverBusy(false);
    if (problem) setCoverError(problem);
  }
  async function removeCover() {
    setCoverBusy(true);
    setCoverError(null);
    const problem = await saveCover(null);
    setCoverBusy(false);
    if (problem) setCoverError(problem);
  }

  // ---------- Account type (new accounts only, e.g. after Google sign-up) ----------
  const [roleBusy, setRoleBusy] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const canSwitchRole = !user.hasProfile && !verification;
  async function switchRole() {
    setRoleBusy(true);
    setRoleError(null);
    const result = await api.patch("/me/role", { role: isOwner ? "INVESTOR" : "OWNER" });
    setRoleBusy(false);
    if (!result.ok) return setRoleError(result.error);
    router.refresh();
  }

  // ---------- Verification ----------
  const [idDoc, setIdDoc] = useState<UploadedFile | null>(null);
  const [salesProofs, setSalesProofs] = useState<UploadedFile[]>([]);
  const [shopLink, setShopLink] = useState("");
  const [uploading, setUploading] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Verification | null>(null);
  const status = submitted?.status ?? verification?.status ?? null;
  const canSubmit = status === null || status === "REJECTED";

  async function addDocument(file: File | undefined, purpose: "ID_DOCUMENT" | "SALES_PROOF") {
    if (!file) return;
    setUploading(purpose);
    setVerifyError(null);
    const result = await uploadFile(file, purpose);
    setUploading(null);
    if (!result.ok) {
      setVerifyError(result.error);
      return;
    }
    if (purpose === "ID_DOCUMENT") setIdDoc(result.data);
    else setSalesProofs((current) => [...current, result.data].slice(0, 10));
  }

  async function submitVerification() {
    if (!idDoc) return setVerifyError(t("errNid"));
    if (isOwner && salesProofs.length === 0) return setVerifyError(t("errSalesProof"));
    setUploading("submit");
    setVerifyError(null);
    const result = await api.post<Verification>("/verifications", {
      type: isOwner ? "OWNER" : "INVESTOR",
      idDocumentUrl: idDoc.url,
      salesProofUrls: salesProofs.map((file) => file.url),
      shopLinks: shopLink.trim() ? [shopLink.trim()] : [],
    });
    setUploading(null);
    if (!result.ok) {
      setVerifyError(result.error);
      return;
    }
    setSubmitted(result.data);
    router.refresh();
  }

  const fileInput = (label: string, purpose: "ID_DOCUMENT" | "SALES_PROOF", done: boolean) => (
    <label className={`flex cursor-pointer items-center gap-space-sm rounded-xl border border-dashed px-space-md py-3 text-body-sm transition-colors ${done ? "border-success bg-success-container/40 text-success" : "border-outline-variant text-on-surface-variant hover:border-primary hover:text-primary"}`}>
      {uploading === purpose ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : done ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <FileUp className="h-4 w-4" aria-hidden />}
      <span className="flex-1">{label}</span>
      <span className="text-label-sm text-outline">{t("fileTypes")}</span>
      <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only" onChange={(event) => addDocument(event.target.files?.[0], purpose)} disabled={uploading !== null} />
    </label>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-space-lg">
      <div>
        <p className="text-label-sm font-bold uppercase tracking-wider text-primary">{t("eyebrow")}</p>
        <h1 className="mt-1 text-headline-lg text-on-surface">{t(`title.${who}`)}</h1>
        <p className="mt-1 text-body-md text-on-surface-variant">
          {t(`intro.${who}`)}
        </p>
      </div>

      {canSwitchRole && (
        <div className="flex flex-wrap items-center justify-between gap-space-sm rounded-2xl border border-outline-variant bg-surface-container-low px-space-md py-space-sm">
          <p className="text-body-sm text-on-surface-variant">
            {t.rich(`joiningAs.${who}`, { b: (chunks) => <strong>{chunks}</strong> })}
          </p>
          <Button variant="ghost" size="sm" onClick={switchRole} disabled={roleBusy}>
            {roleBusy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <ArrowLeftRight className="h-4 w-4" aria-hidden />} {t(`switchTo.${who}`)}
          </Button>
          {roleError && <p role="alert" className="w-full text-body-sm text-error">{roleError}</p>}
        </div>
      )}

      {/* Step 1: profile photo */}
      <section className="rounded-2xl bg-surface-container-lowest p-space-lg card-shadow">
        <div className="flex items-center justify-between gap-space-md">
          <h2 className="text-headline-sm text-on-surface">{t("step1")}</h2>
          {photoDone && <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {t("done")}</Badge>}
        </div>
        <p className="mt-1 text-body-sm text-on-surface-variant">
          {t(`photoText.${who}`)}
        </p>
        {avatarError && <div className="mt-space-md"><FormAlert>{avatarError}</FormAlert></div>}
        <div className="mt-space-md flex flex-col items-start gap-space-md sm:flex-row sm:items-center">
          <Avatar src={avatar} alt={user.name} name={user.name} size="xl" />
          <div className="flex flex-wrap gap-space-sm">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-space-md py-2.5 text-label-md font-semibold text-on-primary transition-colors hover:bg-primary/90">
              {avatarBusy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <ImageUp className="h-4 w-4" aria-hidden />} {avatar ? t("changePhoto") : t("uploadPhoto")}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => changeAvatar(event.target.files?.[0])} disabled={avatarBusy} />
            </label>
            {(!photoDone || avatar) && (
              <Button variant="outline" onClick={useBlankPhoto} disabled={avatarBusy}>
                <UserRound className="h-4 w-4" aria-hidden /> {avatar ? t("removePhoto") : t("blankPhoto")}
              </Button>
            )}
          </div>
        </div>
        <p className="mt-space-sm text-label-sm text-outline">{t("photoHint")}</p>

        <div className="mt-space-lg border-t border-surface-container-high pt-space-md">
          <h3 className="text-label-md font-bold text-on-surface">{t("cover")} <span className="font-normal text-outline">{t("optional")}</span></h3>
          <p className="mt-1 text-body-sm text-on-surface-variant">
            {t(`coverText.${who}`)}
          </p>
          {coverError && <div className="mt-space-sm"><FormAlert>{coverError}</FormAlert></div>}
          <div className="mt-space-sm h-28 w-full overflow-hidden rounded-xl bg-gradient-to-r from-primary-fixed via-surface-container-high to-secondary-fixed sm:h-36">
            {/* eslint-disable-next-line @next/next/no-img-element -- user-uploaded file served by our API */}
            {cover && <img src={cover} alt={t("coverAlt")} className="h-full w-full object-cover" />}
          </div>
          {canSetCover ? (
            <div className="mt-space-sm flex flex-wrap gap-space-sm">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-outline-variant px-space-md py-2 text-label-md font-semibold text-primary transition-colors hover:bg-primary-fixed">
                {coverBusy ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : <ImageUp className="h-4 w-4" aria-hidden />} {cover ? t("changeCover") : t("uploadCover")}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => changeCover(event.target.files?.[0])} disabled={coverBusy} />
              </label>
              {cover && (
                <Button variant="ghost" onClick={removeCover} disabled={coverBusy}>
                  <ImageMinus className="h-4 w-4" aria-hidden /> {t("removeCover")}
                </Button>
              )}
            </div>
          ) : (
            <p className="mt-space-sm text-body-sm text-outline">{t(`coverFirst.${who}`)}</p>
          )}
        </div>
      </section>

      {/* Step 2: profile */}
      <section className="rounded-2xl bg-surface-container-lowest p-space-lg card-shadow">
        <div className="flex items-center justify-between gap-space-md">
          <h2 className="text-headline-sm text-on-surface">{t(`step2.${who}`)}</h2>
          {profileSaved && <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> {t("saved")}</Badge>}
        </div>
        {profileError && <div className="mt-space-md"><FormAlert>{profileError}</FormAlert></div>}
        {isOwner ? (
          <div className="mt-space-md grid gap-space-md sm:grid-cols-2">
            <FormField label={t("shopName")} value={business.shopName} maxLength={200} onChange={(e) => setBusiness({ ...business, shopName: e.target.value, slug: profileSaved ? business.slug : slugify(e.target.value) })} error={fieldError(fields, "shopName")} />
            <FormField label={t("profileAddress")} hint={`smeconnect/${business.slug || t("yourShop")}`} value={business.slug} maxLength={60} onChange={(e) => setBusiness({ ...business, slug: slugify(e.target.value) })} error={fieldError(fields, "slug")} />
            <label className="block">
              <span className="mb-1.5 block text-label-md font-semibold text-on-surface">{t("category")}</span>
              <select value={business.category} onChange={(e) => setBusiness({ ...business, category: e.target.value })} className="h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-space-md text-body-md text-on-surface focus:border-primary focus:outline-none">
                {CATEGORIES.map((category) => <option key={category} value={category}>{catLabel(category)}</option>)}
              </select>
            </label>
            <FormField label={t("facebook")} placeholder="https://facebook.com/yourshop" value={business.facebookUrl} onChange={(e) => setBusiness({ ...business, facebookUrl: e.target.value })} error={fieldError(fields, "facebookUrl")} />
            <FormField label={t("district")} placeholder={t("districtPlaceholder")} value={business.district} maxLength={200} onChange={(e) => setBusiness({ ...business, district: e.target.value })} error={fieldError(fields, "district")} />
            <FormField label={t("city")} placeholder={t("cityPlaceholder")} value={business.city} maxLength={200} onChange={(e) => setBusiness({ ...business, city: e.target.value })} error={fieldError(fields, "city")} />
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-label-md font-semibold text-on-surface">{t("about")}</span>
              <textarea rows={3} maxLength={5000} value={business.description} onChange={(e) => setBusiness({ ...business, description: e.target.value })} className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-space-md py-3 text-body-md text-on-surface focus:border-primary focus:outline-none" />
            </label>
            <div className="sm:col-span-2 border-t border-surface-container-high pt-space-md">
              <p className="text-label-md font-bold text-on-surface">{t("salesTitle")}</p>
              <p className="text-body-sm text-on-surface-variant">{t("salesText")}</p>
            </div>
            <FormField label={t("salesMin")} type="number" inputMode="numeric" placeholder={t("salesMinPlaceholder")} value={business.monthlySalesMin} onChange={(e) => setBusiness({ ...business, monthlySalesMin: e.target.value })} error={fieldError(fields, "monthlySalesMin") ?? fieldError(fields, "monthlySalesMinBdt")} />
            <FormField label={t("salesMax")} type="number" inputMode="numeric" placeholder={t("salesMaxPlaceholder")} value={business.monthlySalesMax} onChange={(e) => setBusiness({ ...business, monthlySalesMax: e.target.value })} error={fieldError(fields, "monthlySalesMax") ?? fieldError(fields, "monthlySalesMaxBdt")} />
            <label className="block">
              <span className="mb-1.5 block text-label-md font-semibold text-on-surface">{t("orders")}</span>
              <select value={business.monthlyOrdersRange} onChange={(e) => setBusiness({ ...business, monthlyOrdersRange: e.target.value })} className="h-12 w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-space-md text-body-md text-on-surface focus:border-primary focus:outline-none">
                <option value="">{t("chooseRange")}</option>
                {ORDER_RANGES.map((range, index) => <option key={range} value={range}>{t(`orderRanges.r${index}`)}</option>)}
              </select>
            </label>
            <FormField label={t("runningSince")} type="date" max={new Date().toISOString().slice(0, 10)} value={business.runningSince} onChange={(e) => setBusiness({ ...business, runningSince: e.target.value })} error={fieldError(fields, "runningSince")} />
            <FormField label={t("instagram")} placeholder="https://instagram.com/yourshop" value={business.instagramUrl} onChange={(e) => setBusiness({ ...business, instagramUrl: e.target.value })} error={fieldError(fields, "instagramUrl")} />
            <FormField label={t("whatsapp")} placeholder="https://wa.me/8801XXXXXXXXX" value={business.whatsappUrl} onChange={(e) => setBusiness({ ...business, whatsappUrl: e.target.value })} error={fieldError(fields, "whatsappUrl")} />
            <FormField label={t("website")} placeholder="https://yourshop.com" value={business.websiteUrl} onChange={(e) => setBusiness({ ...business, websiteUrl: e.target.value })} error={fieldError(fields, "websiteUrl")} className="sm:col-span-2" />
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-label-md font-semibold text-on-surface">{t("growth")}</span>
              <textarea rows={3} maxLength={5000} value={business.growthStory} onChange={(e) => setBusiness({ ...business, growthStory: e.target.value })} placeholder={t("growthPlaceholder")} className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-space-md py-3 text-body-md text-on-surface focus:border-primary focus:outline-none" />
            </label>
          </div>
        ) : (
          <div className="mt-space-md grid gap-space-md sm:grid-cols-2">
            <FormField label={t("minOffer")} type="number" value={investor.minLendBdt} onChange={(e) => setInvestor({ ...investor, minLendBdt: e.target.value })} error={fieldError(fields, "minLendBdt")} />
            <FormField label={t("maxOffer")} type="number" value={investor.maxLendBdt} onChange={(e) => setInvestor({ ...investor, maxLendBdt: e.target.value })} error={fieldError(fields, "maxLendBdt")} />
            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-label-md font-semibold text-on-surface">{t("likedCategories")}</span>
              <div className="flex flex-wrap gap-space-sm">
                {CATEGORIES.map((category) => {
                  const on = investor.preferredCategories.includes(category);
                  return (
                    <button key={category} type="button" aria-pressed={on} onClick={() => setInvestor({ ...investor, preferredCategories: on ? investor.preferredCategories.filter((c) => c !== category) : [...investor.preferredCategories, category] })} className={`rounded-full border px-space-md py-1.5 text-label-md transition-all active:scale-95 ${on ? "border-primary bg-primary-fixed font-bold text-primary" : "border-outline-variant text-on-surface-variant hover:border-primary"}`}>
                      {catLabel(category)}
                    </button>
                  );
                })}
              </div>
            </div>
            <FormField label={t("districtOptional")} value={investor.district} onChange={(e) => setInvestor({ ...investor, district: e.target.value })} />
            <FormField label={t("cityOptional")} value={investor.city} onChange={(e) => setInvestor({ ...investor, city: e.target.value })} />
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-label-md font-semibold text-on-surface">{t("aboutYou")}</span>
              <textarea rows={3} maxLength={5000} value={investor.bio} onChange={(e) => setInvestor({ ...investor, bio: e.target.value })} className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-space-md py-3 text-body-md text-on-surface focus:border-primary focus:outline-none" />
            </label>
          </div>
        )}
        <div className="mt-space-md flex justify-end">
          <Button variant="secondary" onClick={saveProfile} disabled={savingProfile}>
            {savingProfile && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />} {profileSaved ? t("saveChanges") : t("saveProfile")}
          </Button>
        </div>
      </section>

      {/* Step 3: verification */}
      <section className="rounded-2xl bg-surface-container-lowest p-space-lg card-shadow">
        <div className="flex items-center justify-between gap-space-md">
          <h2 className="text-headline-sm text-on-surface">{t("step3")}</h2>
          {status === "APPROVED" && <Badge tone="success"><BadgeCheck className="h-3.5 w-3.5" aria-hidden /> {t("verified")}</Badge>}
          {status === "PENDING" && <Badge tone="warning"><Hourglass className="h-3.5 w-3.5" aria-hidden /> {t("inReview")}</Badge>}
          {status === "REJECTED" && <Badge tone="error"><XCircle className="h-3.5 w-3.5" aria-hidden /> {t("needsChanges")}</Badge>}
        </div>
        {status === "APPROVED" && <p className="mt-space-sm flex items-center gap-space-sm text-body-md text-on-surface-variant"><ShieldCheck className="h-5 w-5 text-success" aria-hidden /> {t(`youreVerified.${who}`)}</p>}
        {status === "PENDING" && <p className="mt-space-sm text-body-md text-on-surface-variant">{t("reviewing")}</p>}
        {status === "REJECTED" && verification?.reviewNote && (
          <div className="mt-space-sm"><FormAlert><ShieldAlert className="mr-1 inline h-4 w-4" aria-hidden /> {verification.reviewNote}</FormAlert></div>
        )}
        {canSubmit && (
          <div className="mt-space-md space-y-space-sm">
            {!profileSaved && <FormAlert tone="info">{t("saveFirst")}</FormAlert>}
            {verifyError && <FormAlert>{verifyError}</FormAlert>}
            {fileInput(idDoc ? t("nidUploaded") : t("uploadNid"), "ID_DOCUMENT", Boolean(idDoc))}
            {isOwner && fileInput(salesProofs.length ? t("proofsUploaded", { count: salesProofs.length }) : t("uploadProof"), "SALES_PROOF", salesProofs.length > 0)}
            {isOwner && <FormField label={t("shopLink")} placeholder="https://facebook.com/yourshop" value={shopLink} onChange={(e) => setShopLink(e.target.value)} />}
            <p className="text-body-sm text-outline">{t("docsPrivate")}</p>
            <div className="flex justify-end">
              <Button variant="secondary" onClick={submitVerification} disabled={!profileSaved || uploading !== null}>
                {uploading === "submit" && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />} {t("submit")}
              </Button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
