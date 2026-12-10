-- Solo usuarios autenticados pueden crear hallazgos y subir fotos.
drop policy if exists "public insert findings (demo)" on public.findings;
drop policy if exists "public upload finding photos" on storage.objects;
revoke insert on public.findings from anon;
create policy "auth upload finding photos" on storage.objects for insert to authenticated with check (bucket_id = 'findings');
