/** `key` is a message key in the "nav" namespace of messages/<locale>.json. */
export type NavItem = { key: string; href: string; badge?: number };

export const publicNav: NavItem[] = [
  { key: "howItWorks", href: "/#how-it-works" },
  { key: "forBusinesses", href: "/#for-businesses" },
  { key: "forInvestors", href: "/#for-investors" },
  { key: "trust", href: "/#trust" },
];

/** Each member's own dashboard. */
export const hubFor = (role: string) =>
  role === "business"
    ? { key: "businessHub", href: "/business-dashboard" }
    : role === "admin"
      ? { key: "admin", href: "/admin" }
      : { key: "investorHub", href: "/investor-dashboard" };

/** Primary sections in the desktop header pill. Messages and notifications live in the icon cluster. */
export const appNavFor = (role: string): NavItem[] => [{ key: "feed", href: "/feed" }, { key: "explore", href: "/explore" }, hubFor(role)];

export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
