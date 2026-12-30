import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { fieldStyles } from '@/components/ui/Field';
import { Txt } from '@/components/ui/Txt';
import { changeMotion } from '@/lib/web';
import { space } from '@/theme';

import { dayLabel, timesLabel, type Period } from './period';
import { PeriodSheet } from './PeriodSheet';

/** Always shows the chosen time, and changes it. Without a period the page does not know the time yet. */
export function PeriodButton({ period, now, onChange }: { period: Period | null; now: number; onChange: (p: Period) => unknown }) {
  const [open, setOpen] = useState(false);
  const [times, setTimes] = useState(0);
  const day = period ? dayLabel(period.day, now) : ' ';
  const clock = period ? timesLabel(period) : ' ';
  return (
    <>
      <Pressable
        {...({ 'aria-haspopup': 'dialog' } as object)}
        role="button"
        aria-label={`Time: ${day} ${clock}`}
        onPress={() => {
          setTimes(times + 1);
          setOpen(true);
        }}
        disabled={!period}
        style={[fieldStyles.box, styles.button, changeMotion]}
      >
        <Icon name="calendar" size={20} color="deepPurple" />
        <View style={styles.words}>
          <Txt variant="caption" color="neutralText">
            {/* The space keeps the two lines apart when they are read as one text. */}
            {`${day} `}
          </Txt>
          <Txt variant="label">{clock}</Txt>
        </View>
      </Pressable>
      {period && <PeriodSheet key={times} open={open} onClose={() => setOpen(false)} value={period} now={now} onChange={onChange} />}
    </>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: space.md, paddingVertical: space.xs, gap: space.sm },
  words: { flex: 1, minWidth: 0 },
});
