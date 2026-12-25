# Telegram Bot Integration — EDUCRAZY

## 1. Buat bot di Telegram
- Buka [@BotFather](https://t.me/botfather), kirim `/newbot`, ikuti langkahnya.
- Salin `BOT_TOKEN` yang diterima.

## 2. Siapkan database Supabase
Buka SQL Editor di proyek Supabase, jalankan seluruh isi file `supabase/schema.sql`.
Ini membuat tabel: `telegram_links`, `transaksi`, `bills`.

## 3. Variabel environment
Tambahkan ke `.env.local`:

```
TELEGRAM_BOT_TOKEN=123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

`NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` sudah ada.

## 4. Install dependensi
```
npm install node-telegram-bot-api
```

## 5. Inisialisasi tabel
```
node scripts/init-supabase.js
```

## 6. Jalankan bot
```
node scripts/telegram-bot.js
```
Bot akan polling pesan dan mengingatkan tagihan setiap 30 menit.

## 7. Hubungkan chat di aplikasi
- Buka halaman **Pengaturan** → card **Telegram Bot**.
- Masukkan `Chat ID` (lihat dari pesan `/start` di bot).
- Klik **Hubungkan**.

## 8. Catat pengeluaran via chat
Kirim ke bot:
```
kopi 20rb
makan siang 25rb
transport 18rb
```
Transaksi akan masuk ke halaman Keuangan / Dasbor.

## 9. Pengingat tagihan
Bot mengecek tagihan belum lunas yang jatuh tempo dalam 2 hari dan mengirim pengingat otomatis.
