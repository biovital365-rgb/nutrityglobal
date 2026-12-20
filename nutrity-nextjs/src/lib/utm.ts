const UTM_STORAGE_KEY = 'nutrity_utm_params';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

export function captureUtmParams(): void {
  if (typeof window === 'undefined') return;
  const searchParams = new URLSearchParams(window.location.search);
  const captured: Record<string, string> = {};

  for (const key of UTM_KEYS) {
    const value = searchParams.get(key);
    if (value && value.trim()) {
      captured[key] = value.trim().slice(0, 80);
    }
  }

  if (Object.keys(captured).length > 0) {
    try {
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(captured));
    } catch {
      // Ignore storage quota / private mode restrictions
    }
  }
}

export function getStoredUtmParams(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const result: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const val = (parsed as Record<string, unknown>)[key];
      if (typeof val === 'string' && val.trim()) {
        result[key] = val.trim().slice(0, 80);
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function appendUtmParams(href: string): string {
  if (typeof window === 'undefined') return href;
  const utms = getStoredUtmParams();
  const entries = Object.entries(utms);
  if (entries.length === 0) return href;

  const [base, hash] = href.split('#');
  const [pathname, query = ''] = base.split('?');
  const params = new URLSearchParams(query);

  for (const [key, value] of entries) {
    if (!params.has(key)) {
      params.set(key, value);
    }
  }

  const nextQuery = params.toString();
  const rebuilt = nextQuery ? `${pathname}?${nextQuery}` : pathname;
  return hash ? `${rebuilt}#${hash}` : rebuilt;
}
