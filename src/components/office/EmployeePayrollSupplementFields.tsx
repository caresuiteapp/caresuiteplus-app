import { Text, View } from 'react-native';
import { DetailInfoRow } from '@/components/detail/DetailInfoRow';
import { CareDateInput } from '@/components/inputs/CareDateInput';
import { FilterChipGroup } from '@/components/ui/FilterChip';
import { PremiumButton } from '@/components/ui/PremiumButton';
import { PremiumInput } from '@/components/ui/PremiumInput';
import { useAdaptiveContentStyles } from '@/design/tokens/carelightadaptive';
import { SurfaceContrastProvider } from '@/design/tokens/surfaceContrast';
import { parseGermanDate } from '@/lib/formatters/dateTimeFormatters';
import { ENTRY_STATUS_OPTIONS, PENSION_STATUS_OPTIONS } from '@/lib/office/employeePayrollSupplement';
import type { EmployeePayrollSupplement, EmployeePayrollChild } from '@/types/modules/employeePayrollPersonnel';

type Props = {
  value: EmployeePayrollSupplement;
  onChange: (patch: EmployeePayrollSupplement) => void;
  readOnly: boolean;
  disabled: boolean;
  employmentType: string | null;
  hasInsuranceNumber: boolean;
  privateInsurance: boolean;
  pensionFundRegistered: boolean;
  employerRelationship: boolean;
};

const EMPTY_CHOICE = { key: '', label: 'Noch nicht angegeben' };

export function EmployeePayrollSupplementFields(props: Props) {
  return <SurfaceContrastProvider tone="light"><PayrollSupplementContent {...props} /></SurfaceContrastProvider>;
}

function PayrollSupplementContent({ value, onChange, readOnly, disabled,
  employmentType, hasInsuranceNumber, privateInsurance, pensionFundRegistered, employerRelationship }: Props) {
  const styles = useAdaptiveContentStyles();
  const mini = /mini|geringf/i.test(employmentType ?? '');
  const heading = (title: string, hint?: string) => <View style={{ gap: 5, marginTop: 16 }}>
    <Text style={styles.bodyStrong}>{title}</Text>{hint ? <Text style={styles.caption}>{hint}</Text> : null}
  </View>;
  const field = (key: keyof EmployeePayrollSupplement, label: string) => readOnly
    ? <DetailInfoRow label={label} value={String(value[key] ?? '') || 'Nicht angegeben'} />
    : <PremiumInput label={label} value={String(value[key] ?? '')} editable={!disabled}
        onChangeText={text => onChange({ [key]: text })} />;
  const date = (key: keyof EmployeePayrollSupplement, label: string) => readOnly
    ? <DetailInfoRow label={label} value={String(value[key] ?? '') || 'Nicht angegeben'} />
    : <CareDateInput label={label} value={String(value[key] ?? '')}
        onChange={text => { if (!disabled) onChange({ [key]: parseGermanDate(text) ?? text }); }} />;
  const choice = (key: keyof EmployeePayrollSupplement, label: string, options: { key: string; label: string }[]) =>
    readOnly ? <DetailInfoRow label={label} value={options.find(o => o.key === value[key])?.label ?? 'Nicht angegeben'} />
    : <View style={{ gap: 6 }}><Text style={styles.caption}>{label}</Text>
        <FilterChipGroup options={[EMPTY_CHOICE, ...options]} value={String(value[key] ?? '')}
          onChange={selected => { if (!disabled) onChange({ [key]: selected || null }); }} /></View>;
  const yesNo = (key: 'registeredJobSeeker' | 'parenthood', label: string) => readOnly
    ? <DetailInfoRow label={label} value={value[key] == null ? 'Nicht angegeben' : value[key] ? 'Ja' : 'Nein'} />
    : <View style={{ gap: 6 }}><Text style={styles.caption}>{label}</Text>
        <FilterChipGroup options={[EMPTY_CHOICE, { key: 'yes', label: 'Ja' }, { key: 'no', label: 'Nein' }]}
          value={value[key] == null ? '' : value[key] ? 'yes' : 'no'}
          onChange={selected => { if (!disabled) onChange({ [key]: selected ? selected === 'yes' : null }); }} /></View>;
  const updateChild = (index: number, patch: Partial<EmployeePayrollChild>) => {
    if (!disabled) onChange({ children: (value.children ?? []).map((child, i) => i === index ? { ...child, ...patch } : child) });
  };

  return <View testID="employee-payroll-supplement-surface" style={{ gap: 12, padding: 16, backgroundColor: '#f4f8fc', borderRadius: 16 }}>
    {!hasInsuranceNumber || value.birthName || value.birthPlace ? <>
      {heading('Versicherungsnummer ergänzen', 'Diese Angaben werden benötigt, wenn die Rentenversicherungsnummer fehlt oder noch nicht vergeben wurde.')}
      {field('birthName', 'Geburtsname')}{field('birthPlace', 'Geburtsort')}{field('birthCountry', 'Geburtsland')}
      {choice('registeredGender', 'Geschlecht (amtlicher Eintrag)', [
        { key: 'female', label: 'Weiblich' }, { key: 'male', label: 'Männlich' },
        { key: 'diverse', label: 'Divers' }, { key: 'unspecified', label: 'Ohne Angabe' }])}
    </> : null}
    {heading('Versicherungsangaben ergänzen')}
    {privateInsurance ? field('privateInsuranceName', 'Privates Versicherungsunternehmen')
      : choice('healthMembership', 'Art der Mitgliedschaft', [
          { key: 'mandatory', label: 'Pflichtmitgliedschaft' }, { key: 'voluntary', label: 'Freiwillige Mitgliedschaft' },
          { key: 'family', label: 'Familienversicherung' }])}
    {pensionFundRegistered ? field('pensionFundName', 'Name des Versorgungswerks') : null}
    {employerRelationship ? field('employerRelationshipType', 'Art der Verwandtschaft / Ehe / Lebenspartnerschaft') : null}
    {heading('Status bei Beschäftigungsbeginn', 'Zutreffende Angaben markieren und erforderliche Schul-, Studien-, Renten- oder Versorgungsnachweise unter Dokumente hinterlegen.')}
    {readOnly ? <DetailInfoRow label="Status" value={(value.statusAtEntry ?? []).map(key => ENTRY_STATUS_OPTIONS.find(o => o.key === key)?.label ?? key).join(', ') || 'Nicht angegeben'} />
      : <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {ENTRY_STATUS_OPTIONS.map(option => <View key={option.key} style={{ maxWidth: '100%', flexShrink: 1 }}><PremiumButton title={option.label} size="sm"
            disabled={disabled} variant={value.statusAtEntry?.includes(option.key) ? 'primary' : 'secondary'}
            onPress={() => onChange({ statusAtEntry: value.statusAtEntry?.includes(option.key)
              ? value.statusAtEntry.filter(k => k !== option.key) : [...(value.statusAtEntry ?? []), option.key] })} /></View>)}
        </View>}
    {field('statusNotes', 'Statushinweis / Art der Rente / Regelaltersgrenze erreicht seit')}
    {yesNo('registeredJobSeeker', 'Arbeit- / ausbildungssuchend gemeldet')}
    {mini || value.pensionStatus ? <>
      {heading('Minijob · Rentenversicherung', 'Die Auswahl dokumentiert den Status. Befreiungs-, Aufhebungs- und Verzichtsanträge gesondert unter Dokumente hinterlegen. Seit 01.07.2026 kann eine Befreiung einmalig für die Zukunft aufgehoben werden.')}
      {choice('pensionStatus', 'Rentenversicherungsstatus', [...PENSION_STATUS_OPTIONS])}
      {date('pensionStatusSince', 'Rentenversicherungsstatus seit / wirksam ab')}
      {date('pensionApplicationReceivedAt', 'Eingang des RV-Antrags beim Arbeitgeber')}
    </> : null}
    {!mini || value.parenthood != null || !!value.children?.length ? <>
      {heading('Pflegeversicherung · ergänzende Angaben', 'Hier die für die Abrechnung nachgewiesenen Angaben und Abweichungen vom digitalen DaBPV-Abruf dokumentieren. Die Eingabe löst keinen Abruf aus.')}
      {yesNo('parenthood', 'Elterneigenschaft')}
      {readOnly ? <DetailInfoRow label="Berücksichtigungsfähige Kinder unter 25" value={value.childrenUnder25 == null ? 'Nicht angegeben' : String(value.childrenUnder25)} />
        : <PremiumInput label="Anzahl berücksichtigungsfähiger Kinder unter 25" keyboardType="number-pad" editable={!disabled}
            value={value.childrenUnder25 == null ? '' : String(value.childrenUnder25)}
            onChangeText={text => onChange({ childrenUnder25: text.trim() ? Number(text) : null })} />}
      {(value.children ?? []).map((child, index) => <View key={index} style={{ gap: 9, padding: 12, borderWidth: 1, borderColor: '#7398b4', borderRadius: 12 }}>
        <Text style={styles.bodyStrong}>Kind {index + 1}</Text>
        {readOnly ? <>
          <DetailInfoRow label="Name" value={child.name} /><DetailInfoRow label="Geburtsdatum" value={child.dateOfBirth} />
          <DetailInfoRow label="Verhältnis" value={child.relationship} /><DetailInfoRow label="Elterneigenschaft seit" value={child.parenthoodSince || 'Nicht angegeben'} />
        </> : <>
          <PremiumInput label="Name des Kindes (zur Zuordnung)" value={child.name} editable={!disabled} onChangeText={name => updateChild(index, { name })} />
          <CareDateInput label="Geburtsdatum des Kindes" value={child.dateOfBirth} onChange={date => updateChild(index, { dateOfBirth: parseGermanDate(date) ?? date })} />
          <PremiumInput label="Verhältnis zum Kind" value={child.relationship} editable={!disabled} onChangeText={relationship => updateChild(index, { relationship })} />
          <CareDateInput label="Elterneigenschaft seit (falls abweichend)" value={child.parenthoodSince ?? ''} onChange={date => updateChild(index, { parenthoodSince: (parseGermanDate(date) ?? date) || null })} />
          <PremiumButton title="Kindereintrag entfernen" size="sm" variant="secondary" disabled={disabled}
            onPress={() => onChange({ children: value.children?.filter((_, i) => i !== index) })} />
        </>}
      </View>)}
      {!readOnly ? <PremiumButton title="Kind ergänzen" variant="secondary" size="sm" disabled={disabled || (value.children?.length ?? 0) >= 20}
        onPress={() => onChange({ parenthood: true, children: [...(value.children ?? []), { name: '', dateOfBirth: '', relationship: '', parenthoodSince: null }] })} /> : null}
    </> : null}
    {heading('Aufenthalt & Beschäftigungsberechtigung', 'Nur soweit für die Beschäftigung erforderlich. Nachweise unter Dokumente hinterlegen.')}
    {field('residencePermitType', 'Aufenthaltstitel / Beschäftigungsberechtigung')}
    {date('residencePermitValidUntil', 'Aufenthaltstitel gültig bis')}
    {date('employmentPermissionValidUntil', 'Beschäftigungsberechtigung gültig bis')}
    {heading('Interne Abrechnungsschlüssel', 'Von der Lohnabrechnung anhand der tatsächlichen Beschäftigung und Nachweise festlegen.')}
    {field('personGroup', 'Personengruppe (3 Ziffern)')}{field('contributionGroup', 'Beitragsgruppe (4 Ziffern)')}
    {field('occupationKey', 'Tätigkeitsschlüssel (9 Ziffern)')}
  </View>;
}
