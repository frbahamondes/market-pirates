<img src="public/brand/logo-dark-bg.webp" alt="Market Pirates" width="360" />

# MARKET PIRATES — Hunt. Capture. Discover.

> El mundo es tu mapa. La información es tu tesoro.

Market Pirates es una plataforma colaborativa, geolocalizada y gamificada de **inteligencia de mercado**. Las personas exploran la ciudad, capturan publicidad del mundo presencial (vallas, paraderos, pantallas, metro, murales…), la clasifican por marca y formato, y ganan puntos que podrán canjear por estudios de mercado.

Construido en **Supabase Builder Day Santiago** (hackathon de 80 minutos).

## Qué puedes hacer
- **Explorar** (público): mapa de Santiago con los hallazgos de la comunidad, en vivo.
- **Capturar**: foto (cámara del móvil), GPS o punto en el mapa, marca, formato, industria y notas. Si no tienes sesión, el borrador (con foto) se guarda y continúa tras registrarte.
- **Ganar puntos**: 100 pts por hallazgo + 20 por cada dato opcional (foto, industria, notas). Calculados en el servidor. Si la misma marca y formato ya existe a ~50 m, cuenta como **confirmación** (+20 pts) en vez de hallazgo nuevo.
- **Misiones**: Cazadores de publicidad urbana, Retail Undercover y Fast Food Intelligence; el progreso se calcula desde tus hallazgos reales.
- **Treasure Room**: catálogo de recompensas. El **Radar de Publicidad Urbana** (1.000 pts) es un informe vivo con marcas, formatos, zonas y evidencias, separando datos reales de demo. El resto aparece como *Próximamente*.
- **My Pirate**: alias, saldo, hallazgos, historial de puntos y tesoros desbloqueados, desde cualquier dispositivo.

## Funcionalidades de Supabase utilizadas
- **Supabase Auth**: registro con correo + contraseña, alias, sesión persistente y recuperación de contraseña.
- **Database (Postgres)**: `findings`, `profiles`, `point_rules`, `point_transactions` (libro contable), `rewards`, `reward_unlocks`, `missions`.
- **Lógica segura en la base**: triggers que fijan `user_id` y calculan puntos al insertar un hallazgo (el cliente no decide puntos), índice único para no premiar dos veces el mismo hallazgo o misión, y funciones RPC `redeem_reward` (canje atómico con bloqueo por usuario) y `claim_mission`.
- **Row Level Security**: lectura pública del mapa; crear hallazgos y subir fotos solo con sesión; cada usuario ve solo sus transacciones y desbloqueos; nadie puede editar ni borrar saldos.
- **Storage**: bucket `findings` (1 MB máx., JPEG/PNG/WebP). Las fotos se comprimen en el navegador a < 500 KB.
- **Realtime**: los nuevos hallazgos aparecen en vivo en el mapa.

Las migraciones están en `supabase/migrations/`. Los valores de puntos se editan en la tabla `point_rules` y los costos en `rewards`.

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
- La confirmación de correo está desactivada para la demo (registro inmediato). Reactivarla en producción.
- Los hallazgos anteriores a las cuentas quedan sin dueño (`user_id` nulo); no se asignaron a nadie.
- El informe Radar usa datos públicos del mapa; el desbloqueo controla el acceso en la app.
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
