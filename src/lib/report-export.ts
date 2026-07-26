// Client-side export of the draft trial report to PDF (jsPDF) and Word (docx).
// Both libraries are dynamically imported so they stay out of the main bundle
// until the doctor actually exports. Nothing is uploaded — files are generated
// and downloaded entirely in the browser.

export interface ReportExportData {
  title: string;
  reportText: string;
  verdictHeading: string;
  verdict: Record<string, unknown>;
  disclaimer: string;
}

function verdictLines(verdict: Record<string, unknown>): string[] {
  return Object.entries(verdict).map(([key, value]) => {
    const rendered =
      value !== null && typeof value === 'object' ? JSON.stringify(value) : String(value);
    return `${key}: ${rendered}`;
  });
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ── PDF Unicode font ──────────────────────────────────────────────────────────
// jsPDF's built-in fonts are the 14 PDF core fonts (Helvetica etc.), which only
// cover WinAnsi/Latin-1 — Vietnamese diacritics render as garbage. We embed a
// Unicode TTF (Be Vietnam Pro, covers vi/fr/en) fetched on demand and cached.

const PDF_FONT = 'BeVietnamPro';
const FONT_URLS = {
  normal: '/fonts/BeVietnamPro-Regular.ttf',
  bold: '/fonts/BeVietnamPro-Bold.ttf',
} as const;

let fontCache: { normal: string; bold: string } | null = null;

async function fetchFontBase64(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load font ${url}: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let binary = '';
  const CHUNK = 0x8000; // chunk to avoid call-stack limits on String.fromCharCode
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

async function loadFonts(): Promise<{ normal: string; bold: string }> {
  if (!fontCache) {
    const [normal, bold] = await Promise.all([
      fetchFontBase64(FONT_URLS.normal),
      fetchFontBase64(FONT_URLS.bold),
    ]);
    fontCache = { normal, bold };
  }
  return fontCache;
}

// Drop emoji / pictographs / variation selectors the embedded text font can't
// render (they'd show as tofu boxes). The warning meaning lives in the words.
function sanitizeForPdf(text: string): string {
  return text
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trimEnd();
}

export async function exportReportPdf(data: ReportExportData): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  // Register the Unicode font so Vietnamese/French render correctly. If the
  // font can't be fetched (offline), fall back to Helvetica — Latin text still
  // works, Vietnamese won't, but export doesn't hard-fail.
  let fontName = PDF_FONT;
  try {
    const fonts = await loadFonts();
    doc.addFileToVFS('BeVietnamPro-Regular.ttf', fonts.normal);
    doc.addFont('BeVietnamPro-Regular.ttf', PDF_FONT, 'normal');
    doc.addFileToVFS('BeVietnamPro-Bold.ttf', fonts.bold);
    doc.addFont('BeVietnamPro-Bold.ttf', PDF_FONT, 'bold');
  } catch {
    fontName = 'helvetica';
  }

  const marginX = 48;
  const marginTop = 56;
  const pageHeight = doc.internal.pageSize.getHeight();
  const maxWidth = doc.internal.pageSize.getWidth() - marginX * 2;
  let y = marginTop;

  const writeLines = (text: string, size: number, bold = false) => {
    doc.setFont(fontName, bold ? 'bold' : 'normal');
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(sanitizeForPdf(text), maxWidth) as string[];
    const lineHeight = size * 1.4;
    for (const line of lines) {
      if (y + lineHeight > pageHeight - marginTop) {
        doc.addPage();
        y = marginTop;
      }
      doc.text(line, marginX, y);
      y += lineHeight;
    }
  };

  writeLines(data.title, 16, true);
  y += 8;
  writeLines(data.reportText || '—', 11);

  const vLines = verdictLines(data.verdict);
  if (vLines.length > 0) {
    y += 14;
    writeLines(data.verdictHeading, 13, true);
    y += 2;
    writeLines(vLines.join('\n'), 11);
  }

  y += 20;
  doc.setDrawColor(180);
  if (y < pageHeight - marginTop) doc.line(marginX, y, marginX + maxWidth, y);
  y += 14;
  doc.setTextColor(110);
  writeLines(data.disclaimer, 9);

  doc.save('spinexr-report.pdf');
}

export async function exportReportDocx(data: ReportExportData): Promise<void> {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import('docx');

  const children = [
    new Paragraph({ text: data.title, heading: HeadingLevel.HEADING_1 }),
    ...data.reportText.split('\n').map(
      (line) => new Paragraph({ children: [new TextRun(line)] }),
    ),
  ];

  const vLines = verdictLines(data.verdict);
  if (vLines.length > 0) {
    children.push(new Paragraph({ text: data.verdictHeading, heading: HeadingLevel.HEADING_2 }));
    for (const line of vLines) {
      children.push(new Paragraph({ children: [new TextRun(line)] }));
    }
  }

  children.push(
    new Paragraph({ text: '' }),
    new Paragraph({
      children: [new TextRun({ text: data.disclaimer, italics: true, color: '6B7280', size: 18 })],
    }),
  );

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, 'spinexr-report.docx');
}
