// Cloudflare Worker : lit une photo (רישיון רכב ou שיק) avec Claude et renvoie les champs en JSON.
// La clé d'API reste ici, côté serveur : variable secrète ANTHROPIC_API_KEY (Settings → Variables and Secrets).
const ALLOWED = ['https://jb6.github.io'];
const MODEL = 'claude-sonnet-5-5';
// Empreinte du jeton d'accès (dérivé du code d'entrée de la page). Sans le bon code, la fonction refuse.
const ACCESS_HASH = 'a7a018697efceaf80b7eafb942a862e99bb8a4a27a01e55e3ecfa1e47b6864b5';
const sha256 = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');

const PROMPTS = {
  permis: `The image is a photo of an Israeli vehicle registration document (רישיון רכב).
Read these fields and reply with only one JSON object, no other text:
{"rechev": "the vehicle number (field מספר רכב), digits only",
 "tozeret": "manufacturer and model as written, e.g. אקספנג P7 PLUS (fields תוצר / דגם / כינוי מסחרי)",
 "shana": "year of manufacture (שנת ייצור), or the year of מועד עליה לכביש if there is no such field",
 "baalim": "owner name (field בעלים)"}
Use "" for a field you cannot read with confidence. Do not confuse the vehicle number with the owner ID, the chassis number or the document number.`,
  check: `The image is a photo of an Israeli bank check (שיק / המחאה).
Read these fields and reply with only one JSON object, no other text:
{"payer": "name of the account holder printed on the check",
 "bank": "bank name in Hebrew, e.g. לאומי, הפועלים, דיסקונט, מזרחי טפחות",
 "branch": "branch number (סניף), digits only",
 "checkNo": "check number, digits only",
 "date": "date written on the check, as dd/mm/yyyy",
 "amount": "amount in digits, without currency"}
Use "" for a field you cannot read with confidence.`,
};

function cors(origin) {
  return {
    'Access-Control-Allow-Origin': ALLOWED.includes(origin) ? origin : ALLOWED[0],
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Access',
    'Access-Control-Max-Age': '86400',
  };
}
const json = (obj, status, origin) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...cors(origin) } });

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '';
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
    if (req.method !== 'POST') return json({ error: 'method' }, 405, origin);
    if (!ALLOWED.includes(origin)) return json({ error: 'origin' }, 403, origin);
    if ((await sha256(req.headers.get('X-Access') || '')) !== ACCESS_HASH) return json({ error: 'access' }, 401, origin);
    if (!env.ANTHROPIC_API_KEY) return json({ error: 'no_key' }, 500, origin);

    let body;
    try { body = await req.json(); } catch (e) { return json({ error: 'bad_json' }, 400, origin); }
    const prompt = PROMPTS[body.kind];
    const type = body.mediaType || 'image/jpeg';
    if (!prompt || typeof body.image !== 'string' || !/^image\/(jpeg|png|webp)$/.test(type)) return json({ error: 'bad_request' }, 400, origin);
    if (body.image.length > 7_000_000) return json({ error: 'too_large' }, 413, origin);

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env.MODEL || MODEL,
        max_tokens: 400,
        messages: [{ role: 'user', content: [
          { type: 'image', source: { type: 'base64', media_type: type, data: body.image } },
          { type: 'text', text: prompt },
        ] }],
      }),
    });
    if (!r.ok) return json({ error: 'claude', status: r.status }, 502, origin);
    const out = await r.json();
    const text = (out.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) return json({ error: 'no_json' }, 502, origin);
    try { return json({ ok: true, fields: JSON.parse(m[0]) }, 200, origin); } catch (e) { return json({ error: 'no_json' }, 502, origin); }
  },
};
