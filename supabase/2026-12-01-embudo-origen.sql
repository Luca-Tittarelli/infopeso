-- Cambio del 01/12/2026 para una base que ya tiene schema.sql aplicado: correr una vez en el SQL Editor de Supabase.
-- (schema.sql ya tiene el resultado final para una base nueva).
--
-- 1. Nuevo evento import_broker (qué broker eligen al importar).
-- 2. metricas_embudo_semanal suma las columnas activaron y volvieron_con_cartera.
-- 3. Nueva vista metricas_origen_semanal: de dónde llegan los que abren la Cartera.

alter table public.usage_events drop constraint if exists usage_events_name_check;
alter table public.usage_events add constraint usage_events_name_check check (name in (
    'cartera_view', 'import_open', 'import_preview', 'import_success', 'import_error',
    'manual_add', 'demo_view', 'signup_cta', 'account_linked', 'email_visit', 'import_broker'
));

create or replace view public.metricas_embudo_semanal with (security_invoker = true) as
select
    date_trunc('week', created_at)::date as semana,
    count(distinct anon_id) filter (where name = 'cartera_view')    as vieron_cartera,
    count(distinct anon_id) filter (where name = 'import_open')     as abrieron_importar,
    count(distinct anon_id) filter (where name = 'import_success')  as importaron,
    count(distinct anon_id) filter (where name = 'manual_add')      as cargaron_a_mano,
    count(distinct anon_id) filter (where name = 'demo_view')       as vieron_ejemplo,
    count(distinct anon_id) filter (where name = 'signup_cta')      as tocaron_registro,
    count(distinct anon_id) filter (where name = 'account_linked')  as se_registraron_o_ingresaron,
    count(distinct anon_id) filter (where name in ('import_success', 'manual_add')) as activaron,
    count(distinct anon_id) filter (where name = 'cartera_view' and props->>'has_positions' = 'true') as volvieron_con_cartera
from public.usage_events
group by 1
order by 1 desc;

create or replace view public.metricas_origen_semanal with (security_invoker = true) as
with visitas as (
    select distinct on (date_trunc('week', created_at), anon_id)
        date_trunc('week', created_at)::date as semana,
        anon_id,
        coalesce(props->>'canal', 'sin dato') as canal,
        coalesce(props->>'from', 'sin dato') as desde,
        coalesce(props->>'mobile', 'sin dato') as celular
    from public.usage_events
    where name = 'cartera_view'
    order by date_trunc('week', created_at), anon_id, created_at
),
activos as (
    select distinct date_trunc('week', created_at)::date as semana, anon_id
    from public.usage_events
    where name in ('import_success', 'manual_add')
)
select v.semana, v.canal, v.desde, v.celular,
    count(*) as vieron_cartera,
    count(a.anon_id) as activaron
from visitas v
left join activos a on a.semana = v.semana and a.anon_id = v.anon_id
group by 1, 2, 3, 4
order by 1 desc, 5 desc;

revoke all on public.metricas_embudo_semanal from anon, authenticated;
revoke all on public.metricas_origen_semanal from anon, authenticated;
