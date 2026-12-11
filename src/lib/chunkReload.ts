// After a deploy, a tab opened earlier still references the old hashed chunks, which no longer exist.
// A failed dynamic import then means "this page is stale": reload once to pick up the new build.
// A timestamp in sessionStorage stops a reload loop when the failure has another cause (offline, real 404).
const KEY = 'bytedesk-chunk-reload-at';
const COOLDOWN_MS = 60_000;
const CHUNK_ERROR = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError|Loading chunk [\w-]+ failed/i;

export function isChunkLoadError(error: unknown): boolean {
 const text = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '');
 return CHUNK_ERROR.test(text);
}

/** Reloads the page once for a stale-chunk error. Returns true when a reload was started. */
export function reloadForStaleChunk(error: unknown, storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = globalThis.sessionStorage, reload: () => void = () => location.reload(), now = Date.now()): boolean {
 if (!isChunkLoadError(error)) return false;
 try {
  const last = Number(storage?.getItem(KEY) ?? 0);
  if (last && now - last < COOLDOWN_MS) return false;
  storage?.setItem(KEY, String(now));
 } catch {}
 reload();
 return true;
}

/** Wraps a dynamic import: on a stale-chunk failure the page reloads instead of showing a fallback. */
export async function importFresh<T>(load: () => Promise<T>): Promise<T> {
 try {
  return await load();
 } catch (error) {
  if (reloadForStaleChunk(error)) return new Promise<T>(() => {});
  throw error;
 }
}

let installed = false;
/** Vite fires this when preloading a chunk's dependencies fails; handle it the same way. */
export function installChunkReloadHandler() {
 if (installed || typeof window === 'undefined') return;
 installed = true;
 window.addEventListener('vite:preloadError', event => {
  const payload = (event as Event & { payload?: unknown }).payload;
  if (reloadForStaleChunk(payload ?? new Error('Unable to preload CSS'))) event.preventDefault();
 });
}
