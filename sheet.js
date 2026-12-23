// PDF des documents : la page A4 est dessinée sur un canvas (le navigateur gère l'hébreu), puis mise dans un PDF
(function (root) {
  const W = 595.28, H = 841.89, SCALE = 4; // points, ~288 dpi
  const C = { navy: '#000080', ink: '#000080', gray: '#000080', rule: '#A9A9BE', link: '#000080' };
  const HEAD = '#000080', BODY = '#0A0A48'; // papier à en-tête et signature ; texte du document
  const tone = (c) => { C.navy = C.ink = C.gray = c; FONT = c === HEAD ? PAPER : TEXT; };
  const TEXT = 'Nis, "Frank Ruhl Libre", FrankRuehl, "Times New Roman", serif', PAPER = '"Times New Roman", Tinos, serif'; // texte du document ; papier à en-tête et signature, comme l'en-tête d'origine
  let FONT = TEXT;
  const L = 50, R = 545;

  const LH = () => root.LH || { heName: '', heSub: '', enName: '', enSub: '', he: [], en: [], email: '', osek: '' };
  function drawPage(kind, d, logoImg, scale, canvas) {
    const S = scale || SCALE;
    const c = canvas || document.createElement('canvas');
    c.width = Math.round(W * S); c.height = Math.round(H * S);
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.scale(S, S);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    // max : largeur disponible ; un texte trop long est légèrement réduit pour ne rien recouvrir
    const t = (s, x, y, o = {}) => {
      s = String(s == null ? '' : s);
      let z = o.size || 11;
      const font = () => { g.font = `${o.bold ? 'bold ' : o.regular ? '400 ' : '500 '}${z}px ${FONT}`; };
      font();
      if (o.max) while (z > 6 && g.measureText(s).width > o.max) { z -= 0.25; font(); }
      g.fillStyle = o.color || C.ink;
      g.direction = o.en ? 'ltr' : 'rtl';
      g.textAlign = o.align || (o.en ? 'left' : 'right');
      g.fillText(s, x, y);
      return g.measureText(s).width;
    };
    // valeur sur une ligne, ou sur deux si elle est vraiment trop longue
    const val = (s, x, y, max) => {
      s = String(s || '—'); g.font = `bold 9px ${FONT}`;
      if (g.measureText(s).width <= max) return t(s, x, y, { size: 10.5, bold: true, max });
      const w = s.split(' '); let a = '';
      while (w.length > 1 && g.measureText((a + ' ' + w[0]).trim()).width <= max) a = (a + ' ' + w.shift()).trim();
      if (!a) return t(s, x, y, { size: 9, bold: true, max });
      t(a, x, y - 5.6, { size: 9, bold: true, max }); t(w.join(' '), x, y + 3.6, { size: 9, bold: true, max });
    };
    const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const hline = (x1, x2, y, col, w) => rect(x1, y, x2 - x1, w || 0.6, col || C.rule);
    const vline = (x, y1, y2) => rect(x, y1, 0.6, y2 - y1, C.rule);
    const money = root.DocMake.money;
    const kab = kind === 'kabala';
    const gray = (size) => ({ size, color: C.gray });

    // ---- en-tête ----
    tone(HEAD);
    t(LH().heName, R, 58, { size: 27, bold: true, color: C.navy });
    t(LH().heSub, R, 75.5, { ...gray(14) });
    t(LH().enName, L, 58, { size: 23, bold: true, color: C.navy, en: true });
    t(LH().enSub, L, 75.5, { ...gray(14), en: true });
    hline(L, R, 88, C.navy, 1.4);
    // un bloc de deux lignes par bureau (adresse, puis téléphones), l'hébreu à droite et l'anglais à gauche
    const two = LH().he.length > 1, y0 = two ? 102.5 : 104, dy = two ? 11 : 13.5, gap = 33, my = two ? 124.5 : 117.5;
    const office = (o, x, i, en) => {
      t([o[0], o[1]].filter(Boolean).join(' · '), x, y0 + i * gap, { ...gray(9), en, max: two ? 185 : 240 });
      t(o[2], x, y0 + dy + i * gap, { ...gray(9), en, max: 180 });
    };
    LH().he.slice(0, 2).forEach((o, i) => office(o, R, i, false));
    LH().en.slice(0, 2).forEach((o, i) => office(o, L, i, true));
    // adresse e-mail : présentée comme un lien (et cliquable dans le PDF)
    if (LH().email) {
      g.font = `500 9px ${FONT}`; const lab = 'E-mail: ', a = g.measureText(lab).width, b = g.measureText(LH().email).width, x0 = W / 2 - (a + b) / 2;
      t(lab, x0, my, { ...gray(9), en: true }); t(LH().email, x0 + a, my, { size: 9, color: C.link, en: true });
      hline(x0 + a, x0 + a + b, my + 1.7, C.link, 0.5);
      c.mailBox = [x0 + a, my - 9.5, x0 + a + b, my + 3.5];
    }

    // ---- titre ----
    tone(BODY);
    t(kab ? 'קבלה זמנית' : 'חשבון שכ"ט', W / 2, 188, { size: 22, bold: true, color: C.navy, align: 'center' });
    t('מס\' ' + ((kab ? d.kabalaNo : d.tik) || ''), W / 2, 207, { size: 13, bold: true, align: 'center' });
    if (kab) {
      g.strokeStyle = C.navy; g.lineWidth = 1; g.strokeRect(L + 0.5, 170, 54, 21);
      t(d.copy ? 'העתק' : 'מקור', L + 27.5, 184.5, { size: 11, bold: true, color: C.navy, align: 'center' });
    }

    // ---- destinataire + date / dossier ----
    const A = (d.lechvod || []).filter(Boolean);
    let y = 226;
    hline(L, R, y, C.navy, 1);
    t('לכבוד', R, y + 18, gray(9));
    t(A[0] || '', R, y + 35, { size: 13.5, bold: true, max: 236 });
    t(A.slice(1).join(', '), R, y + 51, { size: 10.5, max: 236 });
    vline(R - 248, y + 8, y + 58);
    [['תאריך', d.date], ['מס\' תיק', d.tik], ['ע.מ.', d.osek || LH().osek]].forEach(([k, v], i) => {
      t(k, R - 262, y + 18 + i * 17, gray(9.5)); t(v, R - 344, y + 18 + i * 17, { size: 11, bold: true, max: 150 }); // mêmes colonnes que « פרטי הרכב »
    });
    y += 66; hline(L, R, y);

    // ---- détails ----
    if (kab) {
      y += 24;
      const w = (R - L) / 3;
      [['תיק', d.tik], ['רכב', d.rechev], ['תוצר ודגם', d.tozeret]].forEach(([k, v], i) => {
        const x = R - i * w - (i ? 14 : 0);
        t(k, x, y, gray(9)); t(v || '—', x, y + 16, { size: 11.5, bold: true, max: w - 24 });
        if (i) vline(R - i * w, y - 9, y + 19);
      });
      y += 32; hline(L, R, y); y += 28;
    } else {
      const x2 = R - 262;
      y += 24;
      t('פרטי התיק', R, y, { size: 10.5, bold: true, color: C.navy });
      t('פרטי הרכב', x2, y, { size: 10.5, bold: true, color: C.navy });
      const right = [['המבוטח', d.mevutach], ['הסוכן', d.sochen], ['מקום הבדיקה', d.makom], ['תאריך הבדיקה', d.taarichBdika]];
      const left = [['מספר רישוי', d.rechev], ['תוצר ודגם', d.tozeret], ['שנת ייצור', d.shnatYitzur], ['סוג הנזק', d.sugNezek]];
      y += 7;
      right.forEach((r, i) => {
        for (const [x, pair, w] of [[R, r, 238], [x2, left[i], 233]]) {
          if (!pair) continue;
          t(pair[0], x, y + 14, gray(9.5)); val(pair[1], x - 82, y + 14, w - 82);
          hline(x - w, x, y + 20.5);
        }
        y += 20.5;
      });
      y += 26;
    }

    // ---- montants ----
    const XN = L + 108;
    const rows = kab ? [['סה"כ חייב במע"מ', d.net], ['מע"מ ' + d.vatRate + '%', d.vat]]
      : [['שכר טרחה', d.schar], ['צילומים', d.tzilumim], ['הוצאות משרד', d.hotzaot], ['סה"כ ללא מע"מ', d.net, true], ['מע"מ ' + d.vatRate + '%', d.vat]];
    t('פירוט', R, y, { ...gray(9.5), bold: true }); t('סכום (₪)', XN, y, { ...gray(9.5), bold: true });
    y += 7; hline(L, R, y, C.navy, 1);
    rows.forEach(([k, v, b]) => {
      t(k, R, y + 15.5, { size: 11, bold: b }); t(money(v), XN, y + 15.5, { size: 11, bold: b, en: true, align: 'right' });
      y += 22; hline(L, R, y);
    });
    t(kab ? 'סה"כ' : 'סה"כ לתשלום', XN + 18, y + 26, { size: 14, bold: true, color: C.navy, align: 'left' }); // juste à côté du montant
    // RTL : le ₪ se place à gauche du montant
    const tw = t(money(d.total) + ' ₪', XN, y + 26, { size: 16, bold: true, color: C.navy, max: XN - L });
    hline(XN - tw, XN, y + 30.7, C.navy, 0.8); hline(XN - tw, XN, y + 32.9, C.navy, 0.8); // double trait : total final
    y += 38;
    // bas de page : même intervalle entre le total, la phrase, la signature et le pied de page
    const FOOT = 775, under = y - 4.5, gapY = (FOOT - under - (kab ? 30 : 9.5) - 50) / 3;
    y = under + gapY;
    if (kab) {
      y += 9;
      const pw = t('אופן התשלום', R, y, { size: 13, bold: true }); hline(R - pw, R, y + 3, C.navy, 0.7);
      y += 19;
      t(root.DocMake.stop(d.payLine), R, y, { size: 10.5, regular: true, max: R - L });
    } else {
      y += 7.5;
      t('חשבון זה אינו מהווה חשבונית מס. חשבונית מס תומצא לאחר קבלת התשלום.', R, y, { size: 10.5, regular: true, max: R - L });
    }

    // ---- signature ----
    tone(HEAD);
    const sy = y + 2 + gapY + 7.5 + 34;
    t('בכבוד רב,', L + 170, sy - 34, { size: 10.5 });
    t(LH().heName, L + 136, sy - 8, { size: 14, bold: true, color: C.navy });
    t(LH().heSub, L + 136, sy + 6.5, { ...gray(11), bold: true });

    // ---- pied de page ----
    tone(HEAD);
    hline(L, R, FOOT, C.navy, 1);
    if (logoImg) g.imageSmoothingQuality = 'high', g.drawImage(logoImg, L, 781, 46, 46);
    t('ISRAEL ADJUSTERS ASSOCIATION', L + 57, 801, { size: 9.2, bold: true, color: C.navy, en: true });
    t('Member of the Motor and Property branches', L + 57, 814, { ...gray(9), en: true });
    t('איגוד השמאים בישראל', R, 801, { size: 12.2, bold: true, color: C.navy });
    t('חבר בענפים: רכב ורכוש', R, 814.5, gray(10.3));
    return c;
  }

  // PDF minimal : une page A4 contenant une image JPEG
  function canvasToPdf(canvas, meta, title) {
    const b64 = canvas.toDataURL('image/jpeg', 0.93).split(',')[1];
    const bin = atob(b64); const img = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) img[i] = bin.charCodeAt(i);
    const enc = new TextEncoder(); const parts = []; const offs = []; let len = 0;
    const push = (x) => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); body(); push('\nendobj\n'); };
    push('%PDF-1.4\n');
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    obj(1, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'));
    obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R${canvas.mailBox ? ` /Annots [<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${canvas.mailBox[0].toFixed(1)} ${(H - canvas.mailBox[3]).toFixed(1)} ${canvas.mailBox[2].toFixed(1)} ${(H - canvas.mailBox[1]).toFixed(1)}] /A << /S /URI /URI (mailto:${String(LH().email).replace(/[()\\]/g, '')}) >> >>]` : ''} >>`));
    obj(4, () => { push(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`); push(img); push('\nendstream'); });
    obj(5, () => push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`));
    const u16 = (str) => '<FEFF' + Array.from(String(str || '')).map((c) => { const n = c.codePointAt(0); return n > 0xffff ? '003F' : n.toString(16).padStart(4, '0').toUpperCase(); }).join('') + '>';
    obj(6, () => push(`<< /Title ${u16(title)} /Keywords (${meta || ''}) >>`));
    const xref = len;
    let x = 'xref\n0 7\n0000000000 65535 f \n';
    for (let n = 1; n <= 6; n++) x += String(offs[n]).padStart(10, '0') + ' 00000 n \n';
    push(x + `trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  const fonts = async () => { try { await Promise.all(['400 ', '500 ', 'bold '].map((w) => w + '14px "Frank Ruhl Libre"').concat(['400 14px Nis', 'bold 14px Nis', '400 14px Tinos', 'bold 14px Tinos']).map((f) => document.fonts.load(f, 'אבג Abc 123 ₪'))); } catch (e) {} };
  async function makePdf(kind, d, logoImg) {
    await fonts();
    return canvasToPdf(drawPage(kind, d, logoImg), root.DocMake.pack({ ...d, kind }), kind === 'kabala' ? 'קבלה ' + d.tik : 'חשבון שכט ' + d.tik);
  }
  root.Sheet = { makePdf, drawPage, fonts };
})(this);
