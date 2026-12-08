import { type Locale, translate } from "@/server/i18n";

export interface PhoneOtpEmailInput {
  otp: string;
  phone: string;
  expiresInSeconds: number;
  locale?: Locale;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

/** Local dev delivery uses email (Mailpit) until an SMS provider is added. */
export function renderPhoneOtpEmail({
  otp,
  phone,
  expiresInSeconds,
  locale = "en",
}: PhoneOtpEmailInput) {
  const minutes = Math.ceil(expiresInSeconds / 60);
  const t = (text: string) => translate(text, locale);
  const ignore = t("If you did not request this, you can ignore this email.");

  return {
    subject: t("Your SME Connect phone verification code"),
    text: [
      t(`Your SME Connect phone verification code is ${otp}.`),
      t(`It expires in ${minutes} minutes and is for ${phone}.`),
      ignore,
    ].join("\n"),
    html: [
      `<p>${t(`Your SME Connect phone verification code is <strong>${otp}</strong>.`)}</p>`,
      `<p>${t(`It expires in ${minutes} minutes and is for ${escapeHtml(phone)}.`)}</p>`,
      `<p>${ignore}</p>`,
    ].join(""),
  };
}
