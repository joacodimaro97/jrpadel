# Torneo JR — Gestión de torneo de pádel

Aplicación web (Next.js + Supabase) para reemplazar la planilla Excel del torneo por equipos.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Supabase (PostgreSQL + Auth)
- Deploy pensado para Vercel + Supabase free tier

## Arranque rápido

1. Creá un proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor**, ejecutá el contenido de `supabase/migrations/001_initial.sql`.
3. En **Authentication → Users**, creá el usuario administrador (email + password).
4. Copiá variables de entorno:

```bash
cp .env.example .env.local
```

Completá `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Settings → API).

5. Instalá y levantá:

```bash
npm install
npm run dev
```

- Vista pública: [http://localhost:3000](http://localhost:3000)
- Admin: [http://localhost:3000/admin](http://localhost:3000/admin)

## Deploy en Vercel

1. Subí el repo y conectalo a Vercel.
2. Configurá las mismas variables de entorno.
3. Deploy. No hace falta build command especial (`npm run build`).

## Funcionalidades

- Panel con resumen y próximos partidos
- CRUD de equipos (seed: Zona A / Zona B)
- Programación de partidos con detección de conflictos horarios y de equipo
- Segunda ronda con cruces automáticos (ganadores / perdedores)
- Carga de resultados (sin empates); ganador calculado en DB
- Puntuación **configurable por admin** (default 2 / 1 / 0,5)
- Tabla de posiciones calculada en vistas SQL (única fuente de verdad)

## Estructura

```
src/app/(public)/     # vistas públicas
src/app/admin/        # panel protegido
src/lib/actions/      # server actions (backend)
src/lib/supabase/     # clientes SSR
supabase/migrations/  # esquema SQL
```
