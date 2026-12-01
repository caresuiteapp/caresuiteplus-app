import type { TenantScopedEntity } from '../core/base';
import type { TravelCompensationPolicy } from './travelCompensation';

export type EmployeeSalutation = 'herr' | 'frau' | 'divers';

export type EmployeeCompensationType = 'salary' | 'hourly';

export type EmployeePayoutInterval = 'monthly' | 'weekly' | 'biweekly';

export type EmployeePayoutMethod = 'transfer' | 'cash';

export type EmployeeInsuranceType = 'statutory' | 'private';

export type EmployeeWorkDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type EmployeeWorkDaySchedule = Record<EmployeeWorkDayKey, number>;

export const DEFAULT_WORK_DAY_SCHEDULE: EmployeeWorkDaySchedule = {
  mon: 0,
  tue: 0,
  wed: 0,
  thu: 0,
  fri: 0,
  sat: 0,
  sun: 0,
};

export type EmployeePersonalData = {
  salutation: EmployeeSalutation | null;
  academicTitle: string | null;
  nationality: string | null;
  addressSupplement: string | null;
};

export type EmployeeContractSettings = {
  jobTitleKey: string | null;
  educationDegrees: string[];
  workDays: EmployeeWorkDaySchedule;
  workOnHolidays: boolean;
  annualVacationDays: number | null;
  calculatedVacationDays: number | null;
  vacationDaysUsed: number | null;
  schoolQualification?: string | null;
  professionalQualification?: string | null;
};

export type EmployeePayrollSettings = {
  compensationType: EmployeeCompensationType;
  compensationAmount: number | null;
  payoutInterval: EmployeePayoutInterval;
  payoutMethod: EmployeePayoutMethod;
  iban: string | null;
  bankName: string | null;
  accountHolder: string | null;
  alternateAccountHolder: string | null;
  maxPayoutHoursMonth: number | null;
  overflowToTimeAccount: boolean;
  mileageRateCents: number;
  /** null = Fahrtkostenregel aus dem Preis- und Leistungskatalog verwenden. */
  travelPolicyOverride: TravelCompensationPolicy | null;
  payrollNotes: string | null;
};

export type EmployeeTaxSettings = {
  taxCalculationType: string | null;
  taxId: string | null;
  employmentRelationship?: 'main' | 'secondary' | null;
};

export type EmployeePayrollChild = {
  name: string;
  dateOfBirth: string;
  relationship: string;
  parenthoodSince: string | null;
};

export type EmployeePensionStatus = 'mandatory' | 'exemption_requested' | 'exempt'
  | 'revocation_requested' | 'statutory_exempt';

export type EmployeePayrollSupplement = {
  birthName?: string | null;
  birthPlace?: string | null;
  birthCountry?: string | null;
  registeredGender?: 'female' | 'male' | 'diverse' | 'unspecified' | null;
  healthMembership?: 'mandatory' | 'voluntary' | 'family' | null;
  privateInsuranceName?: string | null;
  pensionFundName?: string | null;
  employerRelationshipType?: string | null;
  statusAtEntry?: string[];
  statusNotes?: string | null;
  registeredJobSeeker?: boolean | null;
  pensionStatus?: EmployeePensionStatus | null;
  pensionStatusSince?: string | null;
  pensionApplicationReceivedAt?: string | null;
  parenthood?: boolean | null;
  childrenUnder25?: number | null;
  children?: EmployeePayrollChild[];
  personGroup?: string | null;
  contributionGroup?: string | null;
  occupationKey?: string | null;
  residencePermitType?: string | null;
  residencePermitValidUntil?: string | null;
  employmentPermissionValidUntil?: string | null;
};

export type EmployeeSocialInsuranceSettings = EmployeePayrollSupplement & {
  insuranceType: EmployeeInsuranceType;
  healthInsuranceKey: string | null;
  pensionFundRegistered: boolean;
  socialSecurityNumber: string | null;
  employerRelationship: boolean;
};

export type EmployeeSecondaryEmploymentRecord = TenantScopedEntity & {
  employeeId: string;
  employerName: string;
  grossMonthlyIncome: number | null;
  sortOrder: number;
  startsOn?: string | null;
  endsOn?: string | null;
  weeklyHours?: number | null;
  employmentType?: 'main' | 'minijob' | 'short_term' | 'self_employed' | 'other' | null;
  pensionContribution?: 'own_contribution' | 'exempt' | 'not_applicable' | null;
};

export type EmployeePayrollPersonnelBundle = {
  personalData: EmployeePersonalData;
  contract: EmployeeContractSettings;
  payroll: EmployeePayrollSettings;
  tax: EmployeeTaxSettings;
  socialInsurance: EmployeeSocialInsuranceSettings;
  secondaryEmployments: EmployeeSecondaryEmploymentRecord[];
};
