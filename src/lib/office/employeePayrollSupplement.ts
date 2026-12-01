import type { EmployeePayrollSupplement, EmployeePayrollChild } from '@/types/modules/employeePayrollPersonnel';

export const SUPPLEMENT_COLUMNS = {
  birthName: 'birth_name', birthPlace: 'birth_place', birthCountry: 'birth_country',
  registeredGender: 'registered_gender', healthMembership: 'health_membership',
  privateInsuranceName: 'private_insurance_name', pensionFundName: 'pension_fund_name',
  employerRelationshipType: 'employer_relationship_type', statusAtEntry: 'status_at_entry',
  statusNotes: 'status_notes', registeredJobSeeker: 'registered_job_seeker',
  pensionStatus: 'pension_status', pensionStatusSince: 'pension_status_since',
  pensionApplicationReceivedAt: 'pension_application_received_at', parenthood: 'parenthood',
  childrenUnder25: 'children_under_25',
  children: 'children', personGroup: 'person_group', contributionGroup: 'contribution_group',
  occupationKey: 'occupation_key', residencePermitType: 'residence_permit_type',
  residencePermitValidUntil: 'residence_permit_valid_until',
  employmentPermissionValidUntil: 'employment_permission_valid_until',
} as const satisfies Record<keyof EmployeePayrollSupplement, string>;

export const ENTRY_STATUS_OPTIONS = [
  { key: 'employee', label: 'Sozialversicherungspflichtige Hauptbeschäftigung' },
  { key: 'school', label: 'Schule' }, { key: 'student', label: 'Studium' },
  { key: 'self_employed', label: 'Selbstständigkeit' },
  { key: 'parental_leave', label: 'Elternzeit' }, { key: 'unpaid_leave', label: 'Unbezahlter Urlaub' },
  { key: 'pension_before_age', label: 'Altersvollrente vor Regelaltersgrenze' },
  { key: 'pension_after_age', label: 'Altersvollrente nach Regelaltersgrenze' },
  { key: 'civil_service', label: 'Beamten- / Versorgungsbezug' },
  { key: 'volunteer', label: 'Freiwilligendienst / Praktikum' },
  { key: 'homemaker', label: 'Hausfrau / Hausmann' }, { key: 'other', label: 'Sonstiger Status' },
] as const;

export const PENSION_STATUS_OPTIONS = [
  { key: 'mandatory', label: 'Versicherungspflicht mit Eigenanteil' },
  { key: 'exemption_requested', label: 'Befreiung beantragt' },
  { key: 'exempt', label: 'Befreiung besteht bereits' },
  { key: 'revocation_requested', label: 'Aufhebung der Befreiung beantragt' },
  { key: 'statutory_exempt', label: 'Gesetzliche Versicherungsfreiheit' },
] as const;

export function isPayrollIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function mapPayrollSupplement(row?: Record<string, unknown> | null): EmployeePayrollSupplement {
  const result: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(SUPPLEMENT_COLUMNS)) {
    const raw = row?.[column];
    if (key === 'children') {
      result[key] = Array.isArray(raw) ? raw.filter((child): child is EmployeePayrollChild =>
        !!child && typeof child === 'object' && typeof child.name === 'string'
        && typeof child.dateOfBirth === 'string' && typeof child.relationship === 'string') : [];
    } else if (key === 'childrenUnder25') result[key] = typeof raw === 'number' ? raw : null;
    else if (key === 'statusAtEntry') result[key] = Array.isArray(raw) ? raw.filter(v => typeof v === 'string') : [];
    else if (key === 'parenthood' || key === 'registeredJobSeeker') result[key] = typeof raw === 'boolean' ? raw : null;
    else result[key] = typeof raw === 'string' ? raw.trim() || null : null;
  }
  return result as EmployeePayrollSupplement;
}

export function buildPayrollSupplementPayload(patch: EmployeePayrollSupplement): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(SUPPLEMENT_COLUMNS)) {
    const value = patch[key as keyof EmployeePayrollSupplement];
    if (value !== undefined) payload[column] = typeof value === 'string' ? value.trim() || null : value;
  }
  return payload;
}

export function validatePayrollSupplement(patch: EmployeePayrollSupplement): string | null {
  const fields: [string | null | undefined, string][] = [
    [patch.pensionStatusSince, 'Rentenversicherungsstatus seit'],
    [patch.pensionApplicationReceivedAt, 'Eingang des RV-Antrags'],
    [patch.residencePermitValidUntil, 'Gültigkeit des Aufenthaltstitels'],
    [patch.employmentPermissionValidUntil, 'Gültigkeit der Beschäftigungsberechtigung'],
  ];
  for (const [value, label] of fields) if (value && !isPayrollIsoDate(value)) return `${label}: Bitte ein gültiges Datum eingeben.`;
  for (const [value, digits, label] of [[patch.personGroup, 3, 'Personengruppe'],
    [patch.contributionGroup, 4, 'Beitragsgruppe'], [patch.occupationKey, 9, 'Tätigkeitsschlüssel']] as const) {
    if (value && !new RegExp(`^\\d{${digits}}$`).test(value.trim())) return `${label} muss ${digits} Ziffern enthalten.`;
  }
  const enums = {
    registeredGender: ['female', 'male', 'diverse', 'unspecified'],
    healthMembership: ['mandatory', 'voluntary', 'family'],
    pensionStatus: PENSION_STATUS_OPTIONS.map(o => o.key),
  };
  for (const [key, allowed] of Object.entries(enums)) {
    const value = patch[key as keyof EmployeePayrollSupplement];
    if (value != null && !allowed.includes(value as never)) return 'Bitte eine gültige Auswahl treffen.';
  }
  if (patch.statusAtEntry?.some(key => !ENTRY_STATUS_OPTIONS.some(option => option.key === key))) return 'Unbekannter Status bei Beschäftigungsbeginn.';
  if ((patch.children?.length ?? 0) > 20) return 'Bitte höchstens 20 Kindereinträge erfassen.';
  if (patch.childrenUnder25 != null && (!Number.isInteger(patch.childrenUnder25) || patch.childrenUnder25 < 0 || patch.childrenUnder25 > 20)) return 'Bitte eine ganze Kinderzahl zwischen 0 und 20 angeben.';
  for (const child of patch.children ?? []) {
    if (!child.name.trim() || !isPayrollIsoDate(child.dateOfBirth)) return 'Bitte für jedes Kind einen Namen und ein gültiges Geburtsdatum angeben.';
    if (child.parenthoodSince && !isPayrollIsoDate(child.parenthoodSince)) return 'Bitte den Beginn der Elterneigenschaft als gültiges Datum eingeben.';
    if (child.parenthoodSince && child.parenthoodSince < child.dateOfBirth) return 'Die Elterneigenschaft kann nicht vor der Geburt beginnen.';
  }
  if (patch.parenthood === false && (patch.children?.length || (patch.childrenUnder25 ?? 0) > 0)) return 'Kindereinträge und die Angabe zur Elterneigenschaft widersprechen sich.';
  return null;
}
