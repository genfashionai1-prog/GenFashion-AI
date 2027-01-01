export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\\\u0000-\u001f\u007f]/.test(value)) return null;
  try {
    const url = new URL(value, "https://local.invalid");
    if (url.origin !== "https://local.invalid" || url.pathname.startsWith("//") || /%2f|%5c/i.test(url.pathname) ||
      ["/signin", "/signup"].includes(url.pathname.replace(/\/$/, ""))) return null;
    return url.pathname + url.search + url.hash;
  } catch { return null; }
}
