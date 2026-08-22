-- Custom Access Token Hook
-- Created in public schema for Supabase Auth Hooks
-- Register in: Supabase Dashboard → Authentication → Hooks → Custom Access Token Hook
-- Function: public.custom_access_token_hook

create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  emp         record;
  active_role text;
begin
  -- Look up the employee row for this Supabase Auth user
  select
    e.id,
    e.tenant_id,
    e.permissions_version,
    e.status
  into emp
  from public.employees e
  where e.user_id = (event->>'user_id')::uuid;

  if found and emp.status = 'active' then
    -- Inject tenant and employee into JWT claims
    event := jsonb_set(event, '{claims,tenant_id}',        to_jsonb(emp.tenant_id::text));
    event := jsonb_set(event, '{claims,employee_id}',      to_jsonb(emp.id::text));
    event := jsonb_set(event, '{claims,permissions_version}', to_jsonb(emp.permissions_version));

    -- Inject the most recently granted, not-yet-revoked role
    select r.role into active_role
    from public.employee_roles r
    where r.employee_id = emp.id
      and r.revoked_at is null
    order by r.granted_at desc
    limit 1;

    event := jsonb_set(event, '{claims,role}', to_jsonb(coalesce(active_role, 'employee')));
  end if;

  return event;
end;
$$;

-- Grant the hook permission to read these tables
grant execute on function public.custom_access_token_hook to supabase_auth_admin;
grant select on public.employees to supabase_auth_admin;
grant select on public.employee_roles to supabase_auth_admin;
