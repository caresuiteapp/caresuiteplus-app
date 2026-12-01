import { useState } from 'react';
import { Linking, Platform, Text, View } from 'react-native';
import { PremiumButton } from '@/components/ui/PremiumButton';
import { useAdaptiveContentStyles } from '@/design/tokens/carelightadaptive';
import { SurfaceContrastProvider } from '@/design/tokens/surfaceContrast';

const forms = [
  { key: 'Minijob', description: 'Mit Angaben zu weiteren Beschäftigungen und Rentenversicherung.' },
  { key: 'Teilzeit', description: 'Mit Angaben zu Arbeitszeit, ELStAM und Sozialversicherung.' },
  { key: 'Vollzeit', description: 'Mit Angaben zu Beschäftigung, ELStAM und Sozialversicherung.' },
] as const;

export function PersonnelQuestionnaireDownloads() {
  return <SurfaceContrastProvider tone="light"><QuestionnaireDownloadsContent /></SurfaceContrastProvider>;
}

function QuestionnaireDownloadsContent() {
  const content = useAdaptiveContentStyles();
  const [error, setError] = useState('');
  async function open(key: string, download: boolean) {
    setError('');
    const file = `CareSuite_Personalfragebogen_${key}_Vorschau.pdf`;
    const path = `/forms/personnel/${file}`;
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        if (download) {
          const anchor = document.createElement('a');
          anchor.href = path; anchor.download = file;
          document.body.appendChild(anchor); anchor.click(); anchor.remove();
        } else window.open(path, '_blank', 'noopener,noreferrer');
      } else await Linking.openURL(`https://www.caresuiteplus.app${path}`);
    } catch { setError('Der Fragebogen konnte nicht geöffnet werden. Bitte erneut versuchen.'); }
  }
  return <View testID="personnel-questionnaire-surface" style={{ gap: 16, padding: 18, backgroundColor: '#f4f8fc', borderRadius: 18 }}>
    <Text style={content.bodyStrong}>Personalfragebögen</Text>
    <Text style={content.caption}>Jeweils fünf A4-Seiten. Am Bildschirm ausfüllen oder ausdrucken.</Text>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
      {forms.map(form => <View key={form.key} style={{ flexGrow: 1, flexBasis: 240, minWidth: 0, maxWidth: '100%', padding: 16, borderRadius: 16, borderWidth: 1, borderColor: '#7398b4', gap: 12 }}>
        <Text style={content.bodyStrong}>{form.key}</Text><Text style={content.body}>{form.description}</Text>
        <PremiumButton title="PDF herunterladen" size="sm" onPress={() => void open(form.key, true)} />
        <PremiumButton title="Öffnen / drucken" size="sm" variant="secondary" onPress={() => void open(form.key, false)} />
      </View>)}
    </View>
    {error ? <Text style={content.error}>{error}</Text> : null}
  </View>;
}
