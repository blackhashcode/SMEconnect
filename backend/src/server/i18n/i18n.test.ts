import { describe, expect, it } from "vitest";
import { z } from "zod";
import { renderAuthOtpEmail } from "@/server/notifications/templates/auth-otp";
import { renderPhoneOtpEmail } from "@/server/notifications/templates/phone-otp";
import { renderRepaymentEmail } from "@/server/notifications/templates/repayment";
import bn from "./catalogs/bn";
import fr from "./catalogs/fr";
import ja from "./catalogs/ja";
import { isLocale, localeFromAcceptLanguage } from "./locale";
import { translate, translateDetails, zodDetails } from "./translate";

const slots = (text: string) => [...text.matchAll(/\{(\d+)\}/g)].map((m) => m[1]).sort();

describe("catalogs", () => {
  for (const [name, catalog] of Object.entries({ bn, ja, fr })) {
    it(`${name}: every translation keeps the same placeholders`, () => {
      for (const [from, to] of Object.entries(catalog)) {
        expect(to.trim(), from).not.toBe("");
        expect(slots(to), from).toEqual([...new Set(slots(from))]);
      }
    });
  }
});

describe("translate", () => {
  it("returns English unchanged", () => {
    expect(translate("Resource not found", "en")).toBe("Resource not found");
  });

  it("returns unknown text unchanged", () => {
    expect(translate("Some message nobody translated", "bn")).toBe("Some message nobody translated");
  });

  it("translates exact messages and fills placeholders", () => {
    const exact = Object.entries(bn).find(([from]) => !/\{\d+\}/.test(from));
    if (exact) expect(translate(exact[0], "bn")).toBe(exact[1]);

    const pattern = Object.entries(bn).find(([from]) => /\{0\}/.test(from) && !/\{1\}/.test(from));
    if (pattern) {
      const sample = pattern[0].replace("{0}", "Rahim & Co. (Dhaka)");
      expect(translate(sample, "bn")).toBe(pattern[1].replace("{0}", "Rahim & Co. (Dhaka)"));
    }
  });
});

describe("emails", () => {
  it("renders the sign-in code email in the requested language", () => {
    const email = renderAuthOtpEmail({ otp: "123456", purpose: "sign-in", locale: "ja" });
    expect(email.subject).toBe(ja["Your SME Connect sign-in code"]);
    expect(email.html).toContain('<html lang="ja">');
    expect(email.text).toContain(ja["Use the code below to finish signing in to SME Connect."]);
    expect(email.text).toContain("123456");
    expect(email.text).not.toContain("It expires in");
  });

  it("keeps English when no language is given", () => {
    expect(renderAuthOtpEmail({ otp: "123456", purpose: "sign-in" }).subject).toBe("Your SME Connect sign-in code");
  });

  it("renders repayment reminders in the recipient's language", () => {
    const email = renderRepaymentEmail("DUE", {
      loanId: "loan_1",
      repaymentId: "rep_1",
      installmentNo: 2,
      amountBdt: 12500,
      dueDate: "2026-12-10",
      recipientRole: "OWNER",
      locale: "bn",
    });
    expect(email.subject).toBe(bn["Repayment due in 2 days"]);
    expect(email.text).toContain(`${bn.Installment}: 2`);
    expect(email.text).toContain("৳12,500");
  });

  it("renders the phone code email in the requested language", () => {
    const email = renderPhoneOtpEmail({ otp: "654321", phone: "+8801700000000", expiresInSeconds: 600, locale: "bn" });
    expect(email.subject).toBe(bn["Your SME Connect phone verification code"]);
    expect(email.html).toContain("<strong>654321</strong>");
    expect(email.text).toContain("+8801700000000");
  });
});

describe("locale detection", () => {
  it("recognises supported locales only", () => {
    expect(isLocale("bn")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("picks the best supported Accept-Language entry", () => {
    expect(localeFromAcceptLanguage("de-DE,de;q=0.9,ja;q=0.8,en;q=0.5")).toBe("ja");
    expect(localeFromAcceptLanguage("fr-CA")).toBe("fr");
    expect(localeFromAcceptLanguage("bn;q=0, en;q=0.4")).toBe("en");
    expect(localeFromAcceptLanguage("de")).toBeNull();
    expect(localeFromAcceptLanguage(null)).toBeNull();
  });
});

describe("validation details", () => {
  const schema = z.object({ name: z.string().min(2), email: z.email(), tags: z.array(z.string()).min(1) });

  it("gives member-friendly field errors in flatten shape", () => {
    const result = schema.safeParse({ name: "a", email: "nope", tags: [] });
    expect(result.success).toBe(false);
    const details = zodDetails(result.error!.issues, "en");
    expect(details.formErrors).toEqual([]);
    expect(details.fieldErrors).toEqual({
      name: ["Must be at least 2 characters"],
      email: ["Enter a valid email address"],
      tags: ["Choose at least 1"],
    });
  });

  it("reports missing fields as required", () => {
    const result = schema.safeParse({});
    expect(zodDetails(result.error!.issues, "en").fieldErrors.name).toEqual(["This field is required"]);
  });

  it("leaves non-flatten details alone", () => {
    const details = { retryAfterSeconds: 30 };
    expect(translateDetails(details, "bn")).toBe(details);
  });
});
