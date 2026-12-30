/** Saves text as a file. Everything happens in the browser, so the report is never uploaded. */
export function downloadText(fileName: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  // The browser keeps the text in memory until the address is released. Wait for the save to start.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
