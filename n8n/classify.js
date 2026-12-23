// Normalise the payload sent by the Kipps Flow Builder API / Webhook node
// and decide whether the ticket must be escalated (damaged item, refund, wrong item, anger).
// Late delivery and simple questions are NOT escalated: they get a ticket and the follow-up.
const b = $json.body || $json;
const raw = String(b.problem || '');

// Normalise: lowercase, drop Devanagari nukta, strip punctuation/emoji,
// collapse letters repeated 3+ times ("tootttaaa" -> "toota"), squeeze spaces.
const norm = raw.toLowerCase()
  .replace(/\u093c/g, '')
  .replace(/[^a-z0-9\u0900-\u097f\s]/g, ' ')
  .replace(/([a-z])\1{2,}/g, '$1$1')
  .replace(/\s+/g, ' ')
  .trim();
// A second, looser form for Hinglish: double letters collapsed too ("toota" -> "tota").
const loose = norm.replace(/([a-z])\1+/g, '$1');

// Each rule: a label for the sheet and the patterns that trigger it.
const RULES = [
  ['damaged', [
    /\b(damaged?|broken|break|cracked?|crushed|smashed|torn|ripped|leak(ed|ing)?|spilled)\b/,
    /\b(tut|tot|tuta|tota|tuti|toti|tute|tote)\b/, /\btut\s*(g[ae]?y[ae]?|gai|gya|gyi)\b/,
    /\b(fat|phat|fata|phata|fati|phati)\b/, /\b(kharab|khrab|kharb|bekar|bakwas|ganda|gandi|sada|sadd?\s*g[ae]?y[ae]?|murj?ha|murjh?a\s*g[ae]?y[ae]?|gila|gela|bheeg|bhig)\b/,
    /(टूट|टुट|टूटा|टूटी|फट|खराब|ख़राब|बेकार|गंदा|सड़|मुरझा|गीला|भीग)/
  ]],
  ['wrong item', [
    /\b(wrong|incorrect|different|missing)\s+(item|product|order|flowers?|bouquet|colou?r|size)\b/,
    /\b(galat|glt|dusra|dusri|alag)\b/, /(गलत|ग़लत|दूसरा|दूसरी)/
  ]],
  ['refund', [
    /\b(refund|money back|return|replace(ment)?|chargeback)\b/,
    /\b(pais[ae]?|paisa|paise|rupay[ae]?)\s*(wapas|vapas|wapis|vapis|lautao)\b/, /\b(wapas|vapas)\s*(chahiye|chaiye|karo|do)\b/,
    /(रिफंड|रिफ़ंड|पैसे?\s*वापस|वापस\s*कर|बदल\s*दो)/
  ]],
  ['angry', [
    /\b(angry|furious|worst|terrible|pathetic|fraud|scam|cheat(ed|ing)?|complain(t)?|consumer court|disgusting)\b/,
    /\b(gussa|gusa|bakwaas|dhokha|dhoka|chor|faltu|ghatiya|bura)\b/,
    /(गुस्सा|धोखा|बकवास|घटिया|शिकायत|चोर)/
  ]]
];

const matched = [];
for (const [label, pats] of RULES) {
  if (pats.some(p => p.test(norm) || p.test(loose))) matched.push(label);
}
const escalate = matched.length > 0;

const now = new Date();
const ticketId = 'TKT-' + now.toISOString().slice(2, 10).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);

return [{ json: {
  ticket_id: ticketId,
  created_at: now.toISOString(),
  customer_name: b.name || '',
  whatsapp: b.phone || '',
  intent: b.intent || 'issue',
  order_id: b.order_id || '',
  problem: raw,
  escalate: escalate ? 'yes' : 'no',
  matched_keywords: matched.join(', '),
  status: escalate ? 'escalated' : 'open',
  resolved: ''
}}];
