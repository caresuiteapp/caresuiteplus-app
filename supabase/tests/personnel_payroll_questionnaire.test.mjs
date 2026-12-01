import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const id = n => `85000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const tenant = id(1), employee = id(2), otherTenant = id(3), otherEmployee = id(4), user = id(5);
await db.exec(`
  create role authenticated; create role anon; create role service_role; create schema auth;
  create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
  create function public.current_tenant_id() returns uuid language sql as $$select nullif(current_setting('test.tenant',true),'')::uuid$$;
  create function public.has_permission(text) returns boolean language sql as $$select current_setting('test.edit',true)='true'$$;
  create table public.employees(id uuid primary key,tenant_id uuid not null,deleted_at timestamptz);
  create table public.employee_social_insurance(id uuid default gen_random_uuid(),tenant_id uuid,employee_id uuid,insurance_type text default 'statutory');
  create table public.employee_tax_settings(id uuid default gen_random_uuid(),tenant_id uuid,employee_id uuid);
  create table public.employee_contract_settings(id uuid default gen_random_uuid(),tenant_id uuid,employee_id uuid);
  create table public.employee_secondary_employments(id uuid default gen_random_uuid(),tenant_id uuid,employee_id uuid,employer_name text,gross_monthly_income numeric,sort_order integer);
  grant usage on schema auth to authenticated;
  grant select,update on public.employees to authenticated;
  grant select,insert,update,delete on public.employee_social_insurance,public.employee_tax_settings,public.employee_contract_settings,public.employee_secondary_employments to authenticated;
  insert into public.employees values('${employee}','${tenant}',null),('${otherEmployee}','${otherTenant}',null);
  insert into public.employee_social_insurance(tenant_id,employee_id) values('${tenant}','${employee}');
`);
for (const table of ['employees','employee_social_insurance','employee_tax_settings','employee_contract_settings','employee_secondary_employments']) {
  await db.exec(`alter table public.${table} enable row level security;
    create policy tenant_scope on public.${table} to authenticated
      using(tenant_id=public.current_tenant_id())
      with check(tenant_id=public.current_tenant_id() and public.has_permission('office.employees.edit'));`);
}
const migration = readFileSync(new URL('../migrations/20261201024123_personnel_payroll_questionnaire_fields.sql', import.meta.url), 'utf8');
await db.exec(migration);
async function actor(changes = {}) {
  await db.exec('reset role');
  for (const [key,value] of Object.entries({uid:user,tenant,edit:'true',...changes})) {
    await db.query('select set_config($1,$2,false)', ['test.'+key,value]);
  }
  await db.exec('set role authenticated');
}
const replace = rows => db.query('select public.replace_employee_secondary_employments($1,$2,$3)',[tenant,employee,JSON.stringify(rows)]);
const saved = async () => (await db.query('select employer_name,weekly_hours,employment_type,pension_contribution from public.employee_secondary_employments order by sort_order')).rows;
const example = {employer_name:'Synthetischer Testbetrieb',gross_monthly_income:250,starts_on:'2026-01-01',ends_on:null,weekly_hours:4,employment_type:'minijob',pension_contribution:'own_contribution'};

await test('additive migration is repeatable and defaults remain unknown instead of false', async () => {
  await db.exec(migration);
  await actor();
  const row=(await db.query('select parenthood,children,status_at_entry from public.employee_social_insurance')).rows[0];
  assert.equal(row.parenthood,null);assert.deepEqual(row.children,[]);assert.deepEqual(row.status_at_entry,[]);
});
await test('new social fields are stored and read back including explicit false',async()=>{
  await actor();
  await db.query('update public.employee_social_insurance set birth_name=$1,parenthood=false,registered_job_seeker=false,person_group=$2,pension_status=$3 where employee_id=$4',['Testname','109','exempt',employee]);
  const row=(await db.query('select birth_name,parenthood,registered_job_seeker,person_group,pension_status from public.employee_social_insurance')).rows[0];
  assert.deepEqual(row,{birth_name:'Testname',parenthood:false,registered_job_seeker:false,person_group:'109',pension_status:'exempt'});
});
await test('secondary employment replacement persists every additional field',async()=>{
  await actor();await replace([example]);
  assert.deepEqual(await saved(),[{employer_name:example.employer_name,weekly_hours:'4',employment_type:'minijob',pension_contribution:'own_contribution'}]);
});
await test('a failing second row rolls back the entire replacement and preserves old rows',async()=>{
  await actor();await replace([example]);
  const before=await saved();
  await assert.rejects(()=>replace([{...example,employer_name:'Would replace old data'},{...example,ends_on:'2025-01-01'}]),/check constraint/);
  assert.deepEqual(await saved(),before);
  await assert.rejects(()=>replace([{...example,employer_name:'Would replace old data'},{...example,employer_name:''}]),/Arbeitgeber/);
  assert.deepEqual(await saved(),before);
});
await test('NULL identity, foreign tenant, missing permission and foreign employee cannot replace rows',async()=>{
  for(const changes of [{uid:''},{tenant:''},{tenant:otherTenant},{edit:'false'}]){
    await actor(changes);await assert.rejects(()=>replace([example]),/Berechtigung/);
  }
  await actor();
  await assert.rejects(()=>db.query('select public.replace_employee_secondary_employments($1,$2,$3)',[tenant,otherEmployee,'[]']),/Personalakte/);
  assert.equal((await saved())[0].employer_name,example.employer_name);
});
await test('anonymous has no execution grant on the writer',async()=>{
  await db.exec('reset role;set role anon');await assert.rejects(()=>replace([]),/permission denied/);
});
await test('child and payroll-code constraints reject forged or contradictory payloads',async()=>{
  await actor();
  for(const bad of [{name:'Testkind',dateOfBirth:'2026-02-30',relationship:'leiblich'},
    {name:'Testkind',dateOfBirth:'2025-02-01'},
    {name:'Testkind',dateOfBirth:'2025-02-01',relationship:'leiblich',parenthoodSince:'2024-01-01'}]){
    await assert.rejects(()=>db.query('update public.employee_social_insurance set parenthood=true,children=$1',[JSON.stringify([bad])]),/check constraint/);
  }
  await assert.rejects(()=>db.query("update public.employee_social_insurance set person_group='abc'"),/check constraint/);
  await assert.rejects(()=>db.query('update public.employee_social_insurance set children_under_25=-1'),/check constraint/);
  await assert.rejects(()=>db.query('update public.employee_social_insurance set children_under_25=1,parenthood=false'),/check constraint/);
  await assert.rejects(()=>db.query('update public.employee_social_insurance set children=$1',[JSON.stringify([{name:'Testkind',dateOfBirth:'2025-02-01',relationship:'leiblich',parenthoodSince:null}])]),/check constraint/);
});
await test('cross-tenant direct insert is rejected by inherited row-level permissions',async()=>{
  await actor();await assert.rejects(()=>db.query('insert into public.employee_social_insurance(tenant_id,employee_id) values($1,$2)',[otherTenant,otherEmployee]),/row-level security/);
});
await test('a deliberate empty list clears only the scoped employee',async()=>{
  await actor();await replace([]);assert.deepEqual(await saved(),[]);
});
await db.close();
