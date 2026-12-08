// What to tell a visitor when sign-up or sign-in fails. A dropped connection or a server that is
// down arrives as "Failed to fetch", "Load failed" (iPhone) or even "{}", which means nothing to them.
export const OFFLINE = "We can't reach the server right now. Check your connection and try again in a few minutes.";

export function friendlyError(x, fallback) {
  const message = x?.message || '';
  const unreachable = x?.name === 'AuthRetryableFetchError' || x?.status >= 500
    || message === '{}' || /failed to fetch|load failed|networkerror|network request failed/i.test(message);
  return unreachable ? OFFLINE : message || fallback;
}
