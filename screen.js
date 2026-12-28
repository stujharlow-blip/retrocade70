/* The safety screen. It is not a virus scan. Words: no personal details, bad language or code. Files: only pictures, text and PDF,
   checked by what is inside them and not by their name. Pictures are redrawn (hidden location and camera data is dropped).
   PDFs are turned into page pictures, so nothing inside them can run. The original file is never stored. */
export const LIMITS = { files: 3, pictures: 8, imageMB: 15, pdfMB: 10, pdfPages: 6, textKB: 100, textChars: 20000 };

const BAD = /\b(f+u+c+k\w*|sh[i1]t\w*|b[i1]tch\w*|cunt\w*|assholes?|dickheads?|porn\w*|sex(ual|y)?|nudes?|rape[ds]?|kill (yourself|urself)|kys|nazis?|n[i1]gg\w*|f[a4]gg?ots?|retards?)\b/i;
const RULES = [
  [/[\w.+-]+\s?@\s?[\w-]+\.[a-z]{2,}/i, 'an email address'],
  [/(?:\+?\d[\s.-]?)?(?:\(\d{3}\)|\b\d{3})[\s.-]?\d{3}[\s.-]\d{4}\b|\b\d{3}[-.]\d{4}\b|\b\d{10,11}\b/, 'a phone number'],
  [/\b\d{1,6}\s+(?:[NSEW]\.?\s+)?[A-Z0-9][\w']*(?:\s+[A-Z][\w']*){0,2}\s+(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Court|Ct|Boulevard|Blvd|Terrace|Circle)\b/, 'a street address'],
  [/\b(my (home )?address is|i live (at|on)\b|my school is|i go to [A-Z]\w+ (school|middle|elementary|high)|my (phone|cell) (number )?is|my password)/i, 'personal details'],
  [/\b(add me on|dm me|text me|my (snap|snapchat|discord|instagram|insta|tiktok) is)\b/i, 'a way to contact you'],
  [/<\s*\/?\s*(script|iframe|img|svg|object|embed|style|link|meta|form|a|div|body|html)\b|<\?php|javascript\s*:|data\s*:\s*text\/html|\bon(error|load|click)\s*=/i, 'computer code'],
  [BAD, 'a blocked word']
];
/* plain reasons; an empty list means it passed. Links are fine: they are only ever shown as plain text. */
export function words(text, where) {
  const s = String(text ?? '').normalize('NFKC').replace(/[\u200B-\u200F\u2060\uFEFF]/g, '');
  return RULES.filter(([re]) => re.test(s)).map(([, what]) => `${where} has ${what}`);
}

const head = async f => new Uint8Array(await f.slice(0, 16).arrayBuffer());
const ascii = (b, a, z) => String.fromCharCode(...b.slice(a, z));
/* what the file really is */
async function kind(f) {
  const b = await head(f);
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image';
  if (b[0] === 0x89 && ascii(b, 1, 4) === 'PNG') return 'image';
  if (ascii(b, 0, 4) === 'GIF8') return 'image';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return 'image';
  if (ascii(b, 4, 8) === 'ftyp' && /^(heic|heix|mif1|hevc|avif)/.test(ascii(b, 8, 12))) return 'image';
  if (ascii(b, 0, 5) === '%PDF-') return 'pdf';
  if (/\.(txt|md)$/i.test(f.name)) return 'text';
  return '';
}
/* draw onto a fresh canvas and save as a new JPEG: only the pixels survive */
async function redraw(source, w, h) {
  const k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(source, 0, 0, c.width, c.height);
  const out = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
  if (!out) throw new Hold('That picture could not be read');
  return out;
}
export class Hold extends Error {}
async function picture(f) {
  const url = URL.createObjectURL(f), img = new Image();
  try { img.src = url; await img.decode(); return await redraw(img, img.naturalWidth, img.naturalHeight); }
  catch (e) { throw new Hold('That picture could not be opened. Try a JPG or PNG'); }
  finally { URL.revokeObjectURL(url); }
}
/* how far down a page has anything on it, so a short page is not mostly blank paper */
function inkDown(c) {
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  for (let y = c.height - 1; y > 0; y--) for (let x = 0; x < c.width; x += 2) {
    const n = (y * c.width + x) * 4;
    if (d[n + 3] && d[n] + d[n + 1] + d[n + 2] < 720) return Math.min(c.height, Math.max(y + 40, c.width >> 2));
  }
  return c.width >> 2;
}
async function pdf(f) {
  const lib = await import('./pdfread.js');
  lib.GlobalWorkerOptions.workerSrc = new URL('./pdfread.worker.js', import.meta.url).href;
  let doc;
  try { doc = await lib.getDocument({ data: new Uint8Array(await f.arrayBuffer()), isEvalSupported: false, enableXfa: false }).promise; }
  catch (e) { throw new Hold(e?.name === 'PasswordException' ? 'That PDF is locked with a password' : 'That PDF could not be opened'); }
  if (doc.numPages > LIMITS.pdfPages) throw new Hold(`That PDF has ${doc.numPages} pages. The most is ${LIMITS.pdfPages}`);
  const pages = []; let text = '';
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n), v1 = page.getViewport({ scale: 1 }), view = page.getViewport({ scale: 1600 / Math.max(v1.width, v1.height) });
    text += (await page.getTextContent()).items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n';
    const c = document.createElement('canvas'); c.width = Math.ceil(view.width); c.height = Math.ceil(view.height);
    await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
    const used = inkDown(c), cut = document.createElement('canvas'); cut.width = c.width; cut.height = used;
    cut.getContext('2d').drawImage(c, 0, 0);
    pages.push(await redraw(cut, cut.width, cut.height));
  }
  await doc.destroy();
  return { pages, text };
}
/* One chosen file in, clean parts out: [{kind:'image', blob, name}] or [{kind:'text', text, name}]. Throws Hold with a plain reason. */
export async function screenFile(f) {
  const what = await kind(f);
  if (!what) throw new Hold('Only pictures, PDF and plain text files are allowed');
  const max = what === 'image' ? LIMITS.imageMB * 1e6 : what === 'pdf' ? LIMITS.pdfMB * 1e6 : LIMITS.textKB * 1000;
  if (f.size > max) throw new Hold(`That file is too big. The most for ${what === 'text' ? `a text file is ${LIMITS.textKB} KB` : what === 'pdf' ? `a PDF is ${LIMITS.pdfMB} MB` : `a picture is ${LIMITS.imageMB} MB`}`);
  const name = f.name.replace(/[^\w .-]/g, '').slice(-30) || what;
  const ok = (t, where) => { const why = words(t, where); if (why.length) throw new Hold(why[0]); };
  ok(name, 'The file name');
  if (what === 'image') return [{ kind: 'image', name, blob: await picture(f) }];
  if (what === 'text') {
    let t;
    try { t = new TextDecoder('utf-8', { fatal: true }).decode(await f.arrayBuffer()); } catch (e) { throw new Hold('That file is not plain text'); }
    if (/[\u0000-\u0008\u000E-\u001F]/.test(t)) throw new Hold('That file is not plain text');
    if (t.length > LIMITS.textChars) throw new Hold('That text file is too long');
    ok(t, 'That file');
    return [{ kind: 'text', name, text: t }];
  }
  const { pages, text } = await pdf(f);
  ok(text, 'That PDF');
  return pages.map((blob, n) => ({ kind: 'image', blob, name: `${name} page ${n + 1}`.slice(-40) }));
}
