# StudySpace Online

A Next.js 15 starter connected to the user's Supabase project.

## Included now
- Arabic / English responsive dashboard.
- Email sign-up and sign-in through Supabase Auth.
- Private file upload for PDF, DOCX, PPTX and TXT (25 MB per file).
- Per-user file listing and deletion using Supabase Storage and Row Level Security.
- Supabase project URL and publishable key configured in `.env.local`.

## Still to implement
- Text extraction and page-level indexing for PDF/DOCX/PPTX.
- Embeddings and semantic retrieval.
- Server-side AI answer endpoint and citations to source file/page.
- Production deployment and end-to-end testing.

## Run locally
1. Install Node.js 20+.
2. Run `npm install`.
3. Run `npm run dev`.
4. Open http://localhost:3000.

## Supabase setup
Run `supabase/schema.sql` in the Supabase SQL Editor. Email provider should be enabled. Keep the storage bucket private. The publishable key is safe for browser use when Row Level Security policies are correctly configured. Never expose a Supabase secret/service-role key or an AI provider secret in client code.

## Deploy
Deploy the project to Vercel. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the Vercel project environment variables. Do not commit `.env.local` to a public Git repository.
