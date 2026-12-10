# MARKET PIRATES — Hunt. Capture. Discover.

> El mundo es tu mapa. La información es tu tesoro.

Market Pirates es una plataforma colaborativa, geolocalizada y gamificada de **inteligencia de mercado**. Las personas exploran la ciudad, capturan publicidad del mundo presencial (vallas, paraderos, pantallas, metro, murales…), la clasifican por marca y formato, y ganan puntos que podrán canjear por estudios de mercado.

Construido en **Supabase Builder Day Santiago** (hackathon de 80 minutos).

## Flujo principal
1. Entras y ves el mapa de Santiago con los hallazgos de la comunidad.
2. **Capturar hallazgo** → tomas una foto (cámara del móvil) o subes una imagen.
3. Ubicación por **GPS** o tocando el mapa.
4. Indicas marca, formato publicitario, industria y notas.
5. Se guarda en Supabase y aparece al instante en el mapa (+10 pts, +5 con foto, +5 con GPS).

## Funcionalidades de Supabase utilizadas
- **Supabase Database (Postgres)**: tabla `findings` (marca, formato, lat/lng, fuente de ubicación, industria, notas, puntos, demo, fecha).
- **Row Level Security**: lectura pública; inserción pública restringida (sin `update` ni `delete`, `is_demo` debe ser `false`, puntos ≤ 30, largos de texto limitados con `check`).
- **Supabase Storage**: bucket público `findings` para las fotos (límite 1 MB, solo JPEG/PNG/WebP). Las imágenes se comprimen en el navegador a < 500 KB antes de subir.
- **Supabase Realtime**: los nuevos hallazgos de otras personas aparecen en vivo en el mapa.

## Stack
React + Vite (JavaScript), CSS propio, Leaflet + OpenStreetMap (tiles estándar con filtro oscuro), `@supabase/supabase-js`, API de geolocalización del navegador. Deploy en Vercel.

## Correr localmente
```bash
cp .env.example .env   # completa URL y publishable/anon key
npm install
npm run dev
```
Solo se usa la **publishable/anon key** en el frontend. Nunca se usa la service role key.

## Seguridad y limitaciones del MVP (honestas)
- No hay registro: el MVP usa una **política temporal de inserción pública** para la demo, restringida por RLS y `check constraints`. Riesgo: spam de registros/imagenes. **Desactivar o pasar a Supabase Auth anónimo después del concurso.**
- Los puntos personales se guardan en `localStorage` del dispositivo (sin cuentas).
- Los hallazgos marcados como "demo" son datos de ejemplo sembrados en Santiago.
- Proyecto Supabase aislado, sin datos personales ni comerciales confidenciales.

### SQL (resumen)
```sql
create table public.findings (
  id uuid primary key default gen_random_uuid(),
  brand text not null, ad_type text not null,
  latitude double precision not null, longitude double precision not null,
  image_url text, location_source text default 'manual' check (location_source in ('gps','manual')),
  industry text, notes text, points integer not null default 10,
  is_demo boolean not null default false, created_at timestamptz not null default now()
);
alter table public.findings enable row level security;
create policy "public read findings" on public.findings for select to anon, authenticated using (true);
create policy "public insert findings (demo)" on public.findings for insert to anon, authenticated
  with check (is_demo = false and points between 0 and 30);
```

## Visión
Investigaciones de mercado colaborativas, misiones patrocinadas, inteligencia competitiva, tendencias de consumo y validación de campañas en terreno.
