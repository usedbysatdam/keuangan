/**
 * Parse Indonesian Telegram expense message.
 * Examples: "kopi 20rb", "makan siang 25000", "beli pulsa 50k", "transport 18rb"
 * Returns { name, amount, categoryId, type } or null.
 */
export function parseTelegramMessage(text) {
  const clean = String(text || '').trim();
  if (!clean) return null;

  // Strip common command-ish prefixes
  let body = clean.replace(/^(pesen|beli|bayar|tambah|catat|input|tambahkan)\s+/i, '').trim();

  // Match amount with Indonesian suffixes: 20rb, 20 rb, 20000, 1.5jt, 50k
  const amountMatch = body.match(/(\d[\d.,]*)\s*(rb|jt|k|ribu|juta)?\b/i);
  if (!amountMatch) return null;

  let value = parseFloat(amountMatch[1].replace(/[.,]/g, ''));
  const suffix = (amountMatch[2] || '').toLowerCase();
  if (suffix === 'rb' || suffix === 'ribu') value *= 1000;
  else if (suffix === 'jt' || suffix === 'juta') value *= 1000000;
  else if (suffix === 'k') value *= 1000;

  const amount = Math.round(value);
  if (!amount || amount <= 0) return null;

  let name = body.replace(amountMatch[0], '').trim();
  name = name.replace(/^(untuk|ke|di|pada|pake|dari)\s+/i, '').trim();
  if (!name) name = 'Transaksi';

  return { name, amount, categoryId: 'lainnya', type: 'expense' };
}
