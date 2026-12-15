// Algunos PDFs traen un BOM o bytes basura antes de "%PDF" y las APIs/parsers fallan.
export function limpiarPdf(buf: Buffer): Buffer {
  const i = buf.subarray(0, 4096).indexOf('%PDF')
  return i > 0 ? buf.subarray(i) : buf
}
