# لقيتها — Laqitouha

A lost & found website for Nouakchott, Mauritania. Arabic (RTL), French and English, light and dark mode.

**Stack:** Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres, Realtime, Storage)

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase URL and anon key
npm run dev
```

Without Supabase keys, the app runs in **demo mode**: 12 sample items stored in the browser's localStorage.

## Database

Paste `supabase.sql` into Supabase → SQL Editor → Run. It creates:

- `found_items`: public data only (type, neighborhood, first name, blurred preview, `returned`)
- `found_item_private`: full name on the item, finder phone, original photo path. No public access.
- `lost_reports`: insert-only
- `submit_found_item()` and `find_matches()`: security-definer functions. A phone number is only returned when type and name match.
- Realtime on `found_items`, a public `photos` bucket (tiny blurred previews) and a private `photos-private` bucket
- 12 demo items (3 already returned)

## Privacy

- Public photos are 32px previews, displayed blurred.
- Phone numbers are never readable through the public API. They appear only after a match.
- Only the first name written on an item is public.
