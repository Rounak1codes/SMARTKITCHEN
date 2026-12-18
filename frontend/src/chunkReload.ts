// Recovery for pages whose code fails to download.
//
// Each page is a separate JS file. If one can't be fetched (a tab left open
// across a deploy that removed the old files, a dropped connection, or a stale
// dev server) React has nothing to render. Reloading fetches the current
// index.html and its current files, which fixes it in almost every case.

const KEY = 'forkcast:chunk-reload-at';
// One automatic reload per 30 seconds, so a file that is really missing shows
// the "Reload page" message instead of reloading forever.
const WINDOW_MS = 30_000;

export function isChunkLoadError(error: unknown): boolean {
  const err = error as { name?: string; message?: string } | null;
  const message = String(err?.message ?? error ?? '');
  return (
    err?.name === 'ChunkLoadError' ||
    /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i.test(message)
  );
}

/** Reloads the page unless it already did so recently. Returns true if a reload started. */
export function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < WINDOW_MS) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Without storage there is no way to tell a first attempt from a loop, so don't auto-reload.
    return false;
  }
  window.location.reload();
  return true;
}
