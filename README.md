# Documents — Fee Statement & Receipt Generator

**A browser-based tool that turns a vehicle registration document into a ready-to-send fee statement (חשבון שכ"ט), then turns that fee statement into a receipt (קבלה), downloadable as Word or PDF.** Built for an insurance assessor's office; works on phones and computers.

![Screenshot](docs/screenshot.png)

**How it works**
1. Upload a photo or PDF of the vehicle registration: the fields are filled in automatically by image data extraction, and stay editable.
2. Upload the fee statement (.doc, .docx or PDF): the receipt is generated from it.
3. Check the live preview of the document, then download it as .docx or PDF. Documents are generated in the browser.

**Tech**
- Static web app, no backend or accounts: vanilla JavaScript, HTML, CSS, Hebrew right-to-left UI, mobile-first
- Document parsing: pdf.js (PDF), JSZip (.docx), cfb (legacy .doc)
- Document generation: .docx built from scratch with JSZip, PDF rendering in the browser
- Security: access code; the letterhead contact details are encrypted with AES-GCM (key derived with PBKDF2 via the Web Crypto API) and only decrypted with the code
- Image data extraction through a small serverless endpoint

---

## Version française

Page web statique, sans serveur ni compte : elle tourne dans le navigateur (iPhone, Android, Mac, PC).
L'accès est protégé par un code ; les coordonnées de l'en-tête sont chiffrées (`lh.enc.js`) et ne s'ouvrent qu'avec ce code.

## Fichiers
- `index.html` — l'interface
- `docread.js` — lecture des .doc / .docx / PDF
- `docmake.js` — fabrication des .docx
- `sheet.js` — fabrication du PDF
- `lh.enc.js` — en-tête chiffré
- `vendor/` — cfb, JSZip, pdf.js
