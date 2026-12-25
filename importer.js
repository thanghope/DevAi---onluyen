import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join, extname } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let ocrBusy = false;
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decodeHtml(s) {
  return s.replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (all, e) => {
    if (e[0] === '#') {
      const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
    }
    return entities[e.toLowerCase()] ?? all;
  });
}
function wordText(html) {
  return html.replace(/<\/(?:p|li|h[1-6]|tr)>/gi, '\n').replace(/<br\s*\/?\s*>/gi, '\n')
    .split('\n').map(line => {
      const text = decodeHtml(line.replace(/<[^>]+>/g, '')).trim();
      const marked = /<(?:strong|mark)(?:\s[^>]*)?>/i.test(line) && /^[A-D][.)\s]/i.test(text);
      return marked ? '[[CORRECT]] ' + text : text;
    }).join('\n');
}
async function markedWordOptions(buffer) {
  const { default: JSZip } = await import('jszip');
  const zip = await JSZip.loadAsync(buffer), part = zip.file('word/document.xml');
  if (!part) return new Set();
  const xml = await part.async('string'), marked = new Set();
  for (const p of xml.matchAll(/<w:p(?:\s[^>]*)?>[\s\S]*?<\/w:p>/g)) {
    const text = [...p[0].matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g)].map(m => decodeHtml(m[1])).join('').trim();
    const color = /<w:color\b[^>]*w:val=["'](?:FF0000|00B050|008000|00FF00)["']/i.test(p[0]);
    const highlight = /<w:highlight\b[^>]*w:val=["'](?!none["'])[^"']+["']/i.test(p[0]);
    if ((color || highlight) && /^[A-D][.)]\s*/i.test(text)) marked.add(text.replace(/\s+/g, ' '));
  }
  return marked;
}
async function createOcr(dataDir) {
  const folder = join(dataDir, 'ocr-languages'); mkdirSync(folder, { recursive: true });
  for (const lang of ['vie', 'eng']) {
    const source = join(dirname(require.resolve('@tesseract.js-data/' + lang)), '4.0.0_best_int', lang + '.traineddata.gz');
    const dest = join(folder, lang + '.traineddata.gz');
    if (!existsSync(dest)) copyFileSync(source, dest);
  }
  const { createWorker } = await import('tesseract.js');
  return createWorker(['vie', 'eng'], 1, { langPath: folder, cacheMethod: 'none', errorHandler: () => {} });
}
export async function extractDocument(name, buffer, dataDir) {
  const ext = extname(name).toLowerCase(), notes = [];
  if (ext === '.txt' || ext === '.md') return { text: buffer.toString('utf8').replace(/^\uFEFF/, ''), notes };
  if (ext === '.docx') {
    const mammoth = await import('mammoth');
    const result = await mammoth.convertToHtml({ buffer });
    const marked = await markedWordOptions(buffer);
    const text = wordText(result.value).split('\n').map(line =>
      marked.has(line.replace(/\s+/g, ' ').trim()) ? '[[CORRECT]] ' + line : line).join('\n');
    return { text, notes };
  }
  if (!['.pdf', '.png', '.jpg', '.jpeg', '.webp'].includes(ext)) throw new Error('Chỉ hỗ trợ TXT, DOCX, PDF, PNG, JPG và WebP.');
  let worker;
  const recognize = async image => {
    if (!worker) worker = await createOcr(dataDir);
    return (await worker.recognize(image)).data.text;
  };
  try {
    if (ext !== '.pdf') {
      if (ocrBusy) throw new Error('Máy đang nhận dạng ảnh khác. Vui lòng thử lại sau.');
      ocrBusy = true;
      try { return { text: await recognize(buffer), notes: ['Ảnh được đọc bằng OCR. Hãy kiểm tra lại dấu tiếng Việt và đáp án.'] }; }
      finally { ocrBusy = false; }
    }
    const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true });
    const pdf = await loadingTask.promise;
    try {
      if (pdf.numPages > 30) throw new Error('Vui lòng chia PDF thành tệp tối đa 30 trang.');
      const pages = []; let scanned = 0;
      for (let n = 1; n <= pdf.numPages; n++) {
        const page = await pdf.getPage(n), content = await page.getTextContent();
        let text = '', lastY = null;
        for (const item of content.items) {
          if (!('str' in item)) continue;
          const y = item.transform[5];
          if (lastY !== null && Math.abs(y - lastY) > 3 && !text.endsWith('\n')) text += '\n';
          text += item.str + (item.hasEOL ? '\n' : ' ');
          lastY = y;
        }
        if (text.trim().length < 20) {
          if (++scanned > 10) { notes.push('Chỉ OCR tối đa 10 trang ảnh trong một tệp.'); break; }
          if (ocrBusy) throw new Error('Máy đang nhận dạng ảnh khác. Vui lòng thử lại sau.');
          ocrBusy = true;
          try {
            const { createCanvas } = await import('@napi-rs/canvas');
            const viewport = page.getViewport({ scale: 2 });
            const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
            await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport }).promise;
            text = await recognize(canvas.toBuffer('image/png'));
          } finally { ocrBusy = false; }
        }
        pages.push(text.trim());
      }
      if (scanned) notes.push('Một số trang dùng OCR. Hãy kiểm tra lại nội dung.');
      return { text: pages.join('\n\n'), notes };
    } finally { await loadingTask.destroy(); }
  } finally { if (worker) await worker.terminate(); }
}
