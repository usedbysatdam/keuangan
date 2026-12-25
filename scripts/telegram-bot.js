/**
 * Telegram bot for EDUCRAZY expense capture + bill reminders.
 * Run separately:  node scripts/telegram-bot.js
 * Requires: npm install node-telegram-bot-api
 * Env: TELEGRAM_BOT_TOKEN, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
 */

import TelegramBot from 'node-telegram-bot-api';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// Load .env.local for standalone Node scripts
try {
  const envPath = resolve(dirname(fileURLToPath(import.meta.url)), '..', '.env.local');
  const lines = readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
} catch {
  // .env.local optional
}

const token = process.env.TELEGRAM_BOT_TOKEN;
const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

if (!token) {
  console.error('TELEGRAM_BOT_TOKEN not set. Add it to .env.local');
  process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

const pendingLink = new Set();

function formatRupiah(amount) {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

function parseMessage(text) {
  const clean = String(text || '').trim();
  if (!clean) return null;
  let body = clean.replace(/^(pesen|beli|bayar|tambah|catat|input|tambahkan)\s+/i, '').trim();

  const m = body.match(/(\d[\d.,]*)\s*(rb|jt|k|ribu|juta)?\b/i);
  if (!m) return null;

  let value = parseFloat(m[1].replace(/[.,]/g, ''));
  const suffix = (m[2] || '').toLowerCase();
  if (suffix === 'rb' || suffix === 'ribu') value *= 1000;
  else if (suffix === 'jt' || suffix === 'juta') value *= 1000000;
  else if (suffix === 'k') value *= 1000;

  const amount = Math.round(value);
  if (!amount || amount <= 0) return null;

  let name = body.replace(m[0], '').trim();
  name = name.replace(/^(untuk|ke|di|pada|pake|dari)\s+/i, '').trim();
  if (!name) name = 'Transaksi';

  return { name, amount };
}

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;
  pendingLink.add(chatId);
  bot.sendMessage(
    chatId,
    `Halo! 👋 Saya bot keuangan EDUCRAZY.

Langkah 1: Hubungkan chat ini di aplikasi EDUCRAZY.
- Buka Halaman Pengaturan
- Masukkan Chat ID: ${chatId}
- Klik tombol Hubungkan

Langkah 2: Catat pengeluaran lewat chat, contoh:
• "kopi 20rb"
• "makan siang 25rb"
• "transport 18rb"

Saya juga akan mengingatkan tagihan yang dekat jatuh tempo.`,
  );
});

bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const text = msg.text || '';

  if (text.startsWith('/')) return;

  const parsed = parseMessage(text);
  if (parsed) {
    try {
      const res = await fetch(`${baseUrl}/api/telegram/add-transaction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          name: parsed.name,
          amount: parsed.amount,
          type: 'expense',
          categoryId: 'lainnya',
          date: new Date().toISOString().slice(0, 10),
          note: 'Catatan via Telegram bot',
        }),
      });

      if (res.ok) {
        bot.sendMessage(
          chatId,
          `✅ Tercatat: ${parsed.name}\n${formatRupiah(parsed.amount)}`,
        );
      } else {
        bot.sendMessage(chatId, '❌ Gagal mencatat transaksi. Pastikan chat sudah dihubungkan di pengaturan.');
      }
    } catch {
      bot.sendMessage(chatId, '❌ Gagal terhubung ke server EDUCRAZY.');
    }
    return;
  }

  bot.sendMessage(
    chatId,
    'Saya belum paham. Coba format: "kopi 20rb" atau "makan siang 25rb".',
  );
});

// Bill reminder polling: every 30 minutes
setInterval(async () => {
  try {
    const res = await fetch(`${baseUrl}/api/telegram/bills`);
    const json = await res.json();
    const bills = json.bills || [];

    const now = new Date();
    for (const bill of bills) {
      const due = new Date(bill.due_date);
      const diffDays = (due - now) / (1000 * 60 * 60 * 24);
      if (diffDays >= 0 && diffDays <= 2) {
        await bot.sendMessage(
          bill.chat_id,
          `⏰ Pengingat tagihan: ${bill.name}\nJatuh tempo: ${bill.due_date}\nNominal: ${formatRupiah(bill.amount)}`,
        );
      }
    }
  } catch {
    // Silent fail; next interval will retry
  }
}, 30 * 60 * 1000);

console.log('EDUCRAZY Telegram bot running (polling)...');
