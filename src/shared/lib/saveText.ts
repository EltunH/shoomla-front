/**
 * Saves a text file through a Blob link clicked once (P:14280-14283; the import template P:9572-9573); a backend file's
 * bytes go in as they came (BW8j9).
 */
export function saveText(fileName: string, content: string | ArrayBuffer) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}
