-- Store multiple named official match links per match.
-- Keep the legacy matches.official_website_url column for backwards compatibility.
create table if not exists public.match_official_links (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  label text not null,
  url text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint match_official_links_label_not_blank check (btrim(label) <> ''),
  constraint match_official_links_url_http check (url ~* '^https?://')
);

create index if not exists match_official_links_match_id_idx
  on public.match_official_links(match_id, created_at);

alter table public.match_official_links enable row level security;

drop policy if exists match_official_links_select on public.match_official_links;
create policy match_official_links_select
  on public.match_official_links
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1 from public.assignments a
      where a.match_id = match_official_links.match_id
        and a.collector_id = (select auth.uid())
    )
  );

drop policy if exists match_official_links_insert on public.match_official_links;
create policy match_official_links_insert
  on public.match_official_links
  for insert
  to authenticated
  with check (
    public.is_admin()
    or exists (
      select 1 from public.assignments a
      where a.match_id = match_official_links.match_id
        and a.collector_id = (select auth.uid())
    )
  );

drop policy if exists match_official_links_update on public.match_official_links;
create policy match_official_links_update
  on public.match_official_links
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists match_official_links_delete on public.match_official_links;
create policy match_official_links_delete
  on public.match_official_links
  for delete
  to authenticated
  using (public.is_admin());

grant select, insert, update, delete on public.match_official_links to authenticated;

-- Preserve the existing single URL as the first named link.
insert into public.match_official_links (match_id, label, url)
select m.id, 'Official Match', btrim(m.official_website_url)
from public.matches m
where m.official_website_url is not null
  and btrim(m.official_website_url) <> ''
  and btrim(m.official_website_url) ~* '^https?://'
  and not exists (
    select 1 from public.match_official_links l
    where l.match_id = m.id and l.url = btrim(m.official_website_url)
  );
