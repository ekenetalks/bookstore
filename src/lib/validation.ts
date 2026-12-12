const ALLOWED_CHECKOUT_HOSTS = new Set([
  "selar.co",
  "www.selar.co",
  "selar.com",
  "www.selar.com",
  "amzn.to",
  "www.amzn.to",
]);

/**
 * Validates that a checkout URL uses HTTPS and points to an approved
 * Selar (`selar.co`, `selar.com`) or Amazon (`amazon.*`, `amzn.to`) domain.
 */
export function isValidBookCheckoutUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();

    if (ALLOWED_CHECKOUT_HOSTS.has(hostname)) {
      return true;
    }

    // Match regional Amazon storefronts such as amazon.com, amazon.co.uk, amazon.de, etc.
    if (hostname === "amazon.com" || /^([a-z0-9-]+\.)?amazon\.[a-z]{2,}(\.[a-z]{2,})?$/.test(hostname)) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

/**
 * Normalizes a book title or custom slug into a URL-safe kebab-case slug.
 */
export function slugifyTitle(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

/**
 * Appends `?quickcheckout=1` (or `&quickcheckout=1` when query params exist)
 * to Selar URLs so Nigerian bank transfers and card flows open reliably.
 */
export function buildSelarQuickCheckoutUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    parsed.searchParams.set("quickcheckout", "1");
    return parsed.toString();
  } catch {
    return trimmed.includes("?")
      ? `${trimmed}&quickcheckout=1`
      : `${trimmed}?quickcheckout=1`;
  }
}