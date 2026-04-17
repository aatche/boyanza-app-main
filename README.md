# Pizza Lab

A pizza dough experimentation tracker. Log bakes, manage recipes with 44 dough variables, follow step-by-step making sessions, and generate AI-optimized experiments.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Styling**: Tailwind CSS 4 + shadcn/ui
- **Backend**: Supabase (Postgres, Auth, Storage)
- **AI**: Google Gemini (audio transcription + experiment generation)
- **Package Manager**: pnpm

## Getting Started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

Copy `.env.example` to `.env` and fill in your keys:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=
```

## Database

The Supabase schema is in `supabase/migrations/001_initial_schema.sql`.
