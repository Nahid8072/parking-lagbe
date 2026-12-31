import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Txt } from '@/components/ui/Txt';
import { space } from '@/theme';

/** Names on the left, values on the right. A value of null leaves the line out. */
export function Lines({ lines }: { lines: [name: string, value: string | null][] }) {
  return (
    <Card>
      {lines.map(
        ([name, value]) =>
          value !== null && (
            <View key={name} style={styles.line}>
              <Txt variant="small" color="neutralText">
                {name}
              </Txt>
              <Txt variant="label" align="right" style={styles.value}>
                {value}
              </Txt>
            </View>
          ),
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: space.lg, paddingVertical: 2 },
  value: { flex: 1, minWidth: 0 },
});
