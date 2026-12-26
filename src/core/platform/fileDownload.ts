/**
 * Platform-agnostic file download helpers.
 * On Web/PWA they trigger a browser Blob download.
 * In v1 native builds (Capacitor), this is the single entry point to swap in
 * `@capacitor/filesystem` + `@capacitor/share`.
 */
export function downloadTextFile(
  filename: string,
  content: string,
  mimeType = 'application/json'
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(filename, blob);
}

export function downloadBinaryFile(
  filename: string,
  bytes: Uint8Array,
  mimeType = 'application/octet-stream'
): void {
  const safeCopy = new Uint8Array(bytes.byteLength);
  safeCopy.set(bytes);
  const blob = new Blob([safeCopy], { type: mimeType });
  triggerBlobDownload(filename, blob);
}

function triggerBlobDownload(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
