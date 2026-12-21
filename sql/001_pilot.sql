create extension if not exists postgis with schema extensions;

create table public.locations (
  name text primary key,
  cell text unique not null,
  point extensions.geometry(Point,4326) not null
);
create table public.forecasts (
  zone text references public.locations(name),
  target timestamptz,
  vehicle text check (vehicle in ('Auto','Cab')),
  rain boolean,
  previous integer not null check (previous >= 0),
  forecast integer not null check (forecast >= 0),
  primary key(zone,target,vehicle,rain)
);
create table public.model_metrics (
  model text primary key,
  mae real not null,
  rmse real not null,
  samples integer not null
);
do $$
declare t text;
begin
  foreach t in array array['locations','forecasts','model_metrics'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon, authenticated',t);
    execute format('grant select on public.%I to anon, authenticated',t);
    execute format('create policy read_synthetic on public.%I for select to anon, authenticated using (true)',t);
  end loop;
end $$;
