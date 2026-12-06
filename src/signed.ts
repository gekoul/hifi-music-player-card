// Home Assistant signed paths (`?authSig=<JWT>`), as JellyHA hands out for its streams.
// A signed address stops working when it expires (JellyHA: 24 h) or when Home Assistant restarts.

/** The expiry of a signed address in ms since the epoch, read from its token; undefined when it has none. */
export function sigExp(url: string | undefined): number | undefined {
  const m = url ? /[?&]authSig=([^&#]+)/.exec(url) : null;
  const part = m ? decodeURIComponent(m[1]).split('.')[1] : undefined;
  if (!part) return undefined;
  try {
    const b = part.replace(/-/g, '+').replace(/_/g, '/');
    const j = JSON.parse(atob(b + '='.repeat((4 - (b.length % 4)) % 4)));
    return typeof j.exp === 'number' ? j.exp * 1000 : undefined;
  } catch { return undefined; }
}

/** Ask for a fresh address when it expires within this margin. */
export const FRESH_MARGIN = 5 * 60_000;

/**
 * Whether an address must be fetched again before it is played: it expires within `margin`,
 * or it was fetched (`at`) before the last reconnect to Home Assistant (`since`, 0 = none),
 * which is when a restart makes the old signatures invalid.
 */
export function needsFresh(url: string | undefined, at: number | undefined, since: number, now = Date.now(), margin = FRESH_MARGIN): boolean {
  if (!url) return false;
  const exp = sigExp(url);
  if (exp !== undefined && exp - now < margin) return true;
  return since > 0 && (at ?? 0) < since;
}
