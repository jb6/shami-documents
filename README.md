# Documents — חשבון שכ"ט וקבלה

Page web statique, sans serveur ni compte : elle tourne dans le navigateur (iPhone, Android, Mac, PC).
L'accès est protégé par un code ; les coordonnées de l'en-tête sont chiffrées (`lh.enc.js`) et ne s'ouvrent qu'avec ce code.

## Fichiers
- `index.html` — l'interface
- `docread.js` — lecture des .doc / .docx / PDF
- `docmake.js` — fabrication des .docx
- `sheet.js` — fabrication du PDF
- `lh.enc.js` — en-tête chiffré
- `vendor/` — cfb, JSZip, pdf.js
- `worker/` — fonction Cloudflare qui lit les photos avec Claude (clé d'API côté serveur, accès par jeton)
