/** Saves a Blob through a temporary object URL (browser only; no-op during SSR). */
export function saveBlob(blob: Blob, fileName: string): void {
  if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') {
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/** Pretty-prints a JSON string; returns the raw text when it is not valid JSON. */
export function prettyJson(value: string | null | undefined): string {
  if (value === null || value === undefined || value === '') {
    return '';
  }
  try {
    return JSON.stringify(JSON.parse(value), null, 2);
  } catch {
    return value;
  }
}
