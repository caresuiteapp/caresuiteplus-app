import { describe, expect, it } from 'vitest';
import { buildPayrollSupplementPayload, mapPayrollSupplement, validatePayrollSupplement } from '@/lib/office/employeePayrollSupplement';
import { normalizeSecondaryEmployments } from '@/lib/office/employeeSecondaryEmploymentValidation';
import { buildTaxSettingsUpsertPayload, mapTaxSettingsRow, buildContractSettingsUpsertPayload, mapContractSettingsRow } from '@/lib/office/employeePayrollPersonnelMapper';

describe('personnel payroll questionnaire data', () => {
  it('preserves unknown values and explicit false separately across a saved row', () => {
    expect(mapPayrollSupplement({}).parenthood).toBeNull();
    expect(mapPayrollSupplement({}).childrenUnder25).toBeNull();
    expect(mapPayrollSupplement({ children_under_25: 0 }).childrenUnder25).toBe(0);
    const data = { birthName: '  Testname ', parenthood: false, registeredJobSeeker: false,
      pensionStatus: 'exempt' as const, pensionStatusSince: '2026-07-01', children: [],
      statusAtEntry: ['student'], personGroup: '109', contributionGroup: '6500', occupationKey: '821029002' };
    const reloaded = mapPayrollSupplement(buildPayrollSupplementPayload(data));
    expect(reloaded).toMatchObject({ ...data, birthName: 'Testname' });
    expect(validatePayrollSupplement(reloaded)).toBeNull();
  });
  it('only writes keys included in a patch, including deliberate clearing', () => {
    expect(buildPayrollSupplementPayload({ birthName: '  ', pensionStatusSince: null }))
      .toEqual({ birth_name: null, pension_status_since: null });
  });
  it('rejects invalid dates, child contradictions and malformed payroll codes', () => {
    expect(validatePayrollSupplement({ childrenUnder25: 1.5 })).toMatch(/ganze Kinderzahl/);
    expect(validatePayrollSupplement({ parenthood: false, childrenUnder25: 1 })).toMatch(/widersprechen/);
    expect(validatePayrollSupplement({ pensionStatusSince: '2026-02-30' })).toMatch(/Datum/);
    expect(validatePayrollSupplement({ personGroup: '10' })).toMatch(/3 Ziffern/);
    expect(validatePayrollSupplement({ children: [{ name: 'Test', dateOfBirth: '2024-02-29', relationship: 'leiblich', parenthoodSince: null }], parenthood: true })).toBeNull();
    expect(validatePayrollSupplement({ children: [{ name: 'Test', dateOfBirth: '2024-02-29', relationship: 'leiblich', parenthoodSince: null }], parenthood: false })).toMatch(/widersprechen/);
    expect(validatePayrollSupplement({ children: [{ name: '', dateOfBirth: '', relationship: '', parenthoodSince: null }] })).toMatch(/jedes Kind/);
  });
  it('preserves ELStAM relationship and school qualifications across mapper boundaries', () => {
    const tax = buildTaxSettingsUpsertPayload('t','e',{ employmentRelationship: 'secondary' });
    expect(mapTaxSettingsRow(tax).employmentRelationship).toBe('secondary');
    const contract = buildContractSettingsUpsertPayload('t','e',{ schoolQualification: 'Abitur', professionalQualification: 'Berufsausbildung' });
    expect(mapContractSettingsRow(contract,null,null)).toMatchObject({ schoolQualification: 'Abitur', professionalQualification: 'Berufsausbildung' });
  });
  it('keeps entered secondary employment details instead of dropping incomplete named rows silently', () => {
    expect(normalizeSecondaryEmployments([{ employerName: '', grossMonthlyIncome: 300 }]).ok).toBe(false);
    expect(normalizeSecondaryEmployments([{ employerName: '', grossMonthlyIncome: null }])).toEqual({ ok: true, rows: [] });
    const result = normalizeSecondaryEmployments([{ employerName: '  Testbetrieb ', grossMonthlyIncome: 250,
      startsOn: '2026-01-01', endsOn: null, weeklyHours: 4, employmentType: 'minijob', pensionContribution: 'own_contribution' }]);
    expect(result).toMatchObject({ ok: true, rows: [{ employerName: 'Testbetrieb', startsOn: '2026-01-01', weeklyHours: 4, pensionContribution: 'own_contribution' }] });
  });
  it('rejects impossible secondary employment periods and invalid amounts', () => {
    expect(normalizeSecondaryEmployments([{ employerName: 'Test', grossMonthlyIncome: -1 }]).ok).toBe(false);
    expect(normalizeSecondaryEmployments([{ employerName: 'Test', grossMonthlyIncome: NaN }]).ok).toBe(false);
    expect(normalizeSecondaryEmployments([{ employerName: 'Test', grossMonthlyIncome: null, startsOn: '2026-02-30' }]).ok).toBe(false);
    expect(normalizeSecondaryEmployments([{ employerName: 'Test', grossMonthlyIncome: null, startsOn: '2026-02-01', endsOn: '2026-01-01' }]).ok).toBe(false);
  });
});
