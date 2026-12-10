-- Ver README: tabla findings, RLS, bucket findings, realtime
create table public.findings (
  id uuid primary key default gen_random_uuid(),
  brand text not null check (char_length(brand) between 1 and 80),
  ad_type text not null check (char_length(ad_type) between 1 and 60),
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  image_url text check (image_url is null or char_length(image_url) <= 500),
  location_source text not null default 'manual' check (location_source in ('gps','manual')),
  industry text check (industry is null or char_length(industry) <= 60),
  notes text check (notes is null or char_length(notes) <= 280),
  points integer not null default 10,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.findings enable row level security;
create policy "public read findings" on public.findings for select to anon, authenticated using (true);
grant select, insert on public.findings to anon, authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('findings', 'findings', true, 1048576, array['image/jpeg','image/png','image/webp']);
create policy "public read finding photos" on storage.objects for select to anon, authenticated using (bucket_id = 'findings');
alter publication supabase_realtime add table public.findings;
