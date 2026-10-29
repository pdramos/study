-- Os privilégios por defeito do schema public davam ALL a anon e authenticated
-- em todas as tabelas, anulando o grant por coluna da migração inicial. Assim,
-- qualquer conta podia pôr plan = 'premium' na própria linha de profiles.
-- Retira tudo e volta a dar apenas o que a app usa.
revoke all on public.profiles, public.user_state, public.ai_usage, public.summary_usage
  from anon, authenticated;

grant select on public.profiles to authenticated;
grant update(full_name, school_year, subjects, updated_at) on public.profiles to authenticated;
grant select, insert, update on public.user_state to authenticated;
grant select on public.ai_usage, public.summary_usage to authenticated;
grant all on public.profiles, public.user_state, public.ai_usage, public.summary_usage to service_role;

-- Tabelas futuras neste schema não recebem privilégios automáticos.
alter default privileges in schema public revoke all on tables from anon, authenticated;
