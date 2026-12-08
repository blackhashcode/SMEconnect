import type { core } from "zod";
import bn from "./catalogs/bn";
import fr from "./catalogs/fr";
import ja from "./catalogs/ja";
import type { Locale } from "./locale";

type Compiled = { exact: Map<string, string>; patterns: { regex: RegExp; to: string }[] };

const SPECIAL = new Set([..."\\^$.*+?()[]{}|/"]);
const escape = (text: string) => [...text].map((ch) => (SPECIAL.has(ch) ? `\\${ch}` : ch)).join("");

function compile(catalog: Record<string, string>): Compiled {
  const exact = new Map<string, string>();
  const patterns: Compiled["patterns"] = [];
  for (const [from, to] of Object.entries(catalog)) {
    if (/\{\d+\}/.test(from)) {
      // "{0}" placeholders match any run of text (names, amounts, notes).
      // Split on the placeholders first so only the literal parts get escaped.
      const seen = new Set<string>();
      const source = from
        .split(/(\{\d+\})/)
        .map((part) => {
          const slot = /^\{(\d+)\}$/.exec(part);
          if (!slot) return escape(part);
          if (seen.has(slot[1])) return `\\k<p${slot[1]}>`;
          seen.add(slot[1]);
          return `(?<p${slot[1]}>.+?)`;
        })
        .join("");
      patterns.push({ regex: new RegExp(`^${source}$`, "s"), to });
    } else {
      exact.set(from, to);
    }
  }
  return { exact, patterns };
}

const CATALOGS: Partial<Record<Locale, Compiled>> = { bn: compile(bn), ja: compile(ja), fr: compile(fr) };

/** Translates one English API message; unknown text comes back unchanged. */
export function translate(text: string, locale: Locale): string {
  const catalog = CATALOGS[locale];
  if (!catalog || !text) return text;
  const hit = catalog.exact.get(text);
  if (hit !== undefined) return hit;
  for (const { regex, to } of catalog.patterns) {
    const match = regex.exec(text);
    if (match) {
      // Filled-in values that are themselves catalog words (statuses, verbs)
      // are translated too; names and amounts pass through as they are.
      return to.replace(/\{(\d+)\}/g, (_, n: string) => {
        const value = match.groups?.[`p${n}`] ?? "";
        return catalog.exact.get(value) ?? value;
      });
    }
  }
  return text;
}

/** Plain-English text for one Zod issue, worded for members rather than developers. */
export function issueText(issue: core.$ZodIssue): string {
  switch (issue.code) {
    case "too_small":
      if (issue.origin === "string") return `Must be at least ${issue.minimum} characters`;
      if (issue.origin === "array" || issue.origin === "set") return `Choose at least ${issue.minimum}`;
      return `Must be at least ${issue.minimum}`;
    case "too_big":
      if (issue.origin === "string") return `Must be at most ${issue.maximum} characters`;
      if (issue.origin === "array" || issue.origin === "set") return `Choose at most ${issue.maximum}`;
      return `Must be at most ${issue.maximum}`;
    case "invalid_type":
      return issue.input === undefined || issue.input === null ? "This field is required" : "Invalid value";
    case "invalid_format":
      if (issue.format === "email") return "Enter a valid email address";
      if (issue.format === "url") return "Enter a valid link";
      return "Invalid format";
    case "invalid_value":
      return "Choose one of the allowed options";
    default:
      return issue.message;
  }
}

/** Field errors in the same shape as Zod's `flatten()`, translated. */
export function zodDetails(issues: readonly core.$ZodIssue[], locale: Locale) {
  const formErrors: string[] = [];
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const text = translate(issueText(issue), locale);
    const key = issue.path[0];
    if (key === undefined) formErrors.push(text);
    else (fieldErrors[String(key)] ??= []).push(text);
  }
  return { formErrors, fieldErrors };
}

/** Translates the strings inside flatten-shaped error details; other details pass through. */
export function translateDetails(details: unknown, locale: Locale): unknown {
  if (locale === "en" || typeof details !== "object" || details === null) return details;
  const value = details as { formErrors?: unknown; fieldErrors?: unknown };
  if (!Array.isArray(value.formErrors) && (typeof value.fieldErrors !== "object" || value.fieldErrors === null)) return details;
  const tr = (list: unknown) => (Array.isArray(list) ? list.map((item) => (typeof item === "string" ? translate(item, locale) : item)) : list);
  return {
    ...value,
    ...(Array.isArray(value.formErrors) ? { formErrors: tr(value.formErrors) } : {}),
    ...(value.fieldErrors && typeof value.fieldErrors === "object"
      ? { fieldErrors: Object.fromEntries(Object.entries(value.fieldErrors as Record<string, unknown>).map(([k, v]) => [k, tr(v)])) }
      : {}),
  };
}
