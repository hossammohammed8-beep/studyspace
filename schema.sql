-- Run this in Supabase SQL Editor.
create extension if not exists vector;
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  storage_path text not null,
  file_type text,
  page_count integer default 0,
  created_at timestamptz default now()
);
create table if not exists public.document_chunks (
  id bigserial primary key,
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  page_number integer,
  content text not null,
  embedding vector(1536),
  created_at timestamptz default now()
);
create index if not exists document_chunks_embedding_idx on public.document_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
create policy "Users manage own documents" on public.documents for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own chunks" on public.document_chunks for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create or replace function public.match_document_chunks(query_embedding vector(1536), match_count int default 8)
returns table (chunk_id bigint, document_id uuid, page_number int, content text, similarity float)
language sql stable as $$
  select c.id, c.document_id, c.page_number, c.content,
         1 - (c.embedding <=> query_embedding) as similarity
  from public.document_chunks c
  where c.user_id = auth.uid()
  order by c.embedding <=> query_embedding
  limit match_count;
$$;


-- Private file storage: each signed-in user can access only their own folder.
insert into storage.buckets (id, name, public)
values ('study-files', 'study-files', false)
on conflict (id) do nothing;

create policy "Users upload own study files" on storage.objects
for insert to authenticated
with check (bucket_id = 'study-files' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users read own study files" on storage.objects
for select to authenticated
using (bucket_id = 'study-files' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users update own study files" on storage.objects
for update to authenticated
using (bucket_id = 'study-files' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'study-files' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete own study files" on storage.objects
for delete to authenticated
using (bucket_id = 'study-files' and (storage.foldername(name))[1] = auth.uid()::text);
