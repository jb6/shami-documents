// Lecture du texte d'un fichier Word (.doc binaire ou .docx) + extraction des champs d'un חשבון שכ"ט
(function (root) {
  // ---- .doc (Word 97-2003) : CFB + table des pièces ----
  function docText(buf, CFB) {
    const cfb = CFB.read(new Uint8Array(buf), { type: 'array' });
    const get = (n) => { const i = cfb.FullPaths.findIndex((x) => /^[^/]*\/[^/]+$/.test(x) && x.split('/')[1] === n); return i >= 0 ? new Uint8Array(cfb.FileIndex[i].content) : null; };
    const wd = get('WordDocument');
    if (!wd) throw new Error('not a Word document');
    const dv = new DataView(wd.buffer, wd.byteOffset, wd.byteLength);
    const flags = dv.getUint16(0x0A, true);
    const tbl = get((flags & 0x0200) ? '1Table' : '0Table');
    let p = 32;
    const csw = dv.getUint16(p, true); p += 2 + csw * 2;
    const cslw = dv.getUint16(p, true); p += 2 + cslw * 4;
    p += 2; // cbRgFcLcb
    const fcClx = dv.getUint32(p + 66 * 4, true), lcbClx = dv.getUint32(p + 67 * 4, true);
    const tv = new DataView(tbl.buffer, tbl.byteOffset, tbl.byteLength);
    let q = fcClx; const end = fcClx + lcbClx;
    while (q < end && tbl[q] === 0x01) q += 3 + tv.getUint16(q + 1, true);
    if (tbl[q] !== 0x02) throw new Error('bad clx');
    const lcb = tv.getUint32(q + 1, true); q += 5;
    const n = (lcb - 4) / 12;
    let out = '';
    const dec1252 = new TextDecoder('windows-1252');
    for (let i = 0; i < n; i++) {
      const cp0 = tv.getUint32(q + i * 4, true), cp1 = tv.getUint32(q + (i + 1) * 4, true);
      const pcd = q + (n + 1) * 4 + i * 8;
      let fc = tv.getUint32(pcd + 2, true);
      const len = cp1 - cp0;
      if (fc & 0x40000000) { fc = (fc & ~0x40000000) / 2; out += dec1252.decode(wd.subarray(fc, fc + len)); }
      else { let s = ''; for (let k = 0; k < len; k++) s += String.fromCharCode(dv.getUint16(fc + k * 2, true)); out += s; }
    }
    return clean(out);
  }
  function clean(t) {
    // champs Word: \x13 code \x14 résultat \x15 -> garder le résultat
    t = t.replace(/\x13[^\x13\x14\x15]*\x14([^\x13\x15]*)\x15/g, '$1').replace(/\x13[^\x15]*\x15/g, '');
    return t.replace(/[\r\x0b\x0c]/g, '\n').replace(/\x07/g, '\t').replace(/[\x00-\x08\x0e-\x1f]/g, '').replace(/ /g, ' ');
  }
  // ---- .docx ----
  async function docxText(buf, JSZip) {
    const z = await JSZip.loadAsync(buf);
    const xml = await z.file('word/document.xml').async('string');
    // Évite le texte doublé des zones de texte (mc:Fallback)
    const x = xml.replace(/<mc:Fallback>[\s\S]*?<\/mc:Fallback>/g, '');
    return x.replace(/<w:tab\/>/g, '\t').replace(/<\/w:p>/g, '\n').replace(/<w:br[^>]*>/g, '\n')
      .replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }
  // ---- RTF (souvent nommé .doc) : texte du corps, cellules séparées par des tabulations ----
  function rtfText(u) {
    const dec = new TextDecoder('windows-1255');
    const SKIP = /^(fonttbl|colortbl|stylesheet|info|pict|object|header[lrf]?|footer[lrf]?|footnote|themedata|colorschememapping|latentstyles|datastore|listtable|listoverridetable|rsidtbl|generator|xmlnstbl|fldinst|nonshppict|shprslt|sp)$/;
    const PUT = { par: '\n', sect: '\n', page: '\n', line: '\n', row: '\n', cell: '\t', nestcell: '\t', nestrow: '\n', tab: '\t', emdash: '—', endash: '–', lquote: '‘', rquote: '’', ldblquote: '“', rdblquote: '”', bullet: '•' };
    let out = '', bytes = [], skip = false, uc = 1, drop = 0, i = 0; const stack = [];
    const flush = () => { if (bytes.length) { out += dec.decode(new Uint8Array(bytes)); bytes = []; } };
    while (i < u.length) {
      const c = u[i];
      if (c === 0x7b) { flush(); stack.push([skip, uc]); drop = 0; i++; continue; }
      if (c === 0x7d) { flush(); [skip, uc] = stack.pop() || [false, 1]; drop = 0; i++; continue; }
      if (c === 0x0a || c === 0x0d) { i++; continue; }
      if (c !== 0x5c) { if (drop) drop--; else if (!skip) bytes.push(c); i++; continue; }
      const d = u[++i];
      if (d === 0x27) { const v = parseInt(String.fromCharCode(u[i + 1], u[i + 2]), 16); i += 3; if (drop) drop--; else if (!skip && v) bytes.push(v); continue; }
      if (!((d | 32) >= 97 && (d | 32) <= 122)) {
        i++;
        if (d === 0x2a) skip = true;
        else if (!skip && d === 0x7e) { flush(); out += ' '; }
        else if (!skip && d === 0x5f) { flush(); out += '-'; }
        else if (!skip && (d === 0x5c || d === 0x7b || d === 0x7d)) bytes.push(d);
        continue;
      }
      let w = '', n = '';
      while ((u[i] | 32) >= 97 && (u[i] | 32) <= 122) w += String.fromCharCode(u[i++]);
      if (u[i] === 0x2d) n += String.fromCharCode(u[i++]);
      while (u[i] >= 48 && u[i] <= 57) n += String.fromCharCode(u[i++]);
      if (u[i] === 0x20) i++;
      if (w === 'bin') { i += Number(n) || 0; continue; }
      if (w === 'shptxt') { skip = false; continue; } // zone de texte : c'est du contenu
      if (SKIP.test(w)) { skip = true; continue; }
      if (w === 'uc') { uc = Number(n); continue; }
      if (skip) continue;
      if (w === 'u') { flush(); out += String.fromCharCode(Number(n) & 0xffff); drop = uc; continue; }
      if (PUT[w] && n !== '0') { flush(); out += PUT[w]; }
    }
    flush();
    return out;
  }
  async function readWord(buf, libs) { return (await readDoc(buf, libs)).text; }
  function unpack(s) {
    const m = String(s || '').match(/YAGEN1:([A-Za-z0-9+\/=]+)/);
    if (!m) return null;
    try {
      const json = typeof Buffer !== 'undefined' ? Buffer.from(m[1], 'base64').toString('utf8') : decodeURIComponent(escape(atob(m[1])));
      return JSON.parse(json);
    } catch (e) { return null; }
  }
  async function pdfText(buf, pdfjs) {
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
    let meta = null;
    try { const md = await doc.getMetadata(); meta = unpack(md && md.info && md.info.Keywords); } catch (e) {}
    const out = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const tc = await (await doc.getPage(p)).getTextContent();
      const rows = [];
      for (const it of tc.items) {
        if (!it.str || !it.str.trim()) continue;
        const y = it.transform[5], x = it.transform[4] + (it.width || 0);
        let r = rows.find((q) => Math.abs(q.y - y) < 3);
        if (!r) { r = { y, items: [] }; rows.push(r); }
        r.items.push({ x, s: it.str });
      }
      rows.sort((a, b) => b.y - a.y);
      for (const r of rows) out.push(r.items.sort((a, b) => b.x - a.x).map((i) => i.s.trim()).join(' '));
    }
    return { text: out.join('\n'), meta };
  }
  async function readDoc(buf, libs) {
    const u = new Uint8Array(buf);
    if (u[0] === 0x50 && u[1] === 0x4b) {
      const z = await libs.JSZip.loadAsync(buf);
      const core = z.file('docProps/core.xml');
      const meta = core ? unpack(await core.async('string')) : null;
      return { text: await docxText(buf, libs.JSZip), meta };
    }
    if (u[0] === 0xd0 && u[1] === 0xcf) return { text: docText(buf, libs.CFB), meta: null };
    if (u[0] === 0x7b && u[1] === 0x5c && u[2] === 0x72 && u[3] === 0x74) return { text: rtfText(u), meta: null };
    if (u[0] === 0x25 && u[1] === 0x50 && u[2] === 0x44 && u[3] === 0x46) return pdfText(buf, libs.pdfjs);
    throw new Error('format');
  }

  // ---- Champs du חשבון ----
  const num = (s) => s ? Number(String(s).replace(/[,\s]/g, '')) : null;
  function parseHeshbon(text) {
    text = text.replace(/[\u200e\u200f\u202a-\u202e]/g, '');
    const T = text.replace(/[ \t]+/g, ' ');
    const lines = text.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const r = {};
    let m;
    if ((m = T.match(/חשבון (?:שכ"ט|שכר טרחה)\s+מס'?\s*:?\s*(\d{4,8})/))) r.tik = m[1];
    if (!r.tik && (m = T.match(/מס'? תיק\s*:?\s*(\d{4,8})/))) r.tik = m[1];
    if ((m = T.match(/\b(\d{2,3}-\d{2,3}-\d{2,3})\b/))) r.rechev = m[1];
    if ((m = T.match(/סה"כ ללא מע"מ\s*:?\s*([\d,]+(?:\.\d+)?)/))) r.net = num(m[1]);
    if ((m = T.match(/מע"מ\s*\(?\s*(\d{1,2})\s*%\s*\)?\s*:?\s*([\d,]+(?:\.\d+)?)/))) { r.vatRate = Number(m[1]); r.vat = num(m[2]); }
    if ((m = T.match(/סה"כ לתשלום\s*:?\s*₪?\s*([\d,]+(?:\.\d+)?)/))) r.total = num(m[1]);
    if ((m = T.match(/מס'? ע\.?מ\.?\s*:?\s*(\d{9})/))) r.osek = m[1];
    if ((m = T.match(/תאריך\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4})/))) r.date = m[1];
    // לכבוד : les lignes qui suivent, jusqu'à א.ג.נ.
    const i = lines.findIndex((l) => /^לכבוד(\s|$)/.test(l));
    if (i >= 0) {
      const addr = [];
      for (let k = i + 1; k < lines.length && addr.length < 4; k++) {
        let l = lines[k];
        if (/^(א\.?ג\.?נ|פרטי התיק|פרטי הרכב|פירוט|המבוטח|מס'? רישוי|מספר רישוי)/.test(l)) break;
        l = l.replace(/\s*(תאריך|מס'? תיק|מס'? ע\.?מ\.?)\s*:?.*$/, '').trim();
        if (l && !/^(\d{1,2}\/\d{1,2}\/\d{4}|\d{5,9})$/.test(l)) addr.push(l);
      }
      r.lechvod = addr;
    }
    const F = { mevutach: 'המבוטח', taarichMikre: 'תאריך מקרה', sugNezek: 'סוג הנזק', taarichHazmana: 'תאריך הזמנה', sochen: 'הסוכן', makom: 'מקום הבדיקה', tozeret: 'תוצר ו(?:גדם|דגם)', taarichBdika: 'תאריך הבדיקה', shnatYitzur: 'שנת ייצור' };
    for (const [k, lab] of Object.entries(F)) {
      const mm = text.match(new RegExp(lab + '\\s*:\\s*\\t?\\s*([^\\t\\n]+)'));
      if (mm) { const v = mm[1].trim(); r[k] = /^-+$/.test(v) ? '' : v; }
      else {
        // mise en page en tableau : le libellé est seul dans sa cellule, la valeur dans la suivante
        const c = text.split(/[\t\n]/).map((x) => x.trim()).filter(Boolean);
        const at = c.findIndex((x) => new RegExp('^' + lab + '$').test(x));
        const v = at >= 0 ? c[at + 1] || '' : '';
        if (v && !/^(-+|—|אין)$/.test(v) && !Object.values(F).some((q) => new RegExp('^' + q + '$').test(v)) && !/^(מספר רישוי|פירוט)$/.test(v)) r[k] = v;
      }
    }
    if ((m = T.match(/שכר טי?רחה\s*:?\s*([\d,]+(?:\.\d+)?)/))) r.schar = num(m[1]);
    if ((m = T.match(/צילומים\s*:?\s*([\d,]+(?:\.\d+)?)/))) r.tzilumim = num(m[1]);
    if ((m = T.match(/הוצאות משרד\s*:?\s*([\d,]+(?:\.\d+)?)/))) r.hotzaot = num(m[1]);
    // montants ligne par ligne (le chiffre peut être avant ou après le libellé)
    const nums = (l) => (l.match(/\d[\d,]*(\.\d+)?/g) || []).map(num).filter((n) => n != null);
    const lineNum = (re, not) => { for (const l of lines) if (re.test(l) && !(not && not.test(l))) { const n = nums(l.replace(/\d{1,2}\s*%/, '')); if (n.length) return Math.max(...n); } return null; };
    const tot = lineNum(/סה"כ לתשלום/); if (tot != null) r.total = tot;
    const net = lineNum(/ללא מע"מ|לפני מע"מ|חייב במע"מ/); if (net != null && r.net == null) r.net = net;
    const vat = lineNum(/מע"מ/, /ללא|לפני|חייב|סה"כ/); if (vat != null && r.vat == null) { r.vat = vat; const rm = T.match(/(\d{1,2})\s*%/); if (rm) r.vatRate = Number(rm[1]); }
    if (!r.tik) for (const l of lines) if (/מס'? תיק/.test(l)) { const m2 = l.match(/\b(\d{5,8})\b/); if (m2) { r.tik = m2[1]; break; } }
    if (r.lechvod) r.lechvod = r.lechvod.map((l) => l.replace(/\d{1,2}\/\d{1,2}\/\d{4}/g, '').replace(/מס'?\s*ע\.?\s*מ\.?/g, '').replace(/מס'?\s*תיק/g, '').replace(/תאריך/g, '').replace(/\b\d{9}\b/g, '').replace(/\b\d{5,8}\b/g, '').replace(/[:]/g, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
    // nouvelle présentation : nom et adresse sont dans la cellule qui précède « מס' תיק » et « ע.מ. »
    if (/פרטי התיק/.test(T) && !/א\.ג\.נ/.test(T)) {
      const c = text.split(/[\t\n]/).map((x) => x.trim()).filter(Boolean);
      const before = (re) => { const k = c.findIndex((x) => re.test(x)); const v = k > 0 ? c[k - 1] : ''; return /^[\d\/]*$/.test(v) ? '' : v; };
      const who = before(/^מס'? תיק$/), addr = before(/^ע\.מ\.$/), cut = addr.lastIndexOf(', ');
      if (who) r.lechvod = [who, ...(cut > 0 ? [addr.slice(0, cut), addr.slice(cut + 2)] : [addr])].filter(Boolean);
    }
    r.kind = /קבלה/.test(T) && !/חשבון (?:שכ"ט|שכר טרחה)/.test(T) ? 'kabala' : 'heshbon';
    return r;
  }

  const api = { readWord, readDoc, parseHeshbon, docText, docxText, unpack };
  if (typeof module !== 'undefined') module.exports = api; else root.DocRead = api;
})(this);
