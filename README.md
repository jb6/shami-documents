# Fee statements & receipts for a car damage assessor's office

A web tool that turns a photo of a vehicle registration into a fee statement (חשבון שכ"ט), then turns that statement into a receipt (קבלה), as PDF or Word. The whole office shares one list and can work at the same time, on computers and phones.

**Live:** https://jb6.github.io/shami-documents/ (access code required) · **Interface:** Hebrew, right to left

![Home screen, with sample data](docs/screenshot.png)

## What it does

1. **Fee statement:** upload a photo or PDF of the registration. The fields fill in automatically and stay editable.
2. **Receipt:** pick the statement in the list, or upload the file. A photo of the cheque fills in the payment details.
3. **Shared list:** statements waiting for a receipt, full history, and search by file number, name or plate.
4. **Excel export:** history by month or year, with prices, VAT and totals.

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (GitHub Pages)"]
    UI["index.html<br/>screens, list, sync"]
    GEN["sheet.js · docmake.js<br/>PDF · Word"]
    READ["docread.js<br/>reads PDF · DOC · DOCX"]
    LOCAL[("localStorage<br/>local copy + send queue")]
  end
  subgraph Cloud["Cloudflare"]
    W["Worker<br/>checks the access code"]
    D1[("D1 database<br/>shared list, receipt numbers")]
  end
  AI["Image data extraction"]
  UI --> GEN
  UI --> READ
  UI <--> LOCAL
  UI <-->|"HTTPS + access token"| W
  W <--> D1
  W -->|"registration or cheque photo"| AI
```

- **Front end:** plain JavaScript, HTML and CSS. No framework and no build step.
- **Back end:** one small Cloudflare Worker with a D1 (SQLite) database. Its code is kept outside this repository.
- **Documents are made in the browser.** The PDF is drawn on a canvas. The Word and Excel files are written directly as Open XML and zipped with JSZip.

## Technical decisions

| Problem | Solution |
| --- | --- |
| Two people take a receipt number at the same moment | One atomic SQL update (`SET n = ? WHERE n < ?`): only one of them gets the number |
| Two people start the same document | The first one reserves it for 3 minutes; the second is warned |
| Two people change the same record | Each record has a revision number. An update applies only if the revision has not changed; otherwise it re-reads, merges and retries |
| Keeping every device up to date cheaply | Each device asks only for records newer than the last revision it saw |
| No internet | Work continues on the local copy. Changes wait in a queue and are sent later. A receipt number used twice offline is reported |
| A mistake in automatic reading | Extracted values are only suggestions: they are highlighted and can be edited before the document is made |

## Security and privacy

- The access token is derived from the code with PBKDF2 (310,000 rounds). The Worker stores only a hash of it and checks it on every request for data.
- The letterhead details in this public repository are encrypted with AES-GCM and open only with the code.
- Cheque details are never stored online; they stay on the device that made the receipt.
- Logging out removes the shared list from the device, except unsent changes and receipts made there.

## Files

| File | Role |
| --- | --- |
| `index.html` | Interface, calculations, shared list, sync, Excel export, help |
| `sheet.js` | Page layout, live preview and PDF |
| `docmake.js` | Word files |
| `docread.js` | Reads existing statements and receipts (PDF, DOC, DOCX) |
| `config.js` | Address of the online service |
| `lh.enc.js`, `lh2.enc.js` | Encrypted letterhead |
| `vendor/` | pdf.js, JSZip, CFB (old .doc files), heic-to (iPhone photos) |

## Run it locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. An access code is needed, and the online service accepts only the published site.

---

© 2026 Joyce Bessis
