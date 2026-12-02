const SUPPORTED_LOCALES = new Set(["ar", "fr", "en"]);

export function safeAuthRedirect(candidate, locale) {
  const fallbackLocale = SUPPORTED_LOCALES.has(locale) ? locale : "ar";
  const fallback = `/${fallbackLocale}`;
  if (typeof candidate !== "string" || !candidate.startsWith("/") || candidate.startsWith("//") || candidate.includes("\\\\") || /[\\u0000-\\u001f]/.test(candidate)) return fallback;
  try {
    const url = new URL(candidate, "https://jibli.invalid");
    if (url.origin !== "https://jibli.invalid") return fallback;
    if (url.pathname !== fallback && !url.pathname.startsWith(fallback + "/")) return fallback;
    return url.pathname + url.search + url.hash;
  } catch {
    return fallback;
  }
}
