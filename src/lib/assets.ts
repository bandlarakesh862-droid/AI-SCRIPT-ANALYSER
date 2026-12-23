/**
 * Resolves app-relative asset paths (e.g. "/src/assets/images/...") against
 * Vite's configured BASE_URL so images work both at "/" (AI Studio / Node)
 * and under subpaths like "/AI-SCRIPT-ANALYSER/" (GitHub Pages).
 */
export function resolveAssetUrl(src?: string): string {
  if (!src) return '';
  if (/^(https?:|data:|blob:)/i.test(src)) {
    return src;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '/');
  const cleaned = src.replace(/^\/+/, '');
  return `${base}${cleaned}`;
}
