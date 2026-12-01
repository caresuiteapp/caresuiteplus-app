import type { EmployeeSecondaryEmploymentRecord } from '@/types/modules/employeePayrollPersonnel';
import { isPayrollIsoDate } from './employeePayrollSupplement';

export type SecondaryEmploymentInput = {
  id?: string;
  employerName: string;
  grossMonthlyIncome: number | null;
} & Pick<EmployeeSecondaryEmploymentRecord, 'startsOn' | 'endsOn' | 'weeklyHours' | 'employmentType' | 'pensionContribution'>;

export function normalizeSecondaryEmployments(rows: SecondaryEmploymentInput[]):
  { ok: true; rows: (SecondaryEmploymentInput & { sortOrder: number })[] } | { ok: false; error: string } {
  if (rows.length > 30) return { ok: false, error: 'Bitte höchstens 30 weitere Beschäftigungen erfassen.' };
  const result: (SecondaryEmploymentInput & { sortOrder: number })[] = [];
  for (const row of rows) {
    const employerName = row.employerName.trim();
    if (!employerName && row.grossMonthlyIncome == null && !row.startsOn && !row.endsOn
      && row.weeklyHours == null && !row.employmentType && !row.pensionContribution) continue;
    if (!employerName) return { ok: false, error: 'Bitte zu jeder weiteren Beschäftigung den Arbeitgeber angeben.' };
    if (row.grossMonthlyIncome != null && (!Number.isFinite(row.grossMonthlyIncome) || row.grossMonthlyIncome < 0))
      return { ok: false, error: 'Monatsentgelt brutto muss eine Zahl ab null sein.' };
    if (row.weeklyHours != null && (!Number.isFinite(row.weeklyHours) || row.weeklyHours < 0 || row.weeklyHours > 168))
      return { ok: false, error: 'Die Wochenstunden müssen zwischen 0 und 168 liegen.' };
    if ((row.startsOn && !isPayrollIsoDate(row.startsOn)) || (row.endsOn && !isPayrollIsoDate(row.endsOn)))
      return { ok: false, error: 'Bitte Beginn und Ende als gültiges Datum angeben.' };
    if (row.startsOn && row.endsOn && row.endsOn < row.startsOn)
      return { ok: false, error: 'Das Ende einer Beschäftigung darf nicht vor dem Beginn liegen.' };
    if (row.employmentType && !['main', 'minijob', 'short_term', 'self_employed', 'other'].includes(row.employmentType))
      return { ok: false, error: 'Bitte eine gültige Beschäftigungsart auswählen.' };
    if (row.pensionContribution && !['own_contribution', 'exempt', 'not_applicable'].includes(row.pensionContribution))
      return { ok: false, error: 'Bitte einen gültigen RV-Status auswählen.' };
    result.push({ ...row, employerName, sortOrder: result.length });
  }
  return { ok: true, rows: result };
}
