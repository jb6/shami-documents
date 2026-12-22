// PDF des documents : la page A4 est dessinée sur un canvas (le navigateur gère l'hébreu), puis mise dans un PDF
(function (root) {
  const W = 595.28, H = 841.89, SCALE = 3; // points, ~216 dpi
  const C = { navy: '#1C3166', ink: '#1A1D24', gray: '#5B6475', band: '#EEF2F8', rule: '#C9D2E3' };
  const FONT = 'Arimo, Arial, "Helvetica Neue", sans-serif';
  const L = 48, R = 547;

  const LH = () => root.LH || { heName: '', heSub: '', enName: '', enSub: '', he: [], en: [], email: '', osek: '' };
  function drawPage(kind, d, logoImg, scale, canvas) {
    const S = scale || SCALE;
    const c = canvas || document.createElement('canvas');
    c.width = Math.round(W * S); c.height = Math.round(H * S);
    const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.scale(S, S);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const t = (s, x, y, o = {}) => {
      s = String(s == null ? '' : s);
      g.font = `${o.bold ? 'bold ' : ''}${o.size || 11}px ${FONT}`;
      g.fillStyle = o.color || C.ink;
      g.direction = o.en ? 'ltr' : 'rtl';
      g.textAlign = o.align || (o.en ? 'left' : 'right');
      g.fillText(s, x, y);
      return g.measureText(s).width;
    };
    const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const hline = (x1, x2, y, col, w) => rect(Math.min(x1, x2), y, Math.abs(x2 - x1), w || 0.6, col || C.rule);
    const money = root.DocMake.money;

    // ---- en-tête ----
    t(LH().heName, R, 56, { size: 24, bold: true, color: C.navy });
    t(LH().heSub, R, 72, { size: 12, color: C.navy });
    t(LH().enName, L, 56, { size: 18, bold: true, color: C.navy, en: true });
    t(LH().enSub, L, 72, { size: 11, color: C.navy, en: true });
    hline(L, R, 80, C.navy, 1.2);
    const g8 = { size: 8.5, color: C.gray };
    const heL = (lab, txt, y) => { const w = t(lab, R, y, { ...g8, bold: true, color: C.navy }); t(txt, R - w - 6, y, g8); };
    const enL = (lab, txt, y) => { const w = t(lab, L, y, { ...g8, bold: true, color: C.navy, en: true }); t(txt, L + w + 6, y, { ...g8, en: true }); };
    LH().he.forEach(([c, a, tel], k) => { heL(c, a, 94 + 25 * k); t(tel, R, 105 + 25 * k, g8); });
    LH().en.forEach(([c, a, tel], k) => { enL(c, a, 94 + 25 * k); t(tel, L, 105 + 25 * k, { ...g8, en: true }); });
    const yMail = 93 + 25 * Math.max(LH().he.length, LH().en.length, 1);
    t(LH().email, W / 2, yMail, { ...g8, en: true, align: 'center' });
    hline(L, R, yMail + 6);

    // ---- destinataire + date / dossier ----
    const A = (d.lechvod || []).filter(Boolean);
    t('לכבוד', R - 7, 180, { size: 9.5, color: C.gray });
    t(A[0] || '', R - 7, 196, { size: 13, bold: true });
    t(A[1] || '', R - 7, 215, { size: 11 });
    t(A[2] || '', R - 7, 233, { size: 11 });
    rect(L, 172, 170, 70, C.band);
    [['תאריך', d.date, 192], ['מס\' תיק', d.tik, 213], ['ע.מ.', d.osek || LH().osek, 233]].forEach(([k, v, y]) => {
      t(k, L + 163, y, { size: 9.5, color: C.gray }); t(v, L + 7, y, { size: 11, bold: true, align: 'left' });
    });

    // ---- titre ----
    rect(L, 258, R - L, 32, C.band);
    const title = kind === 'kabala' ? 'קבלה זמנית מס\' ' + d.kabalaNo : 'חשבון שכ"ט מס\' ' + d.tik;
    t(title, R - 10, 280, { size: 16, bold: true, color: C.navy });
    if (kind === 'kabala') t('מקור', L + 10, 279, { size: 10, bold: true, color: C.navy, align: 'left' });
    t('א.ג.נ.,', R, 314, { size: 11 });

    const amounts = (y0, rows, totalLabel, total) => {
      // bloc compact, aligné à droite ; montants alignés sur les unités, juste à gauche des libellés
      const X0 = R - 310, XN = X0 + 105;
      t('פירוט', R - 10, y0, { size: 9.5, bold: true, color: C.gray }); t('סכום (₪)', XN, y0, { size: 9.5, bold: true, color: C.gray });
      hline(X0, R, y0 + 6);
      let y = y0 + 23;
      rows.forEach(([l, v, sep, b]) => {
        t(l, R - 10, y, { size: 11, bold: !!b }); t(v, XN, y, { size: 11, bold: !!b, en: true, align: 'right' });
        if (sep) hline(X0, R, y + 7); y += sep ? 24 : 19;
      });
      rect(X0, y - 13, R - X0, 25, C.navy);
      t(totalLabel, R - 10, y + 4, { size: 13, bold: true, color: '#fff' }); t(total, XN, y + 4, { size: 13, bold: true, color: '#fff' }); // RTL : le ₪ se place à gauche du montant
      return y + 12;
    };
    const signature = (y) => {
      t('בכבוד רב,', L + 160, y, { size: 11 });
      t(LH().heName, L + 160, y + 22, { size: 12, bold: true, color: C.navy });
      t(LH().heSub, L + 160, y + 35, { size: 10, color: C.gray });
    };

    if (kind === 'kabala') {
      t('פרטים', R - 3, 338, { size: 9.5, color: C.gray });
      t('תיק ' + d.tik + '   ·   רכב ' + (d.rechev || ''), R - 87, 338, { size: 11, bold: true });
      hline(L, R, 345);
      const y = amounts(374, [['סה"כ חייב במע"מ', money(d.net), false, true], ['מע"מ ' + d.vatRate + '%', money(d.vat)]], 'סה"כ', money(d.total) + ' ₪');
      rect(L, y + 14, R - L, 48, C.band);
      t('אופן התשלום', R - 10, y + 32, { size: 9.5, color: C.gray });
      t(d.payLine || '', R - 10, y + 51, { size: 12, bold: true });
      signature(y + 100);
    } else {
      const cw = 239.5, rc = R, lc = R - cw - 20;
      t('פרטי התיק', rc - 3, 338, { size: 10, bold: true, color: C.navy });
      t('פרטי הרכב והאירוע', lc - 3, 338, { size: 10, bold: true, color: C.navy });
      const right = [['המבוטח', d.mevutach], ['הסוכן', d.sochen], ['מקום הבדיקה', d.makom], ['תאריך הבדיקה', d.taarichBdika], ['תאריך הזמנה', d.taarichHazmana || 'אין']];
      const left = [['מספר רישוי', d.rechev], ['תוצר ודגם', d.tozeret], ['שנת ייצור', d.shnatYitzur], ['סוג הנזק', d.sugNezek]];
      for (let i = 0; i < 5; i++) {
        const y = 359 + i * 21;
        for (const [x0, pair] of [[rc, right[i]], [lc, left[i]]]) {
          if (!pair) continue;
          const [k, v] = pair;
          t(k, x0 - 3, y, { size: 9.5, color: C.gray }); t(v || '—', x0 - 87, y, { size: 11, bold: true });
          hline(x0, x0 - cw, y + 7);
        }
      }
      const y = amounts(476, [['שכר טרחה', money(d.schar)], ['צילומים', money(d.tzilumim)], ['הוצאות משרד', money(d.hotzaot), true], ['סה"כ ללא מע"מ', money(d.net), false, true], ['מע"מ ' + d.vatRate + '%', money(d.vat)]], 'סה"כ לתשלום', money(d.total) + ' ₪');
      t('חשבון זה אינו מהווה חשבונית מס. חשבונית מס תומצא לאחר קבלת התשלום.', R, y + 18, { size: 9.5, color: C.gray });
      signature(y + 58);
    }

    // ---- pied de page ----
    hline(L, R, 790);
    if (logoImg) g.drawImage(logoImg, L, 796, 34, 34);
    t('אגוד שמאי בטוח בישראל', R, 808, { size: 8, bold: true, color: C.navy });
    t('חבר בענפים כלי רכב, אש, אלמנטרי', R, 819, { size: 8, color: C.gray });
    t('THE ISRAEL LOSS ADJUSTERS ASSOCIATION M.L.A.A', L + 45, 808, { size: 8, bold: true, color: C.navy, en: true });
    t('Member of Motor Cars & Fire section', L + 45, 819, { size: 8, color: C.gray, en: true });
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
    obj(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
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

  async function makePdf(kind, d, logoImg) {
    try { await Promise.all(['11px Arimo', 'bold 11px Arimo'].map((f) => document.fonts.load(f, 'אבג Abc 123'))); } catch (e) {}
    return canvasToPdf(drawPage(kind, d, logoImg), root.DocMake.pack({ ...d, kind }), kind === 'kabala' ? 'קבלה ' + d.tik : 'חשבון שכט ' + d.tik);
  }
  root.Sheet = { makePdf, drawPage };
})(this);
