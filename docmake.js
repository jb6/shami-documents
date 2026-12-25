// Fabrication des documents Word (.docx) — חשבון שכ"ט et קבלה
(function (root) {
  const C = { navy: '000080', ink: '000080', gray: '000080', rule: 'A9A9BE', link: '000080' };
  const HEAD = '000080', BODY = '07075E'; // papier à en-tête et signature ; texte du document
  const tone = (c) => { C.navy = C.ink = C.gray = c; };
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const LH = () => root.LH || { heName: '', heSub: '', enName: '', enSub: '', he: [], en: [], email: '', osek: '', creator: '' };
  const money = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('en-US', { minimumFractionDigits: Math.round(n * 100) % 100 ? 2 : 0, maximumFractionDigits: 2, useGrouping: true }));
  const SERIF = 'Times New Roman'; // nom du cabinet : présente sur tous les ordinateurs, avec l'hébreu
  const tw = (pt) => Math.round(pt * 20); // points -> twips

  function run(text, o = {}) {
    // le signe ₪ en Arial, plus net, à la hauteur des chiffres
    if (!o.nis && String(text || '').includes('₪')) return String(text).split(/(₪)/).filter(Boolean).map((x) => run(x, x === '₪' ? { ...o, font: 'Arial', size: (o.size || 11) * (o.size >= 14 ? 0.88 : 0.94), nis: true } : o)).join('');
    const sz = Math.round((o.size || 11) * (o.font || o.size >= 14 ? 1 : 1.06) * 2);
    return `<w:r><w:rPr><w:rFonts w:ascii="${o.font || 'Times New Roman'}" w:hAnsi="${o.font || 'Times New Roman'}" w:cs="${o.font || 'Times New Roman'}"/>` +
      (o.bold ? '<w:b/><w:bCs/>' : '') + `<w:color w:val="${o.color || C.ink}"/>` +
      `<w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/>` + (o.u ? `<w:u w:val="${o.u === true ? 'single' : o.u}"/>` : '') + (o.ltr ? '' : '<w:rtl/>') +
      `</w:rPr><w:t xml:space="preserve">${esc(text)}</w:t></w:r>`;
  }
  // align : 'start' = droite en hébreu (gauche en LTR), 'center', 'end' = gauche en hébreu (droite en LTR)
  // Dans un paragraphe bidi, Word lit jc="left" comme le début de la ligne (la droite).
  function para(runs, o = {}) {
    const jc = o.align === 'center' ? 'center' : (o.align === 'end' ? 'right' : 'left');
    const sp = `<w:spacing w:before="${tw(o.before || 0)}" w:after="${tw(o.after || 0)}" w:line="240" w:lineRule="auto"/>`;
    const r = (Array.isArray(runs) ? runs : [runs]).join('');
    return `<w:p><w:pPr>${o.ltr ? '<w:bidi w:val="0"/>' : '<w:bidi/>'}${sp}${o.ind ? `<w:ind w:left="${tw(o.ind)}"/>` : ''}<w:jc w:val="${jc}"/></w:pPr>${r}</w:p>`;
  }
  const P = (text, o = {}) => para(run(text, o), o);
  const keep = (x) => x.replace(/<w:pPr>/g, '<w:pPr><w:keepNext/>'); // reste sur la même page que la suite
  const border = (side, color, sz) => `<w:${side} w:val="single" w:sz="${sz}" w:space="0" w:color="${color}"/>`;
  // cellule : { c: contenu, fill, bottom: couleur du filet, bsz, box: cadre, side: filet vertical au début, span, vAlign }
  function table(cols, rows, o = {}) {
    const grid = cols.map((w) => `<w:gridCol w:w="${tw(w)}"/>`).join('');
    const body = rows.map((row) => {
      let i = 0;
      return '<w:tr><w:trPr><w:cantSplit/></w:trPr>' + row.map((cell) => {
        const x = typeof cell === 'string' ? { c: cell } : cell || {};
        const n = x.span || 1;
        const wdt = cols.slice(i, i + n).reduce((a, c) => a + c, 0); i += n;
        const b = x.dbl ? `<w:tcBorders><w:bottom w:val="double" w:sz="6" w:space="0" w:color="${x.dbl}"/></w:tcBorders>` : x.box ? `<w:tcBorders>${['top', 'left', 'bottom', 'right'].map((q) => border(q, x.box, 8)).join('')}</w:tcBorders>`
          : x.bottom || x.side ? `<w:tcBorders>${x.side ? border('left', x.side, 4) : ''}${x.bottom ? border('bottom', x.bottom, x.bsz || 4) : ''}</w:tcBorders>` : '';
        return `<w:tc><w:tcPr><w:tcW w:w="${tw(wdt)}" w:type="dxa"/>${n > 1 ? `<w:gridSpan w:val="${n}"/>` : ''}${b}${x.fill ? `<w:shd w:val="clear" w:color="auto" w:fill="${x.fill}"/>` : ''}<w:vAlign w:val="${x.vAlign || 'center'}"/></w:tcPr>${x.c || P('')}</w:tc>`;
      }).join('') + '</w:tr>';
    }).join('');
    const h = o.pad == null ? 4 : o.pad, v = o.vpad == null ? 2 : o.vpad;
    return `<w:tbl><w:tblPr><w:bidiVisual/>${o.jc ? `<w:jc w:val="${o.jc}"/>` : ''}<w:tblW w:w="${tw(cols.reduce((a, b) => a + b, 0))}" w:type="dxa"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="${tw(v)}" w:type="dxa"/><w:left w:w="${tw(h)}" w:type="dxa"/><w:bottom w:w="${tw(v)}" w:type="dxa"/><w:right w:w="${tw(h)}" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${body}</w:tbl>`;
  }
  const W = 499; // largeur utile (pt)
  const spacer = (pt) => `<w:p><w:pPr><w:bidi/><w:spacing w:before="0" w:after="0" w:line="${tw(pt)}" w:lineRule="exact"/></w:pPr></w:p>`;
  // Filet pleine largeur : bordure de paragraphe. Deux tableaux ne doivent jamais se suivre directement,
  // sinon Word et Pages les fusionnent et décalent les colonnes.
  const rule = (pt, color, sz, side = 'bottom') => `<w:p><w:pPr><w:pBdr>${border(side, color, sz)}</w:pBdr><w:bidi/><w:spacing w:before="0" w:after="0" w:line="${tw(pt)}" w:lineRule="exact"/></w:pPr></w:p>`;
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
  const wrap = (tag, inner) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:${tag} ${NS}>${inner}</w:${tag}>`;

  // ---- en-tête ----
  function headerXml() {
    const g = { size: 9, color: C.gray }, l = { ...g, ltr: true };
    const offices = (list, st) => list.slice(0, 2).map((o, i) => P([o[0], o[1]].filter(Boolean).join(' · '), { ...st, before: i ? 12 : 0 }) + P(o[2], { ...st, before: list.length > 1 ? 1 : 3 })).join('') || P('');
    const two = LH().he.length > 1, va = two ? 'center' : 'bottom';
    const names = table([W / 2, W / 2], [[
      { c: P(LH().heName, { font: SERIF, size: 27, bold: true, color: C.navy }) + P(LH().heSub, { font: SERIF, size: 14, color: C.gray }), vAlign: 'bottom' },
      { c: P(LH().enName, { font: SERIF, size: 23, bold: true, color: C.navy, ltr: true }) + P(LH().enSub, { font: SERIF, size: 14, color: C.gray, ltr: true }), vAlign: 'bottom' }]], { pad: 0, vpad: 2 });
    const addr = table(two ? [187, 125, 187] : [184, 131, W - 315], [[
      { c: offices(LH().he, g), vAlign: va },
      { c: para([run('E-mail: ', l), `<w:hyperlink r:id="rIdMail">${run(LH().email, { ...l, color: C.link, u: true })}</w:hyperlink>`], { ltr: true, align: 'center' }), vAlign: va },
      { c: offices(LH().en, l), vAlign: va }]], { pad: 0, vpad: 5 });
    return wrap('hdr', spacer(6) + names + rule(7, C.navy, 12) + addr + spacer(two ? 10 : 2));
  }
  const field = (code, o) => ['begin', 0, 'separate', 1, 'end'].map((q) => run('', o).replace(/<w:t .*<\/w:t>/, q === 0 ? `<w:instrText xml:space="preserve"> ${code} </w:instrText>` : q === 1 ? '<w:t>1</w:t>' : `<w:fldChar w:fldCharType="${q}"/>`)).join('');
  function footerXml(pageNo) {
    const g = { size: 9, color: C.gray };
    const he = P('איגוד השמאים בישראל', { ...g, size: 11.8, bold: true, color: C.navy }) + P('חבר בענפים: רכב ורכוש', { ...g, size: 10, before: 1 });
    const en = P('ISRAEL ADJUSTERS ASSOCIATION', { ...g, bold: true, color: C.navy, ltr: true }) + P('Member of the Motor and Property branches', { ...g, ltr: true, before: 2 });
    const E = 46 * 12700;
    const logo = `<w:p><w:pPr><w:bidi/><w:jc w:val="right"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${E}" cy="${E}"/><wp:docPr id="2" name="Logo"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="2" name="logo.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${E}" cy="${E}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    const no = pageNo ? para([run('עמוד ', g), field('PAGE', g), run(' מתוך ', g), field('NUMPAGES', g)], { align: 'center' }) : '';
    return wrap('ftr', no + rule(2, C.navy, 8) + table([210, 232, 57], [[{ c: he }, { c: en }, { c: logo }]], { pad: 0, vpad: 4 }) + spacer(1));
  }

  // ---- corps ----
  const stop = (x) => String(x || '').trim().replace(/\.?$/, (m, i, all) => (all ? '.' : '')); // phrase terminée par un point
  function titleBlock(text, no, badge) {
    const h = P(text, { size: 22, bold: true, color: C.navy, align: 'center' }) + P('מס\' ' + (no || ''), { size: 13, bold: true, before: 1, align: 'center' });
    const box = `<w:pBdr>${['top', 'left', 'bottom', 'right'].map((q) => `<w:${q} w:val="single" w:sz="8" w:space="3" w:color="${C.navy}"/>`).join('')}</w:pBdr>`;
    const stamp = badge ? P(badge, { size: 11, bold: true, color: C.navy, align: 'center' }).replace('<w:pPr>', '<w:pPr>' + box).replace('<w:jc ', '<w:ind w:left="100" w:right="100"/><w:jc ') : P('');
    return table([60, W - 120, 60], [[{ c: P('') }, { c: h }, { c: stamp }]], { pad: 0, vpad: 0 }) + rule(14, C.navy, 8);
  }
  function infoBlock(d) {
    const L = (d.lechvod || []).filter(Boolean);
    const to = [P('לכבוד', { size: 9, color: C.gray }), P(L[0] || '', { size: 13.5, bold: true }), P(L.slice(1).join(', '), { size: 10.5 })];
    const kv = [['תאריך', d.date], ['מס\' תיק', d.tik], ['ע.מ.', d.osek || LH().osek]];
    return spacer(6) + table([246, 14, 82, 157], kv.map(([k, v], i) => [{ c: to[i] }, { c: P(''), side: C.rule },
      { c: P(k, { size: 9.5, color: C.gray }) }, { c: P(v, { size: 11, bold: true }) }]), { pad: 0, vpad: 3.2 }) + rule(6, C.rule, 4);
  }
  function amounts(rows, totalLabel, total) {
    const M = 82, A = 260, N = W - 2 * M - A, line = { bottom: C.rule }, no = { c: P('') }; // marge, libellé, montant, marge : aligné sur les colonnes du dessus
    const tr = [[no, { c: P('פירוט', { size: 9.5, bold: true, color: C.gray }), bottom: C.navy, bsz: 8 }, { c: P('סכום (₪)', { size: 9.5, bold: true, color: C.gray }), bottom: C.navy, bsz: 8 }, no]];
    rows.forEach(([l, v, b]) => tr.push([no, { c: P(l, { size: 11, bold: !!b }), ...line }, { c: P(v, { size: 11, bold: !!b }), ...line }, no]));
    // double trait sous le montant : bordure de cellule (un soulignement se casserait au changement de police du ₪)
    const ts = 16, TW = Math.min(N, [...total].reduce((a, c) => a + (/\d/.test(c) ? 0.5 : c === '₪' ? 0.74 : 0.25), 0) * ts + 1.5);
    const bar = [[no, { c: P(totalLabel, { size: 14, bold: true, color: C.navy }) }, { c: P(total, { size: ts, bold: true, color: C.navy }), dbl: C.navy }, { c: P('') }]];
    return keep(table([M, A, N, M], tr, { pad: 0, vpad: 3.8 }) + spacer(6)) + table([M, A, TW, W - M - A - TW], bar, { pad: 0, vpad: 2 });
  }
  function signature(gap) {
    tone(HEAD);
    const s = P('בכבוד רב,', { size: 10.5, after: 9 });
    const n = P(LH().heName, { font: SERIF, size: 13.5, bold: true, color: C.navy }) + P(LH().heSub, { font: SERIF, size: 10.5, bold: true, color: C.gray });
    tone(BODY);
    return keep(spacer(gap)) + table([W - 170, 34, 136], [[{ c: P('') }, { c: s, span: 2 }], [{ c: P('') }, { c: P('') }, { c: n }]], { pad: 0, vpad: 0 }) + spacer(1);
  }
  // textes longs, qui passent sur deux lignes : espacements réduits pour rester sur une page
  function squeeze(d, inv) {
    const L = d.lechvod || [];
    const q = [[L[0], 28], [L.slice(1).join(', '), 40], [d.tozeret, 26]].concat(inv ? [[d.mevutach, 24], [d.sochen, 24], [d.makom, 24], [d.sugNezek, 26]] : []);
    const n = q.filter(([x, max]) => String(x || '').length > max).length;
    return inv ? (n > 3 ? 0.35 : n > 1 ? 0.6 : 1) : 1 - n * 0.12;
  }
  function bodyHeshbon(d) {
    const row = (k, v) => [{ c: P(k, { size: 9.5, color: C.gray }), bottom: C.rule }, { c: P(v || '—', { size: 10.5, bold: true }), bottom: C.rule }];
    const right = [['המבוטח', d.mevutach], ['הסוכן', d.sochen], ['מקום הבדיקה', d.makom], ['תאריך הבדיקה', d.taarichBdika]];
    const left = [['מספר רישוי', d.rechev], ['תוצר ודגם', d.tozeret], ['שנת ייצור', d.shnatYitzur], ['סוג הנזק', d.sugNezek]];
    const head = (x) => ({ c: P(x, { size: 10.5, bold: true, color: C.navy }), span: 2 });
    const grid = [[head('פרטי התיק'), { c: P('') }, head('פרטי הרכב')]];
    right.forEach((q, i) => grid.push([...row(...q), { c: P('') }, ...(left[i] ? row(...left[i]) : [{ c: P('') }, { c: P('') }])]));
    const k = squeeze(d, true);
    return titleBlock('חשבון שכ"ט', d.tik) + infoBlock(d) + spacer(10 * k) +
      table([82, 157, 21, 82, 157], grid, { pad: 0, vpad: 3.6 * (k < 1 ? 0.7 : 1) }) + spacer(14 * k) +
      amounts([['שכר טרחה', money(d.schar)], ['צילומים', money(d.tzilumim)], ['הוצאות משרד', money(d.hotzaot)], ['סה"כ ללא מע"מ', money(d.net), true], ['מע"מ ' + d.vatRate + '%', money(d.vat)]], 'סה"כ לתשלום', money(d.total) + ' ₪') +
      keep(P('חשבון זה אינו מהווה חשבונית מס. חשבונית מס תומצא לאחר קבלת התשלום.', { size: 10.5, before: 35 * k })) + signature(37 * k);
  }
  function bodyKabala(d) {
    const cell = (k, v) => ({ c: P(k, { size: 9, color: C.gray }) + P(v || '—', { size: 11.5, bold: true, before: 2 })});
    const gap = (side) => ({ c: P(''), side });
    const facts = table([W / 3, 14, W / 3 - 14, 14, W / 3 - 14], [[cell('תיק', d.tik), gap(C.rule), cell('רכב', d.rechev), gap(C.rule), cell('תוצר ודגם', d.tozeret)]], { pad: 0, vpad: 1 });
    const end = (pt) => rule(pt, C.rule, 4);
    return titleBlock('קבלה זמנית', d.kabalaNo, d.copy ? 'העתק' : 'מקור') + infoBlock(d) + spacer(14) + facts + end(12) + spacer(18) +
      amounts([['סה"כ חייב במע"מ', money(d.net)], ['מע"מ ' + d.vatRate + '%', money(d.vat)]], 'סה"כ', money(d.total) + ' ₪') +
      keep(P('אופן התשלום', { size: 13, bold: true, before: 69 * squeeze(d), u: true }) + P(stop(d.payLine), { size: 10.5, before: 5 })) + signature(74 * squeeze(d));
  }
  const documentXml = (body) => wrap('document', '<w:body>' + body +
    '<w:sectPr><w:headerReference w:type="default" r:id="rIdHdr"/><w:footerReference w:type="default" r:id="rIdFtr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="2800" w:right="960" w:bottom="1660" w:left="960" w:header="440" w:footer="440" w:gutter="0"/><w:bidi/></w:sectPr></w:body>');
  const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-US" w:bidi="he-IL"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:pPr><w:bidi/></w:pPr></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/></w:style></w:styles>';

  async function makeDocx(kind, d, JSZip, logoPng) {
    const z = new JSZip();
    const ct = 'application/vnd.openxmlformats-officedocument.wordprocessingml';
    const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    const rels = (x) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${x}</Relationships>`;
    z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${ct}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${ct}.styles+xml"/><Override PartName="/word/header1.xml" ContentType="${ct}.header+xml"/><Override PartName="/word/footer1.xml" ContentType="${ct}.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
    z.file('_rels/.rels', rels('<Relationship Id="rId1" Type="' + R + '/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>'));
    z.file('docProps/core.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${esc(kind === 'kabala' ? 'קבלה ' + d.tik : 'חשבון שכט ' + d.tik)}</dc:title><dc:creator>${esc(LH().creator || '')}</dc:creator><dc:description>${pack({ ...d, kind })}</dc:description></cp:coreProperties>`);
    z.file('word/_rels/document.xml.rels', rels(`<Relationship Id="rIdStyles" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rIdHdr" Type="${R}/header" Target="header1.xml"/><Relationship Id="rIdFtr" Type="${R}/footer" Target="footer1.xml"/>`));
    z.file('word/_rels/footer1.xml.rels', rels(`<Relationship Id="rIdLogo" Type="${R}/image" Target="media/logo.png"/>`));
    z.file('word/_rels/header1.xml.rels', rels(`<Relationship Id="rIdMail" Type="${R}/hyperlink" Target="mailto:${esc(LH().email)}" TargetMode="External"/>`));
    z.file('word/styles.xml', STYLES);
    tone(HEAD);
    z.file('word/header1.xml', headerXml());
    z.file('word/footer1.xml', footerXml(d.pageNo));
    z.file('word/media/logo.png', logoPng);
    tone(BODY);
    z.file('word/document.xml', documentXml(kind === 'kabala' ? bodyKabala(d) : bodyHeshbon(d)));
    return z.generateAsync({ type: typeof window === 'undefined' ? 'nodebuffer' : 'blob', mimeType: ct + '.document' });
  }

  // données du document, gardées dans le fichier pour pouvoir le relire exactement
  function pack(d) {
    const keep = ['kind', 'tik', 'date', 'osek', 'lechvod', 'mevutach', 'taarichMikre', 'sugNezek', 'sochen', 'makom', 'taarichBdika', 'rechev', 'tozeret', 'shnatYitzur', 'schar', 'tzilumim', 'hotzaot', 'net', 'vat', 'total', 'vatRate', 'kabalaNo', 'copy', 'kab'];
    const o = {}; keep.forEach((k) => { if (d[k] != null) o[k] = d[k]; });
    const json = JSON.stringify(o);
    const b64 = typeof Buffer !== 'undefined' ? Buffer.from(json, 'utf8').toString('base64') : btoa(unescape(encodeURIComponent(json)));
    return 'YAGEN1:' + b64;
  }
  const api = { makeDocx, money, pack, stop };
  if (typeof module !== 'undefined') module.exports = api; else root.DocMake = api;
})(this);
