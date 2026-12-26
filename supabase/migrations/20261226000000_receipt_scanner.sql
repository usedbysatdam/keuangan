-- OCR Receipt Scanner schema, RLS, atomic save RPC, and private storage.
-- Safe to run on the existing EDUCRAZY Finance Tracker Supabase project:
-- it only adds new objects and does not modify existing transactions/bills rows.
--
-- Apply with Supabase CLI (`supabase db push`) or paste into SQL Editor.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table if not exists public.receipt_scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  transaction_id text not null unique references public.transactions (id) on delete cascade,
  client_token uuid,
  merchant_name text not null check (char_length(btrim(merchant_name)) between 2 and 100),
  merchant_normalized text not null,
  transaction_date date not null,
  transaction_time text,
  receipt_number text,
  category_id text not null check (
    category_id in ('makan', 'transport', 'hiburan', 'belanja', 'pendidikan', 'kesehatan', 'tagihan', 'lainnya')
  ),
  category_label text,
  payment_method text,
  subtotal numeric(14, 2),
  discount numeric(14, 2) not null default 0 check (discount >= 0),
  tax numeric(14, 2) not null default 0 check (tax >= 0),
  service_charge numeric(14, 2) not null default 0 check (service_charge >= 0),
  total_amount numeric(14, 2) not null check (total_amount > 0),
  currency text not null default 'IDR' check (currency = 'IDR'),
  type text not null default 'expense' check (type = 'expense'),
  image_path text,
  image_hash text,
  ocr_provider text,
  ocr_confidence numeric(5, 2) check (ocr_confidence is null or (ocr_confidence >= 0 and ocr_confidence <= 100)),
  parser_version text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint receipt_scans_client_token_unique unique (user_id, client_token)
);

create index if not exists receipt_scans_user_created_idx
  on public.receipt_scans (user_id, created_at desc);

create index if not exists receipt_scans_user_receipt_number_idx
  on public.receipt_scans (user_id, receipt_number)
  where receipt_number is not null;

create index if not exists receipt_scans_user_merchant_date_idx
  on public.receipt_scans (user_id, merchant_normalized, transaction_date);

create index if not exists receipt_scans_user_image_hash_idx
  on public.receipt_scans (user_id, image_hash)
  where image_hash is not null;

create table if not exists public.receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_scan_id uuid not null references public.receipt_scans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  item_name text not null check (char_length(btrim(item_name)) between 1 and 120),
  quantity numeric(12, 3) not null check (quantity > 0),
  unit_price numeric(14, 2) not null check (unit_price >= 0),
  total_price numeric(14, 2) not null check (total_price >= 0),
  position integer not null default 0 check (position >= 0),
  created_at timestamptz not null default now()
);

create index if not exists receipt_items_scan_position_idx
  on public.receipt_items (receipt_scan_id, position);

create index if not exists receipt_items_user_idx
  on public.receipt_items (user_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.receipt_scans enable row level security;
alter table public.receipt_items enable row level security;

revoke all on table public.receipt_scans from anon;
revoke all on table public.receipt_items from anon;
revoke all on table public.receipt_scans from authenticated;
revoke all on table public.receipt_items from authenticated;

-- Authenticated users can read only their own scans/items. Image path can be
-- cleared only on their own scan (used after deleting the stored object).
grant select on table public.receipt_scans to authenticated;
grant update (image_path, updated_at) on table public.receipt_scans to authenticated;
grant select on table public.receipt_items to authenticated;

drop policy if exists "receipt_scans_select_own" on public.receipt_scans;
create policy "receipt_scans_select_own"
  on public.receipt_scans
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "receipt_scans_update_own_image" on public.receipt_scans;
create policy "receipt_scans_update_own_image"
  on public.receipt_scans
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "receipt_items_select_own" on public.receipt_items;
create policy "receipt_items_select_own"
  on public.receipt_items
  for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.receipt_scans s
      where s.id = receipt_items.receipt_scan_id
        and s.user_id = (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- Atomic confirm RPC
-- Validates the editable payload again, enforces ownership, performs the
-- duplicate check, and inserts transactions + receipt_scans + receipt_items
-- in a single Postgres transaction. SECURITY DEFINER is required because
-- clients have no write grants on receipt tables; auth.uid() is still checked.
-- ---------------------------------------------------------------------------

create or replace function public.confirm_receipt_scan(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_receipt jsonb;
  v_client_token uuid;
  v_allow_duplicate boolean := false;
  v_merchant text;
  v_merchant_norm text;
  v_date_text text;
  v_date date;
  v_time text;
  v_receipt_number text;
  v_category_id text;
  v_category_label text;
  v_icon text;
  v_tile text;
  v_payment_method text;
  v_currency text;
  v_subtotal numeric;
  v_discount numeric;
  v_tax numeric;
  v_service numeric;
  v_total numeric;
  v_items jsonb;
  v_item jsonb;
  v_item_count integer;
  v_item_name text;
  v_item_qty numeric;
  v_item_unit numeric;
  v_item_total numeric;
  v_item_pos integer;
  v_image_path text;
  v_image_hash text;
  v_ocr_provider text;
  v_ocr_confidence numeric;
  v_parser_version text;
  v_scan_id uuid := gen_random_uuid();
  v_tx_id text := 'tx_' || replace(gen_random_uuid()::text, '-', '');
  v_tx_note text;
  v_tx_data jsonb;
  v_existing public.receipt_scans%rowtype;
  v_matches jsonb;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED' using errcode = 'P0001';
  end if;

  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then
    raise exception 'VALIDATION_FAILED: payload' using errcode = '23514';
  end if;

  v_receipt := p_payload -> 'receipt';
  if v_receipt is null or jsonb_typeof(v_receipt) <> 'object' then
    raise exception 'VALIDATION_FAILED: receipt' using errcode = '23514';
  end if;

  begin
    v_client_token := nullif(btrim(coalesce(p_payload ->> 'client_token', '')), '')::uuid;
  exception when others then
    v_client_token := null;
  end;

  v_allow_duplicate := coalesce((p_payload ->> 'allow_duplicate')::boolean, false);
  v_parser_version := nullif(btrim(coalesce(p_payload ->> 'parser_version', '')), '');

  -- Idempotent retry for the exact same scan session.
  if v_client_token is not null then
    select * into v_existing
    from public.receipt_scans
    where user_id = v_user_id and client_token = v_client_token
    limit 1;

    if found then
      select data into v_tx_data from public.transactions where id = v_existing.transaction_id;
      return jsonb_build_object(
        'duplicate_request', true,
        'receipt_scan_id', v_existing.id,
        'transaction_id', v_existing.transaction_id,
        'transaction', coalesce(v_tx_data, '{}'::jsonb),
        'receipt', jsonb_build_object(
          'id', v_existing.id,
          'merchant', v_existing.merchant_name,
          'transaction_date', v_existing.transaction_date,
          'transaction_time', v_existing.transaction_time,
          'receipt_number', v_existing.receipt_number,
          'category_id', v_existing.category_id,
          'category', v_existing.category_label,
          'payment_method', v_existing.payment_method,
          'subtotal', v_existing.subtotal,
          'discount', v_existing.discount,
          'tax', v_existing.tax,
          'service_charge', v_existing.service_charge,
          'total', v_existing.total_amount,
          'currency', v_existing.currency,
          'type', v_existing.type,
          'created_at', v_existing.created_at
        )
      );
    end if;
  end if;

  -- Validate editable fields.
  v_merchant := btrim(coalesce(v_receipt ->> 'merchant', ''));
  if char_length(v_merchant) < 2 or char_length(v_merchant) > 100 then
    raise exception 'VALIDATION_FAILED: merchant' using errcode = '23514';
  end if;
  v_merchant_norm := lower(regexp_replace(v_merchant, '\s+', ' ', 'g'));

  v_date_text := btrim(coalesce(v_receipt ->> 'transaction_date', ''));
  if v_date_text !~ '^\d{4}-\d{2}-\d{2}$' then
    raise exception 'VALIDATION_FAILED: transaction_date' using errcode = '23514';
  end if;
  begin
    v_date := v_date_text::date;
  exception when others then
    raise exception 'VALIDATION_FAILED: transaction_date' using errcode = '23514';
  end;
  -- Allow one day of tolerance for UTC/WIB server differences; the route
  -- already rejects dates after the user's local today.
  if v_date > ((now() at time zone 'Asia/Jakarta')::date + 1) then
    raise exception 'VALIDATION_FAILED: transaction_date' using errcode = '23514';
  end if;

  v_time := nullif(btrim(coalesce(v_receipt ->> 'transaction_time', '')), '');
  if v_time is not null and v_time !~ '^([01]\d|2[0-3]):[0-5]\d$' then
    raise exception 'VALIDATION_FAILED: transaction_time' using errcode = '23514';
  end if;

  v_receipt_number := nullif(upper(btrim(coalesce(v_receipt ->> 'receipt_number', ''))), '');
  if v_receipt_number is not null and char_length(v_receipt_number) > 60 then
    raise exception 'VALIDATION_FAILED: receipt_number' using errcode = '23514';
  end if;

  v_category_id := btrim(coalesce(v_receipt ->> 'category_id', ''));
  case v_category_id
    when 'makan' then
      v_category_label := 'Makan & Minuman'; v_icon := 'utensils'; v_tile := 'soft-orange';
    when 'transport' then
      v_category_label := 'Transportasi'; v_icon := 'bus'; v_tile := 'soft-blue';
    when 'hiburan' then
      v_category_label := 'Hiburan'; v_icon := 'ticket'; v_tile := 'soft-red';
    when 'belanja' then
      v_category_label := 'Belanja'; v_icon := 'shopping-bag'; v_tile := 'soft-blue';
    when 'pendidikan' then
      v_category_label := 'Pendidikan'; v_icon := 'book-open'; v_tile := 'soft-teal';
    when 'kesehatan' then
      v_category_label := 'Kesehatan'; v_icon := 'heart-pulse'; v_tile := 'soft-green';
    when 'tagihan' then
      v_category_label := 'Tagihan & Utilitas'; v_icon := 'receipt-text'; v_tile := 'soft-navy';
    when 'lainnya' then
      v_category_label := 'Lainnya'; v_icon := 'wallet'; v_tile := 'soft-navy';
    else
      raise exception 'VALIDATION_FAILED: category_id' using errcode = '23514';
  end case;

  v_payment_method := nullif(btrim(coalesce(v_receipt ->> 'payment_method', '')), '');
  if v_payment_method is not null and char_length(v_payment_method) > 60 then
    raise exception 'VALIDATION_FAILED: payment_method' using errcode = '23514';
  end if;

  v_currency := upper(coalesce(nullif(btrim(v_receipt ->> 'currency'), ''), 'IDR'));
  if v_currency <> 'IDR' then
    raise exception 'VALIDATION_FAILED: currency' using errcode = '23514';
  end if;

  if v_receipt ->> 'subtotal' is not null then
    v_subtotal := (v_receipt ->> 'subtotal')::numeric;
    if v_subtotal < 0 or v_subtotal > 1000000000000 then
      raise exception 'VALIDATION_FAILED: subtotal' using errcode = '23514';
    end if;
  end if;

  v_discount := coalesce((v_receipt ->> 'discount')::numeric, 0);
  v_tax := coalesce((v_receipt ->> 'tax')::numeric, 0);
  v_service := coalesce((v_receipt ->> 'service_charge')::numeric, 0);
  if v_discount < 0 or v_tax < 0 or v_service < 0 then
    raise exception 'VALIDATION_FAILED: negative amounts' using errcode = '23514';
  end if;

  if v_receipt ->> 'total' is null then
    raise exception 'VALIDATION_FAILED: total' using errcode = '23514';
  end if;
  v_total := round((v_receipt ->> 'total')::numeric, 2);
  if v_total <= 0 or v_total > 1000000000000 then
    raise exception 'VALIDATION_FAILED: total' using errcode = '23514';
  end if;

  v_items := coalesce(v_receipt -> 'items', '[]'::jsonb);
  if jsonb_typeof(v_items) <> 'array' then
    raise exception 'VALIDATION_FAILED: items' using errcode = '23514';
  end if;
  v_item_count := jsonb_array_length(v_items);
  if v_item_count > 200 then
    raise exception 'VALIDATION_FAILED: too many items' using errcode = '23514';
  end if;

  if v_item_count > 0 then
    for v_item in select value from jsonb_array_elements(v_items) loop
      if v_item is null or jsonb_typeof(v_item) <> 'object' then
        raise exception 'VALIDATION_FAILED: item' using errcode = '23514';
      end if;
      v_item_name := btrim(coalesce(v_item ->> 'name', ''));
      if char_length(v_item_name) < 1 or char_length(v_item_name) > 120 then
        raise exception 'VALIDATION_FAILED: item name' using errcode = '23514';
      end if;
      v_item_qty := (v_item ->> 'quantity')::numeric;
      v_item_unit := (v_item ->> 'unit_price')::numeric;
      v_item_total := (v_item ->> 'total_price')::numeric;
      if v_item_qty is null or v_item_qty <= 0 or v_item_qty > 100000 then
        raise exception 'VALIDATION_FAILED: item quantity' using errcode = '23514';
      end if;
      if v_item_unit is null or v_item_unit < 0 or v_item_total is null or v_item_total < 0 then
        raise exception 'VALIDATION_FAILED: item price' using errcode = '23514';
      end if;
    end loop;
  end if;

  -- Image metadata: optional, but path must live in the caller's own folder.
  v_image_path := nullif(btrim(coalesce(p_payload ->> 'receipt_image_path', '')), '');
  if v_image_path is not null then
    if split_part(v_image_path, '/', 1) <> v_user_id::text
       or position('..' in v_image_path) > 0
       or v_image_path !~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]+$' then
      raise exception 'VALIDATION_FAILED: receipt_image_path' using errcode = '23514';
    end if;
  end if;

  v_image_hash := nullif(lower(btrim(coalesce(p_payload ->> 'image_hash', ''))), '');
  if v_image_hash is not null and v_image_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'VALIDATION_FAILED: image_hash' using errcode = '23514';
  end if;

  v_ocr_provider := nullif(btrim(coalesce(p_payload ->> 'ocr_provider', '')), '');
  if v_ocr_provider is not null then
    v_ocr_provider := left(v_ocr_provider, 40);
  end if;

  if p_payload ->> 'ocr_confidence' is not null then
    v_ocr_confidence := (p_payload ->> 'ocr_confidence')::numeric;
    if v_ocr_confidence < 0 or v_ocr_confidence > 100 then
      raise exception 'VALIDATION_FAILED: ocr_confidence' using errcode = '23514';
    end if;
  end if;

  -- Duplicate detection inside the atomic save (race-safe enough for UI flow).
  if not v_allow_duplicate then
    select jsonb_agg(
      jsonb_build_object(
        'id', d.id,
        'merchant_name', d.merchant_name,
        'receipt_number', d.receipt_number,
        'transaction_date', d.transaction_date,
        'total_amount', d.total_amount,
        'transaction_id', d.transaction_id,
        'created_at', d.created_at,
        'reasons', to_jsonb(d.reasons)
      )
    )
    into v_matches
    from (
      select
        s.id,
        s.merchant_name,
        s.receipt_number,
        s.transaction_date,
        s.total_amount,
        s.transaction_id,
        s.created_at,
        array_remove(array[
          case when v_image_hash is not null and s.image_hash = v_image_hash then 'image' end,
          case when v_receipt_number is not null and upper(coalesce(s.receipt_number, '')) = v_receipt_number then 'receipt_number' end,
          case when s.merchant_normalized = v_merchant_norm
                    and s.transaction_date = v_date
                    and s.total_amount = v_total then 'merchant_date_total' end
        ], null) as reasons
      from public.receipt_scans s
      where s.user_id = v_user_id
        and (
          (v_image_hash is not null and s.image_hash = v_image_hash)
          or (v_receipt_number is not null and upper(coalesce(s.receipt_number, '')) = v_receipt_number)
          or (s.merchant_normalized = v_merchant_norm
              and s.transaction_date = v_date
              and s.total_amount = v_total)
        )
      order by s.created_at desc
      limit 5
    ) d;

    if v_matches is not null and jsonb_array_length(v_matches) > 0 then
      return jsonb_build_object(
        'duplicate_request', true,
        'duplicate_matches', v_matches
      );
    end if;
  end if;

  v_tx_note := concat_ws(
    ' · ',
    'Scan struk',
    nullif(v_payment_method, ''),
    nullif(v_receipt_number, '')
  );

  v_tx_data := jsonb_build_object(
    'id', v_tx_id,
    'name', v_merchant,
    'amount', v_total,
    'type', 'expense',
    'categoryId', v_category_id,
    'categoryLabel', v_category_label,
    'icon', v_icon,
    'tile', v_tile,
    'date', v_date_text,
    'note', v_tx_note,
    'receiptScanId', v_scan_id::text,
    'merchantName', v_merchant,
    'receiptNumber', v_receipt_number,
    'paymentMethod', v_payment_method
  );

  begin
    insert into public.transactions (id, chat_id, data)
    values (v_tx_id, null, v_tx_data);

    insert into public.receipt_scans (
      id, user_id, transaction_id, client_token,
      merchant_name, merchant_normalized, transaction_date, transaction_time,
      receipt_number, category_id, category_label, payment_method,
      subtotal, discount, tax, service_charge, total_amount, currency, type,
      image_path, image_hash, ocr_provider, ocr_confidence, parser_version
    ) values (
      v_scan_id, v_user_id, v_tx_id, v_client_token,
      v_merchant, v_merchant_norm, v_date, v_time,
      v_receipt_number, v_category_id, v_category_label, v_payment_method,
      v_subtotal, v_discount, v_tax, v_service, v_total, v_currency, 'expense',
      v_image_path, v_image_hash, v_ocr_provider, v_ocr_confidence, v_parser_version
    );

    if v_item_count > 0 then
      v_item_pos := 0;
      for v_item in select value from jsonb_array_elements(v_items) loop
        insert into public.receipt_items (
          receipt_scan_id, user_id, item_name, quantity, unit_price, total_price, position
        ) values (
          v_scan_id,
          v_user_id,
          btrim(v_item ->> 'name'),
          (v_item ->> 'quantity')::numeric,
          round((v_item ->> 'unit_price')::numeric, 2),
          round((v_item ->> 'total_price')::numeric, 2),
          v_item_pos
        );
        v_item_pos := v_item_pos + 1;
      end loop;
    end if;
  exception
    when unique_violation then
      -- Concurrent retry with the same client_token: return the winner.
      if v_client_token is not null then
        select * into v_existing
        from public.receipt_scans
        where user_id = v_user_id and client_token = v_client_token
        limit 1;
        if found then
          select data into v_tx_data from public.transactions where id = v_existing.transaction_id;
          return jsonb_build_object(
            'duplicate_request', true,
            'receipt_scan_id', v_existing.id,
            'transaction_id', v_existing.transaction_id,
            'transaction', coalesce(v_tx_data, '{}'::jsonb),
            'receipt', jsonb_build_object(
              'id', v_existing.id,
              'merchant', v_existing.merchant_name,
              'transaction_date', v_existing.transaction_date,
              'transaction_time', v_existing.transaction_time,
              'receipt_number', v_existing.receipt_number,
              'category_id', v_existing.category_id,
              'category', v_existing.category_label,
              'payment_method', v_existing.payment_method,
              'subtotal', v_existing.subtotal,
              'discount', v_existing.discount,
              'tax', v_existing.tax,
              'service_charge', v_existing.service_charge,
              'total', v_existing.total_amount,
              'currency', v_existing.currency,
              'type', v_existing.type,
              'created_at', v_existing.created_at
            )
          );
        end if;
      end if;
      raise;
  end;

  return jsonb_build_object(
    'duplicate_request', false,
    'receipt_scan_id', v_scan_id,
    'transaction_id', v_tx_id,
    'transaction', v_tx_data,
    'receipt', jsonb_build_object(
      'id', v_scan_id,
      'merchant', v_merchant,
      'transaction_date', v_date_text,
      'transaction_time', v_time,
      'receipt_number', v_receipt_number,
      'category_id', v_category_id,
      'category', v_category_label,
      'icon', v_icon,
      'tile', v_tile,
      'payment_method', v_payment_method,
      'subtotal', v_subtotal,
      'discount', v_discount,
      'tax', v_tax,
      'service_charge', v_service,
      'total', v_total,
      'currency', v_currency,
      'type', 'expense',
      'items', v_items,
      'image_path', v_image_path,
      'notes', v_tx_note
    )
  );
end;
$$;

revoke all on function public.confirm_receipt_scan(jsonb) from public;
revoke all on function public.confirm_receipt_scan(jsonb) from anon;
grant execute on function public.confirm_receipt_scan(jsonb) to authenticated;

-- ---------------------------------------------------------------------------
-- Private receipt image bucket + per-user object policies
-- Objects live at "<auth.uid()>/<filename>.jpg".
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'receipt-images',
  'receipt-images',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "receipt_images_select_own" on storage.objects;
create policy "receipt_images_select_own"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'receipt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "receipt_images_insert_own" on storage.objects;
create policy "receipt_images_insert_own"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'receipt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "receipt_images_update_own" on storage.objects;
create policy "receipt_images_update_own"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'receipt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'receipt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "receipt_images_delete_own" on storage.objects;
create policy "receipt_images_delete_own"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'receipt-images'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
