-- StudyAI foundation. Keep per-student records scoped to auth.uid().
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  school_year text not null default '',
  subjects text[] not null default '{}',
  plan text not null default 'free' check (plan in ('free','premium')),
  subscription_status text not null default 'inactive',
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (now() at time zone 'utc')::date,
  questions integer not null default 0,
  summaries integer not null default 0,
  primary key (user_id, usage_date)
);

create table if not exists public.summary_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  month_start date not null default date_trunc('month', now() at time zone 'utc')::date,
  summaries integer not null default 0,
  primary key (user_id, month_start)
);

alter table public.profiles enable row level security;
alter table public.user_state enable row level security;
alter table public.ai_usage enable row level security;
alter table public.summary_usage enable row level security;

create policy "profile owner can read" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profile owner can update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "user state owner can read" on public.user_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "user state owner can insert" on public.user_state for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "user state owner can update" on public.user_state for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "usage owner can read" on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);
create policy "summary usage owner can read" on public.summary_usage for select to authenticated using ((select auth.uid()) = user_id);

grant select on public.profiles to authenticated;
grant update(full_name, school_year, subjects, updated_at) on public.profiles to authenticated;
grant select, insert, update on public.user_state to authenticated;
grant select on public.ai_usage, public.summary_usage to authenticated;
grant all on public.profiles, public.user_state, public.ai_usage, public.summary_usage to service_role;

create or replace function public.consume_ai_quota(p_user_id uuid, p_limit integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare used integer;
begin
  if coalesce((current_setting('request.jwt.claims', true)::jsonb ->> 'role'), '') <> 'service_role' then return false; end if;
  insert into public.ai_usage(user_id, usage_date, questions)
  values (p_user_id, (now() at time zone 'utc')::date, 1)
  on conflict (user_id, usage_date) do update set questions = public.ai_usage.questions + 1
  where public.ai_usage.questions < p_limit returning questions into used;
  return used is not null;
end;
$$;

create or replace function public.consume_summary_quota(p_user_id uuid, p_limit integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare used integer;
begin
  if coalesce((current_setting('request.jwt.claims', true)::jsonb ->> 'role'), '') <> 'service_role' then return false; end if;
  insert into public.summary_usage(user_id, month_start, summaries)
  values (p_user_id, date_trunc('month', now() at time zone 'utc')::date, 1)
  on conflict (user_id, month_start) do update set summaries = public.summary_usage.summaries + 1
  where public.summary_usage.summaries < p_limit returning summaries into used;
  return used is not null;
end;
$$;

revoke all on function public.consume_ai_quota(uuid, integer) from public, anon, authenticated;
revoke all on function public.consume_summary_quota(uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_quota(uuid, integer) to service_role;
grant execute on function public.consume_summary_quota(uuid, integer) to service_role;

create schema if not exists studyai_private;
revoke all on schema studyai_private from public, anon, authenticated;

create or replace function studyai_private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, full_name, school_year, subjects)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    coalesce(new.raw_user_meta_data->>'school_year',''),
    case
      when jsonb_typeof(new.raw_user_meta_data->'subjects') = 'array' then (
        select coalesce(array_agg(left(item, 80) order by ordinal), '{}'::text[])
        from (
          select value as item, ordinality as ordinal
          from jsonb_array_elements_text(new.raw_user_meta_data->'subjects') with ordinality
          limit 12
        ) as bounded_subjects
      )
      else '{}'::text[]
    end
  );
  return new;
end;
$$;
revoke all on function studyai_private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users for each row execute procedure studyai_private.handle_new_user();
