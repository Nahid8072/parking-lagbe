import { Page } from '@/components/ui/Page';
import { Notice } from '@/components/ui/Notice';
import { Txt } from '@/components/ui/Txt';

/** Holds the place of the approved texts, which come before real people use the site (steps 14.4 and 15). */
export function LegalScreen({ title, points }: { title: string; points: string[] }) {
  return (
    <Page title={title} back="/register" narrow>
      <Notice tone="info">This is a draft for testing. The final text is still being written.</Notice>
      {points.map((p) => (
        <Txt key={p}>{p}</Txt>
      ))}
    </Page>
  );
}
