/**
 * Platform-agnostic file download helper.
 * On Web/PWA it triggers a browser Blob download.
 * In v1 native builds (Capacitor), this is the single entry point to swap in
 * `@capacitor/filesystem` + `@capacitor/share`.
 */
export function downloadTextFile(filename: string, content: string, mimeType = 'application/json'): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
