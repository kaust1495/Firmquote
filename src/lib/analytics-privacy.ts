import { siteUrl } from '@/lib/site';
/**
 * What PostHog is allowed to see. Quote links (/q/<id>, /quotes/<id>) and invite codes work as keys,
 * and pages behind sign-in show client names and amounts, so nothing that is not a known public page
 * is ever sent with its real path. Query strings, hashes and full referrers are dropped.
 */
const publicExact = new Set(['/', '/how-it-works', '/compare', '/blog', '/templates', '/faq', '/support', '/privacy', '/terms', '/signin', '/tools']);
const publicPrefixes = ['/blog/', '/templates/', '/tools/', '/compare/'];

/** Returns the path if it is a known public page, otherwise a fixed placeholder. */
export function safePath(pathname: string): string {
  const path = (pathname.split(/[?#]/)[0] || '/').replace(/\/+$/, '') || '/';
  if (publicExact.has(path)) return path;
  if (publicPrefixes.some((p) => path.startsWith(p)) && /^[a-z0-9/_-]+$/.test(path)) return path;
  return '/app-page';
}

/** Host only: never a referrer path or query. */
export function safeReferrer(referrer: unknown): string {
  try { return referrer ? new URL(String(referrer)).host : ''; } catch { return ''; }
}



export const allowedEvents = new Set(['$pageview', 'quote_created', 'signup_completed']);

type Capture = { event: string; properties?: Record<string, unknown> } | null;

/**
 * before_send hook: drops every event that is not on the allowlist and rebuilds the properties from
 * scratch, so nothing the SDK adds on its own (full URL, referrer, element text) can leave the browser.
 */
export function scrubEvent(cr: Capture): Capture {
  if (!cr || !allowedEvents.has(cr.event)) return null;
  const p = cr.properties ?? {};
  const keep: Record<string, unknown> = {};
  for (const key of ['token', 'distinct_id', '$lib', '$lib_version', '$device_id', '$session_id', '$window_id', '$browser', '$os', '$device_type', '$screen_width', '$screen_height', '$viewport_width', '$viewport_height']) {
    if (key in p) keep[key] = p[key];
  }
  const path = safePath(String(p.$pathname ?? ''));
  keep.$pathname = path;
  keep.$current_url = `${siteUrl}${path}`;
  keep.$host = new URL(siteUrl).host;
  keep.$referring_domain = safeReferrer(p.$referrer);
  return { ...cr, properties: keep };
}
