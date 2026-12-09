-- Jalankan skrip ini di Supabase SQL Editor (Project -> SQL Editor -> New Query)

create table if not exists public.pos_users (
  id text primary key,
  username text unique not null,
  password text not null,
  name text not null,
  role text not null check (role in ('kasir', 'admin', 'manajer')),
  shift text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pos_inventory (
  id text primary key,
  kind text not null check (kind in ('menu', 'bahan')),
  code text,
  name text not null,
  category text not null,
  price integer not null default 0,
  stock integer not null default 0,
  min_stock integer not null default 0,
  unit text,
  status text,
  banner_bg text,
  recipe jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.pos_sales (
  id text primary key,
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null,
  tax integer not null,
  total integer not null,
  created_at timestamptz not null default now()
);

-- Seed akun demo awal
insert into public.pos_users (id, username, password, name, role, shift)
values
  ('usr-kasir-01', 'kasir_01', 'kasir123', 'Rina Sari', 'kasir', 'Shift Pagi (07:00 - 15:00)'),
  ('usr-admin-01', 'admin', 'admin123', 'Budi Santoso', 'admin', 'Akses Sistem Penuh'),
  ('usr-manajer-01', 'manajer', 'manajer123', 'Dewi Lestari', 'manajer', 'Manajer Operasional')
on conflict (id) do nothing;

-- Seed menu & stok bahan baku awal
insert into public.pos_inventory (id, kind, code, name, category, price, stock, min_stock, unit, status, banner_bg, recipe)
values
  ('MN01', 'menu', 'AL', 'Aren Latte', 'Espresso Based', 24000, 18, 0, null, 'Tersedia', '#7B4F30', '[{"ingredientId":"BH01","quantity":18},{"ingredientId":"BH02","quantity":150},{"ingredientId":"BH03","quantity":30},{"ingredientId":"BH06","quantity":1}]'::jsonb),
  ('MN02', 'menu', 'CL', 'Caffe Latte', 'Espresso Based', 25000, 20, 0, null, 'Tersedia', '#9F785A', '[{"ingredientId":"BH01","quantity":18},{"ingredientId":"BH02","quantity":180},{"ingredientId":"BH06","quantity":1}]'::jsonb),
  ('BH01', 'bahan', null, 'Biji Kopi Arabika', 'Bahan Baku', 0, 4500, 1500, 'gram', null, null, '[]'::jsonb),
  ('BH02', 'bahan', null, 'Susu UHT Full Cream', 'Bahan Baku', 0, 1200, 2000, 'ml', null, null, '[]'::jsonb),
  ('MN03', 'menu', 'ES', 'Espresso', 'Espresso Based', 18000, 25, 0, null, 'Tersedia', '#4F2E18', '[{"ingredientId":"BH01","quantity":18},{"ingredientId":"BH06","quantity":1}]'::jsonb),
  ('MN04', 'menu', 'AM', 'Americano', 'Espresso Based', 20000, 24, 0, null, 'Tersedia', '#3A322D', '[{"ingredientId":"BH01","quantity":18},{"ingredientId":"BH06","quantity":1}]'::jsonb),
  ('MN05', 'menu', 'ML', 'Matcha Latte', 'Non-Coffee', 26000, 15, 0, null, 'Tersedia', '#5F8066', '[{"ingredientId":"BH04","quantity":12},{"ingredientId":"BH02","quantity":180},{"ingredientId":"BH06","quantity":1}]'::jsonb),
  ('MN06', 'menu', 'CR', 'Croissant', 'Pastry', 22000, 1, 0, null, 'Tersedia', '#7E6752', '[]'::jsonb),
  ('BH03', 'bahan', null, 'Gula Aren Cair', 'Bahan Baku', 0, 2800, 1000, 'ml', null, null, '[]'::jsonb),
  ('BH04', 'bahan', null, 'Bubuk Matcha Uji', 'Bahan Baku', 0, 450, 500, 'gram', null, null, '[]'::jsonb),
  ('BH05', 'bahan', null, 'Sirup Vanilla', 'Bahan Baku', 0, 1500, 500, 'ml', null, null, '[]'::jsonb),
  ('BH06', 'bahan', null, 'Cup 12oz + Lid', 'Bahan Baku', 0, 320, 100, 'pcs', null, null, '[]'::jsonb)
on conflict (id) do nothing;
