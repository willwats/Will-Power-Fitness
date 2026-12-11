/* Will Power Fitness — read workouts from Apple Fitness / Apple Watch screenshots.
 * parse() is pure (works in Node); ocr() and thumb() run in the browser.
 * Text recognition uses Tesseract.js, loaded from a CDN the first time it is needed and cached by the browser. */
const SHOTS = (() => {
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const DASH = '[-–—−~]';
  const RANGE_RE = new RegExp(`(\\d{1,2})[:.](\\d{2})\\s*(AM|PM)?\\s*${DASH}\\s*(\\d{1,2})[:.](\\d{2})\\s*(AM|PM)`, 'i');
  const MONTH_RE = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s*(\d{4}))?/i;
  const REL_RE = /\b(today|yesterday|sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/i;
  const num = (s) => parseFloat(String(s).replace(/,/g, '').replace(/[Oo]/g, '0'));
  const h24 = (h, mer) => (mer ? (h % 12) + (/p/i.test(mer) ? 12 : 0) : h);

  /** The day the screenshot is about, as a Date at local midnight. */
  function dayOf(text, now) {
    const today = new Date(now); today.setHours(0, 0, 0, 0);
    const m = text.match(MONTH_RE);
    if (m) {
      const mo = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
      let y = m[3] ? +m[3] : today.getFullYear();
      let d = new Date(y, mo, +m[2]);
      if (!m[3] && d > today) d = new Date(y - 1, mo, +m[2]);       // "Dec 30" seen in January = last year
      if (d.getDate() === +m[2]) return d;
    }
    const r = text.match(REL_RE);
    if (r) {
      const w = r[1].toLowerCase();
      if (w === 'today') return today;
      if (w === 'yesterday') return new Date(today.getTime() - 86400000);
      const back = (today.getDay() - DAYS.indexOf(w.slice(0, 3)) + 7) % 7;
      return new Date(today.getTime() - back * 86400000);
    }
    return null;
  }

  /** Title lines just above the date ("Functional / Strength Training", "Outdoor Run"). */
  function titleOf(lines, dateIdx) {
    const isPlace = (l) => /^\W*\s*[A-Z][\w .'’-]+,\s*[A-Z]{2}\b/.test(l) || /^[@©®◎⊙]/.test(l);
    const words = (l) => /^[A-Za-z][A-Za-z .&'’\/()-]{1,40}$/.test(l) && !isPlace(l)
      && !/\b(workout time|calories|distance|heart rate|pace|elevation|cadence|power|apple watch|details|summary|show more)\b/i.test(l);
    const out = [];
    for (let i = (dateIdx >= 0 ? dateIdx : lines.length) - 1; i >= 0 && out.length < 3; i--) {
      if (words(lines[i])) out.unshift(lines[i]); else if (out.length) break;
    }
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }

  const KNOWN = /\b(outdoor|indoor|pool|open water)\s+(run|walk|cycle|swim)\b|\b(functional|traditional)\s+strength\s+training\b|\bcore training\b|\bhigh intensity interval training\b|\b(hiit|elliptical|rower|rowing|stair stepper|stairs|hiking|golf|basketball|tennis|pickleball|soccer|yoga|pilates|dance|cooldown|kickboxing|boxing|mixed cardio|cross training|climbing|volleyball|football|baseball|softball|hockey|skiing|snowboarding|surfing|paddling)\b/i;

  /**
   * Turn the text read from one screenshot (or copied with Live Text) into a workout.
   * Returns { label, type, start, dur, kcal, total, dist, distUnit, hr } or null if nothing useful was found.
   */
  function parse(text, now = Date.now(), healthType = (s) => s) {
    if (!text || !text.trim()) return null;
    const clean = String(text).replace(/\r/g, '').replace(/[“”"]/g, '"').replace(/ /g, ' ');
    const lines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
    const dateIdx = lines.findIndex((l) => RANGE_RE.test(l) || MONTH_RE.test(l) || /^(today|yesterday)\b/i.test(l));
    const dateText = dateIdx >= 0 ? lines.slice(dateIdx, dateIdx + 2).join(' ') : clean;

    // start / end from "5:22–5:41AM" or "11:50 AM – 12:40 PM"
    const day = dayOf(dateText, now) || dayOf(clean, now);
    let start = 0, rangeSec = 0;
    const rg = dateText.match(RANGE_RE) || clean.match(RANGE_RE);
    if (rg) {
      const em = rg[6], sm = rg[3] || em;
      let sh = h24(+rg[1], sm), eh = h24(+rg[4], em);
      let s = sh * 60 + +rg[2], e = eh * 60 + +rg[5];
      if (!rg[3] && s > e) { sh = h24(+rg[1], /p/i.test(em) ? 'AM' : 'PM'); s = sh * 60 + +rg[2]; }   // 11:50–12:40 PM
      if (e < s) e += 24 * 60;
      rangeSec = (e - s) * 60;
      if (day) start = day.getTime() + s * 60000;
    } else if (day) start = day.getTime() + 12 * 3600000;

    // values (search with the date line removed so its clock times are not read as durations)
    const body = clean.replace(rg ? rg[0] : '\u0000', ' ');
    let dur = 0;
    const hms = body.match(/\b(\d{1,2}):(\d{2}):(\d{2})\b/);
    const ms = body.match(/\b(\d{1,3}):(\d{2})\b(?!\s*(?:AM|PM))/i);
    if (hms) dur = +hms[1] * 3600 + +hms[2] * 60 + +hms[3];
    else if (ms) dur = +ms[1] * 60 + +ms[2];
    if (rangeSec && (!dur || dur > rangeSec + 120)) dur = rangeSec;

    const cals = [...body.matchAll(/(\d[\d,]{0,5})\s*(?:k?cal|kilocalories)\b/gi)].map((m) => num(m[1])).filter((v) => v > 0 && v < 10000);
    const kcal = cals.length ? Math.min(...cals) : 0;                 // active calories are always ≤ total
    const total = cals.length > 1 ? Math.max(...cals) : 0;
    const dm = body.match(/(\d{1,3}(?:[.,]\d{1,2})?)\s*(mi|km|miles?|kilometers?)\b/i);
    const dist = dm ? num(dm[1].replace(',', '.')) : 0;
    const distUnit = dm ? (/^k/i.test(dm[2]) ? 'km' : 'mi') : '';
    const hm = body.match(/(\d{2,3})\s*BPM/i);
    const hr = hm ? +hm[1] : 0;

    let label = titleOf(lines, dateIdx);
    const known = clean.replace(/\n/g, ' ').match(KNOWN);
    if (known && (!label || !KNOWN.test(label))) label = known[0];
    label = label.replace(/\b\w/g, (c) => c.toUpperCase()).replace(/\bHiit\b/, 'HIIT');
    if (!dur && !kcal && !dist && !start) return null;
    return { label, type: healthType(label), start, dur, kcal, total, dist, distUnit, hr };
  }

  /* ───────── browser helpers ───────── */
  const TESS = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
  let loading = null;
  function loadTesseract() {
    if (typeof Tesseract !== 'undefined') return Promise.resolve();
    return (loading = loading || new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = TESS; s.async = true;
      s.onload = () => ok(); s.onerror = () => { loading = null; bad(new Error('Could not load the text reader — check your connection.')); };
      document.head.appendChild(s);
    }));
  }
  function loadImage(file) {
    return new Promise((ok, bad) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { ok(img); setTimeout(() => URL.revokeObjectURL(url), 1000); };
      img.onerror = () => bad(new Error('That file is not an image'));
      img.src = url;
    });
  }
  /** Dark-mode screenshots have light and coloured text on black: use each pixel's brightest channel, then flip it to dark-on-white. */
  function prep(img) {
    const scale = Math.min(1, 1400 / img.naturalWidth), w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h), p = d.data;
    let sum = 0;
    for (let i = 0; i < p.length; i += 4) sum += Math.max(p[i], p[i + 1], p[i + 2]);
    const dark = sum / (p.length / 4) < 128;
    for (let i = 0; i < p.length; i += 4) {
      const v = dark ? 255 - Math.max(p[i], p[i + 1], p[i + 2]) : Math.min(p[i], p[i + 1], p[i + 2]);
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    g.putImageData(d, 0, 0);
    return c;
  }
  function thumb(img, size = 160) {
    const k = size / Math.max(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.6);
  }
  /** Read the text in a screenshot. onProgress(0…1). Resolves { text, thumb }. */
  async function ocr(file, onProgress = () => {}) {
    const img = await loadImage(file);
    const th = thumb(img);
    await loadTesseract();
    const worker = await Tesseract.createWorker('eng', 1, { logger: (m) => { if (m.status === 'recognizing text') onProgress(m.progress); } });
    try {
      const { data } = await worker.recognize(prep(img));
      return { text: data.text || '', thumb: th };
    } finally { worker.terminate(); }
  }

  return { parse, ocr, thumb, loadImage };
})();

if (typeof module !== 'undefined') module.exports = SHOTS;
