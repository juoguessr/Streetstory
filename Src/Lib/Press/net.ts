export async function fetchWithTimeout(url: string, ms = 15000, init?: RequestInit) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status} — ${url}`);
    return res;
  } finally {
    clearTimeout(t);
  }
}

export async function fetchJson<T = unknown>(url: string, ms?: number): Promise<T> {
  const res = await fetchWithTimeout(url, ms);
  return (await res.json()) as T;
}

/** Resolve with the first image URL that actually loads in the browser. */
export function firstLoadingImage(urls: string[], ms = 7000): Promise<string> {
  return new Promise((resolve, reject) => {
    let i = 0;
    const tryNext = () => {
      const url = urls[i++];
      if (!url) return reject(new Error("Aucune image disponible"));
      const img = new Image();
      img.referrerPolicy = "no-referrer";
      // One outcome per attempt: clearing src after a timeout fires onerror, which must not skip the next URL.
      let settled = false;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (ok && img.naturalWidth >= 50) resolve(url);
        else tryNext();
      };
      const timer = setTimeout(() => {
        finish(false);
        img.src = "";
      }, ms);
      img.onload = () => finish(true);
      img.onerror = () => finish(false);
      img.src = url;
    };
    tryNext();
  });
}
