begin;

create table if not exists public.kekego_drivers (
  id uuid primary key references auth.users(id),
  name text not null,
  phone text not null,
  plate text not null,
  zone text not null,
  approval text not null default 'pending' check (approval in ('pending','approved','rejected'))
);
create unique index if not exists kekego_approved_plate on public.kekego_drivers(plate) where approval='approved';

create table if not exists public.kekego_trips (
  id uuid primary key default gen_random_uuid(),
  rider uuid not null references auth.users(id),
  driver uuid references public.kekego_drivers(id),
  zone text not null, pickup text not null, destination text not null,
  "riderName" text not null, "riderPhone" text not null,
  price integer not null check(price>0),
  created bigint not null default floor(extract(epoch from now())*1000),
  status text not null default 'waiting' check(status in ('waiting','accepted','arrived','riding','completed','cancelled','expired')),
  pin text not null, attempts integer not null default 0,
  active boolean generated always as (status in ('waiting','accepted','arrived','riding')) stored,
  check (rider <> driver and pickup <> destination)
);
create unique index if not exists kekego_one_rider on public.kekego_trips(rider) where active;
create unique index if not exists kekego_one_driver on public.kekego_trips(driver) where active;
create index if not exists kekego_queue on public.kekego_trips(zone,created) where status='waiting';
create index if not exists kekego_rider_history on public.kekego_trips(rider,created desc);
create index if not exists kekego_driver_history on public.kekego_trips(driver,created desc);

alter table public.kekego_trips enable row level security;
alter table public.kekego_drivers enable row level security;
revoke all on public.kekego_trips, public.kekego_drivers from public, anon, authenticated;
grant select, insert, update on public.kekego_trips, public.kekego_drivers to service_role;

-- Only this RPC can read private ride data. Identity and permissions come from the signed JWT.
create or replace function public.kekego_dispatch(payload jsonb)
returns jsonb language plpgsql security definer set search_path = pg_catalog, public, pg_temp as $$
declare
  actor uuid := auth.uid();
  administrator boolean := auth.jwt()->'app_metadata'->'kekego_admin' = 'true'::jsonb;
  stops jsonb := case payload->>'zone'
    when 'Lafia' then jsonb_build_array(
      'Lafia Modern Market', 'Lafia City Gate', 'DASH Hospital', 'Federal University Lafia', 'Lafia Motor Park', 'Shabu Junction')
    when 'Keffi' then jsonb_build_array(
      'Keffi Main Market', 'NSUK Main Gate', 'Keffi Roundabout', 'Federal Medical Centre', 'Angwan Lambu')
    when 'Karu' then jsonb_build_array(
      'Mararaba Market', 'Ado Junction', 'New Karu Market', 'Masaka Market', 'One Man Village',
      'Orange Market', 'New Nyanya', 'Karu Secretariat')
    when 'Karu FCT' then jsonb_build_array(
      'Karu Market', 'Karu General Hospital', 'Karu Site', 'Karu Roundabout', 'Jikwoyi Phase 1')
    when 'Akwanga' then jsonb_build_array(
      'Akwanga Market', 'Akwanga Roundabout', 'College of Education', 'Akwanga Motor Park')
    when 'Kubwa' then jsonb_build_array(
      'Kubwa Village Market', 'Kubwa General Hospital', 'Phase 4 Gate', 'Kubwa Train Station', 'Arab Road Junction')
    when 'Bwari' then jsonb_build_array(
      'Bwari Market', 'Bwari Motor Park', 'Nigerian Law School', 'Bwari General Hospital')
    when 'Gwagwalada' then jsonb_build_array(
      'Gwagwalada Market', 'University Teaching Hospital', 'Phase 3 Junction', 'Gwagwalada Motor Park')
    when 'Lugbe' then jsonb_build_array(
      'Lugbe Market', 'Federal Housing Gate', 'Lugbe Zone 5', 'Lugbe Police Station')
  end;
  op text := payload->>'action';
  driving boolean := coalesce(payload->>'mode'='driver',false);
  person kekego_drivers;
  trip kekego_trips;
  current_trip jsonb;
  history jsonb;
  offers jsonb := '[]';
  applications jsonb;
  earnings bigint;
  next_status text;
begin
  if actor is null or auth.jwt()->>'is_anonymous'='true' then return '{"error":"Sign in again."}'; end if;
  if op in ('apply','request') then
    if stops is null or coalesce(length(trim(payload->>'name')),0) not between 1 and 50
        or coalesce(payload->>'phone','') !~ '^0[789][0-9]{9}$' then
      return '{"error":"Check your name, area and phone number."}';
    end if;
  end if;
  if op='apply' and driving then
    if coalesce(payload->>'plate','') !~ '^[A-Z0-9-]{4,16}$' then
      return '{"error":"Invalid plate."}';
    end if;
    insert into kekego_drivers(id,name,phone,plate,zone)
    values(actor,payload->>'name',payload->>'phone',payload->>'plate',payload->>'zone')
    on conflict(id) do update set name=excluded.name,phone=excluded.phone,plate=excluded.plate,
      zone=excluded.zone,approval='pending' where kekego_drivers.approval='rejected';
    if not found then return '{"error":"Application already submitted."}'; end if;
  elsif op in ('approve','reject') then
    if administrator is not true then return '{"error":"Administrator required."}'; end if;
    update kekego_drivers set approval=case when op='approve' then 'approved' else 'rejected' end
      where id::text=payload->>'id' and id<>actor and approval='pending';
    if not found then return '{"error":"Application unavailable."}'; end if;
  end if;
  select * into person from kekego_drivers where id=actor;
  update kekego_trips set status='expired' where status='waiting' and created < extract(epoch from now())*1000-900000;
  if op='request' and not driving then
    if not (stops ? coalesce(payload->>'pickup','') and stops ? coalesce(payload->>'destination',''))
        or payload->>'pickup'=payload->>'destination' then
      return '{"error":"Choose two different stops in one area."}';
    end if;
    insert into kekego_trips(rider,zone,pickup,destination,"riderName","riderPhone",price,pin)
    values(actor,payload->>'zone',payload->>'pickup',payload->>'destination',payload->>'name',
      payload->>'phone',700,(1000 + (('x'||left(gen_random_uuid()::text,7))::bit(28)::integer % 9000))::text);
  elsif op='accept' and driving and person.approval='approved' then
    update kekego_trips set driver=actor,status='accepted'
      where id::text=payload->>'id' and status='waiting' and zone=person.zone and rider<>actor;
    if not found then return '{"error":"This request is no longer available."}'; end if;
  elsif op in ('cancel','arrive','start','finish') then
    select * into trip from kekego_trips where id::text=payload->>'id' and active
      and (case when driving then driver else rider end)=actor for update;
    if not found then return '{"error":"Trip unavailable."}'; end if;
    next_status := case
      when op='cancel' and trip.status<>'riding' then 'cancelled'
      when driving and op='arrive' and trip.status='accepted' then 'arrived'
      when driving and op='start' and trip.status='arrived' then 'riding'
      when driving and op='finish' and trip.status='riding' then 'completed' end;
    if next_status is null then return '{"error":"Action unavailable."}'; end if;
    if next_status='riding' and (trip.pin is distinct from payload->>'pin' or trip.attempts>=5) then
      update kekego_trips set attempts=attempts+1 where id=trip.id;
      if trip.attempts>=4 then return '{"error":"Too many attempts. Cancel and rebook."}'; end if;
      return '{"error":"Incorrect pickup PIN."}';
    end if;
    update kekego_trips set status=next_status where id=trip.id;
  elsif op not in ('refresh','apply','approve','reject') then
    return '{"error":"Action unavailable."}';
  end if;

  select jsonb_build_object('id',t.id,'zone',t.zone,'pickup',t.pickup,'destination',t.destination,
      'price',t.price,'created',t.created,'status',t.status) ||
    case when driving then jsonb_build_object('riderName',t."riderName",'riderPhone',t."riderPhone")
    else jsonb_build_object('driverName',d.name,'driverPhone',d.phone,'plate',d.plate,'pin',t.pin) end
    into current_trip from kekego_trips t left join kekego_drivers d on d.id=t.driver
    where t.active and (case when driving then t.driver else t.rider end)=actor;

  select jsonb_agg(h order by h.created desc) into history from (
    select id,zone,pickup,destination,price,created,status from kekego_trips
    where not active and (case when driving then driver else rider end)=actor order by created desc limit 25
  ) h;
  if driving and person.approval='approved' then
    select coalesce(sum(price),0) into earnings from kekego_trips where driver=actor and status='completed';
    if current_trip is null and payload->>'online'='true' then
      select jsonb_agg(o order by o.created) into offers from (
        select id,zone,pickup,destination,price,created,status from kekego_trips
        where zone=person.zone and status='waiting' and rider<>actor order by created limit 25
      ) o;
    end if;
  end if;
  if driving and administrator then
    select coalesce(jsonb_agg(d),'[]') into applications from kekego_drivers d where d.approval='pending' and d.id<>actor;
  end if;
  return jsonb_strip_nulls(jsonb_build_object('active',current_trip,'history',coalesce(history,'[]'),
    'offers',coalesce(offers,'[]'),'approval',person.approval,'earnings',earnings,'applications',applications,
    'driver',case when driving and person.approval='approved' then to_jsonb(person)-'phone'-'id' end));
exception when unique_violation then
  return '{"error":"An active trip or approved plate already exists."}';
end $$;
revoke all on function public.kekego_dispatch(jsonb) from public, anon, authenticated;
grant execute on function public.kekego_dispatch(jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
