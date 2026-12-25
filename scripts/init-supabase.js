/**
 * Helper to verify Supabase tables exist for Telegram bot integration.
 * Run the SQL in supabase/schema.sql via Supabase SQL Editor first.
 * Then run: node scripts/init-supabase.js
 */

import { createClient } from '@supabase/supabase-js';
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

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);

async function main() {
  try {
    const { data, error } = await supabase.from('telegram_links').select('count', { head: true });
    if (error) {
      console.error('Tables not ready. Run supabase/schema.sql in Supabase SQL Editor first.');
      console.error(error.message);
      process.exit(1);
    }
    console.log('Supabase tables ready: telegram_links, transactions, bills');
  } catch (err) {
    console.error('Failed to connect to Supabase:', err.message);
    process.exit(1);
  }
}

main();
