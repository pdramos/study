-- Devolve uma unidade de quota quando a IA falha ou quando a resposta é um
-- aviso automático. Só o servidor (service_role) a pode chamar.
create or replace function public.refund_ai_quota(p_user_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce((current_setting('request.jwt.claims', true)::jsonb ->> 'role'), '') <> 'service_role' then return; end if;
  update public.ai_usage set questions = questions - 1
  where user_id = p_user_id and usage_date = (now() at time zone 'utc')::date and questions > 0;
end;
$$;

create or replace function public.refund_summary_quota(p_user_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if coalesce((current_setting('request.jwt.claims', true)::jsonb ->> 'role'), '') <> 'service_role' then return; end if;
  update public.summary_usage set summaries = summaries - 1
  where user_id = p_user_id and month_start = date_trunc('month', now() at time zone 'utc')::date and summaries > 0;
end;
$$;

revoke all on function public.refund_ai_quota(uuid) from public, anon, authenticated;
revoke all on function public.refund_summary_quota(uuid) from public, anon, authenticated;
grant execute on function public.refund_ai_quota(uuid) to service_role;
grant execute on function public.refund_summary_quota(uuid) to service_role;
