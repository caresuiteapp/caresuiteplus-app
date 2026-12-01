-- Additive personnel/payroll intake fields. No existing personnel data is changed.
alter table public.employee_social_insurance
  add column if not exists birth_name text,
  add column if not exists birth_place text,
  add column if not exists birth_country text,
  add column if not exists registered_gender text,
  add column if not exists health_membership text,
  add column if not exists private_insurance_name text,
  add column if not exists pension_fund_name text,
  add column if not exists employer_relationship_type text,
  add column if not exists status_at_entry jsonb not null default '[]'::jsonb,
  add column if not exists status_notes text,
  add column if not exists registered_job_seeker boolean,
  add column if not exists pension_status text,
  add column if not exists pension_status_since date,
  add column if not exists pension_application_received_at date,
  add column if not exists parenthood boolean,
  add column if not exists children_under_25 integer,
  add column if not exists children jsonb not null default '[]'::jsonb,
  add column if not exists person_group text,
  add column if not exists contribution_group text,
  add column if not exists occupation_key text,
  add column if not exists residence_permit_type text,
  add column if not exists residence_permit_valid_until date,
  add column if not exists employment_permission_valid_until date;
alter table public.employee_tax_settings add column if not exists employment_relationship text;
alter table public.employee_contract_settings
  add column if not exists school_qualification text,
  add column if not exists professional_qualification text;
alter table public.employee_secondary_employments
  add column if not exists starts_on date,
  add column if not exists ends_on date,
  add column if not exists weekly_hours numeric,
  add column if not exists employment_type text,
  add column if not exists pension_contribution text;

create or replace function public.employee_payroll_children_valid(p_children jsonb)
returns boolean language plpgsql immutable security invoker set search_path = '' as $$
declare child jsonb; born date; since_date date;
begin
  if jsonb_typeof(p_children) <> 'array' or jsonb_array_length(p_children) > 20 then return false; end if;
  for child in select value from jsonb_array_elements(p_children) loop
    if jsonb_typeof(child) is distinct from 'object' or jsonb_typeof(child->'name') is distinct from 'string'
      or nullif(btrim(child->>'name'),'') is null
      or coalesce(child->>'dateOfBirth','') !~ '^\d{4}-\d{2}-\d{2}$'
      or jsonb_typeof(child->'relationship') is distinct from 'string' then return false; end if;
    begin
      born := (child->>'dateOfBirth')::date;
      if nullif(child->>'parenthoodSince','') is not null then
        if (child->>'parenthoodSince') !~ '^\d{4}-\d{2}-\d{2}$' then return false; end if;
        since_date := (child->>'parenthoodSince')::date;
        if since_date < born then return false; end if;
      end if;
    exception when others then return false;
    end;
  end loop;
  return true;
end $$;
revoke all on function public.employee_payroll_children_valid(jsonb) from public;
grant execute on function public.employee_payroll_children_valid(jsonb) to authenticated, service_role;

do $constraints$
begin
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_children_count') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_children_count check (children_under_25 is null or (children_under_25 between 0 and 20 and (parenthood is distinct from false or children_under_25 = 0)));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_gender') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_gender check (registered_gender is null or registered_gender in ('female','male','diverse','unspecified'));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_membership') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_membership check (health_membership is null or health_membership in ('mandatory','voluntary','family'));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_pension_status') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_pension_status check (pension_status is null or pension_status in ('mandatory','exemption_requested','exempt','revocation_requested','statutory_exempt'));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_children') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_children check (public.employee_payroll_children_valid(children) and (parenthood is distinct from false or children = '[]'::jsonb));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_person_group') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_person_group check (person_group is null or person_group ~ '^\d{3}$');
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_contribution_group') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_contribution_group check (contribution_group is null or contribution_group ~ '^\d{4}$');
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_occupation_key') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_occupation_key check (occupation_key is null or occupation_key ~ '^\d{9}$');
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_social_insurance'::regclass and conname='employee_social_insurance_intake_status') then
    alter table public.employee_social_insurance add constraint employee_social_insurance_intake_status check (jsonb_typeof(status_at_entry) = 'array' and status_at_entry <@ '["employee","school","student","self_employed","parental_leave","unpaid_leave","pension_before_age","pension_after_age","civil_service","volunteer","homemaker","other"]'::jsonb);
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_tax_settings'::regclass and conname='employee_tax_settings_intake_relationship') then
    alter table public.employee_tax_settings add constraint employee_tax_settings_intake_relationship check (employment_relationship is null or employment_relationship in ('main','secondary'));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_secondary_employments'::regclass and conname='employee_secondary_employments_intake_dates') then
    alter table public.employee_secondary_employments add constraint employee_secondary_employments_intake_dates check (ends_on is null or starts_on is null or ends_on >= starts_on);
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_secondary_employments'::regclass and conname='employee_secondary_employments_intake_hours') then
    alter table public.employee_secondary_employments add constraint employee_secondary_employments_intake_hours check (weekly_hours is null or (weekly_hours >= 0 and weekly_hours <= 168));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_secondary_employments'::regclass and conname='employee_secondary_employments_intake_type') then
    alter table public.employee_secondary_employments add constraint employee_secondary_employments_intake_type check (employment_type is null or employment_type in ('main','minijob','short_term','self_employed','other'));
  end if;
  if not exists(select 1 from pg_constraint where conrelid='public.employee_secondary_employments'::regclass and conname='employee_secondary_employments_intake_pension') then
    alter table public.employee_secondary_employments add constraint employee_secondary_employments_intake_pension check (pension_contribution is null or pension_contribution in ('own_contribution','exempt','not_applicable'));
  end if;
end $constraints$;

-- Keep the existing tenant and office permission policies. New columns inherit them.
-- Untrusted API roles never need destructive table-level privileges.
revoke truncate, references, trigger on public.employee_social_insurance,
  public.employee_tax_settings, public.employee_secondary_employments from anon, authenticated;

create or replace function public.replace_employee_secondary_employments(
  p_tenant_id uuid, p_employee_id uuid, p_rows jsonb)
returns void language plpgsql security invoker set search_path = '' as $$
declare row_data jsonb; row_position integer := 0;
begin
  if auth.uid() is null or p_tenant_id is distinct from public.current_tenant_id()
    or not coalesce(public.has_permission('office.employees.edit'),false) then
    raise exception 'Keine Berechtigung für diese Personalakte.' using errcode = '42501';
  end if;
  perform 1 from public.employees where id=p_employee_id and tenant_id=p_tenant_id
    and deleted_at is null for update;
  if not found then raise exception 'Personalakte nicht gefunden.' using errcode = '42501'; end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 30 then
    raise exception 'Ungültige Beschäftigungsliste.' using errcode = '22023';
  end if;
  -- DELETE and INSERT are one transaction. Validation/constraint failures keep old rows.
  delete from public.employee_secondary_employments
    where tenant_id=p_tenant_id and employee_id=p_employee_id;
  for row_data in select value from jsonb_array_elements(p_rows) loop
    if jsonb_typeof(row_data) <> 'object' or nullif(btrim(row_data->>'employer_name'),'') is null
      or length(row_data->>'employer_name') > 300 then
      raise exception 'Bitte den Arbeitgeber angeben.' using errcode = '22023';
    end if;
    if nullif(row_data->>'gross_monthly_income','')::numeric < 0 then
      raise exception 'Monatsentgelt darf nicht negativ sein.' using errcode = '22023';
    end if;
    insert into public.employee_secondary_employments
      (tenant_id,employee_id,employer_name,gross_monthly_income,sort_order,
       starts_on,ends_on,weekly_hours,employment_type,pension_contribution)
    values (p_tenant_id,p_employee_id,btrim(row_data->>'employer_name'),
      nullif(row_data->>'gross_monthly_income','')::numeric,row_position,
      nullif(row_data->>'starts_on','')::date,nullif(row_data->>'ends_on','')::date,
      nullif(row_data->>'weekly_hours','')::numeric,nullif(row_data->>'employment_type',''),
      nullif(row_data->>'pension_contribution',''));
    row_position := row_position + 1;
  end loop;
end $$;
revoke all on function public.replace_employee_secondary_employments(uuid,uuid,jsonb) from public;
grant execute on function public.replace_employee_secondary_employments(uuid,uuid,jsonb) to authenticated;
notify pgrst, 'reload schema';
