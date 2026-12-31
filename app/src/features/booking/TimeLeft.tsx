import { StyleSheet, View } from 'react-native';

import { Txt } from '@/components/ui/Txt';
import { useSecond } from '@/lib/useNow';

/** Only shows the time. The service ends the booking, and then the page changes. */
export function TimeLeft({ until }: { until: number }) {
  const now = useSecond();
  const left = now && Math.max(0, Math.ceil((until - now) / 1000));
  if (now && !left) return <Txt color="dangerText">Payment deadline has passed</Txt>;
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(left / 3600);
  return (
    <View>
      <Txt variant="title" role="timer" aria-label="Time left to pay" style={styles.digits}>
        {now ? `${h ? `${h}:` : ''}${pad(Math.floor(left / 60) % 60)}:${pad(left % 60)}` : ' '}
      </Txt>
      <Txt>left to pay. After that the space is free for others.</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  digits: { fontVariant: ['tabular-nums'] },
});
