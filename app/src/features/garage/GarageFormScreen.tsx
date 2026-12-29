import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Form } from '@/components/browser/Form';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Txt } from '@/components/ui/Txt';
import { breakpoints, colors, radius, space } from '@/theme';

import { useGarageForm } from './GarageFormProvider';
import { sections } from './sections';
import { steps } from './values';

/** Short steps on phones and tablets, one page from 1024 px. */
export default function GarageFormScreen() {
  const wide = useWindowDimensions().width >= breakpoints.desktop;
  return wide ? <OnePage /> : <OneStep />;
}

function OnePage() {
  const { garage, error, send } = useGarageForm();
  return (
    <Page title={garage ? 'Edit garage' : 'Add a garage'} back="/owner/garages" narrow={720}>
      <DraftNotice />
      {sections.map((Section, i) => (
        <Card key={steps[i].title}>
          <Txt variant="cardTitle" headingLevel={2}>
            {steps[i].title}
          </Txt>
          <Form>
            <Section />
          </Form>
        </Card>
      ))}
      {error && <Notice>{error}</Notice>}
      <Button label={garage ? 'Save' : 'Add garage'} full onPress={() => send()} />
    </Page>
  );
}

function OneStep() {
  const { garage, error, check, send, stepHref, draftNotice } = useGarageForm();
  const params = useLocalSearchParams<{ step?: string }>();
  const step = Math.min(steps.length, Math.max(1, Math.trunc(Number(params.step)) || 1)) - 1;
  const last = step === steps.length - 1;
  const Section = sections[step];

  function next() {
    if (!check(steps[step].fields)) return;
    draftNotice?.hide();
    router.push(stepHref(step + 1));
  }

  return (
    <Page title={garage ? 'Edit garage' : 'Add a garage'} back={step > 0 ? stepHref(step - 1) : '/owner/garages'} narrow>
      <View style={styles.progress}>
        <View aria-hidden style={styles.dots}>
          {steps.map((s, i) => (
            <View key={s.title} style={[styles.dot, i <= step && styles.done]} />
          ))}
        </View>
        <Txt variant="small" color="neutralText">
          Step {step + 1} of {steps.length}
        </Txt>
      </View>
      <Txt variant="heading" headingLevel={2}>
        {steps[step].title}
      </Txt>
      <DraftNotice />
      <Form>
        <Section onEnter={last ? undefined : next} />
        {error && <Notice>{error}</Notice>}
        {!last && <Button label="Next" full onPress={next} />}
        {/* Someone who only changes the price need not walk through every step. */}
        {(last || garage) && <Button label={garage ? 'Save' : 'Add garage'} variant={last ? 'primary' : 'secondary'} full onPress={() => send(step)} />}
      </Form>
    </Page>
  );
}

function DraftNotice() {
  const { draftNotice } = useGarageForm();
  if (!draftNotice) return null;
  return (
    <View style={styles.draft}>
      <Notice tone="info">We kept what you entered before.</Notice>
      <Button label="Start again" variant="secondary" onPress={draftNotice.startAgain} />
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { gap: space.sm },
  dots: { flexDirection: 'row', gap: space.xs },
  dot: { flex: 1, height: 4, borderRadius: radius.full, backgroundColor: colors.border },
  done: { backgroundColor: colors.primary },
  draft: { gap: space.sm },
});
