-- CTO review required. Apply only to the dedicated Supabase Preview project.
begin;

create table public.capture_pilot_reservations (
  authorization_id text not null check (authorization_id ~ '^[A-Za-z0-9_-]{12,80}$'),
  side text not null check (side in ('front', 'back')),
  primary key (authorization_id, side)
);

alter table public.capture_pilot_reservations enable row level security;
alter table public.capture_pilot_reservations force row level security;
revoke all on public.capture_pilot_reservations from public, anon, authenticated, service_role;
-- SELECT supports a read-only readiness probe. INSERT consumes a side.
grant select, insert on public.capture_pilot_reservations to service_role;

commit;
