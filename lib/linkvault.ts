const RESERVED_SLUGS = new Set([
  "api", "dashboard", "site", "signin-with-chatgpt", "signout-with-chatgpt",
  "callback", "admin", "account", "help", "support", "assets", "favicon",
  "robots", "sitemap", "www", "mail",
]);

export function cleanSlug(value: unknown) {
  return String(value ?? "").trim().toLowerCase();
}

export function validSlug(slug: string) {
  return /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/.test(slug) && !RESERVED_SLUGS.has(slug);
}

export function validHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

export async function sha256(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function optionalPositiveInt(value: unknown) {
  if (value === "" || value === null || value === undefined) return null;
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

export function optionalDate(value: unknown) {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}
