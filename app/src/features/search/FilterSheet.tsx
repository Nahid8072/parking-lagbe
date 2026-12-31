import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { overlaysClosed } from '@/components/browser/overlays';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { Choices } from '@/components/ui/Choices';
import { FieldGroup } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';
import { vehicleTypes } from '@/features/account/api';
import { useAmenities } from '@/features/garage/api';
import { space } from '@/theme';

import type { Filters } from './api';
import { defaultRadius, radiusOptions, sortOptions } from './choices';

type Props = { open: boolean; onClose: () => void; filters: Filters; radius: number; onChange: (filters: Filters, radius: number) => void };

export const noFilters: Filters = { vehicle: 'car', maxPrice: '', amenities: [], available: false, sort: 'distance' };

/** Give it a new `key` each time it opens, so that it starts from what is in use. */
export function FilterSheet({ open, onClose, filters, radius, onChange }: Props) {
  const [f, setF] = useState(filters);
  const [far, setFar] = useState(radius);
  const [error, setError] = useState<string>();
  const { data: amenities } = useAmenities();
  const set = (change: Partial<Filters>) => setF({ ...f, ...change });

  async function use(next: Filters, distance: number) {
    if (next.maxPrice && !(/^\d{1,5}(\.\d{1,2})?$/.test(next.maxPrice) && Number(next.maxPrice) > 0)) return setError('Enter a valid hourly price');
    onClose();
    await overlaysClosed();
    onChange(next, distance);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Sort and filter"
      footer={
        <View style={styles.buttons}>
          <Button label="Clear all" variant="secondary" onPress={() => use(noFilters, defaultRadius)} />
          <View style={styles.main}>
            <Button label="Show garages" full onPress={() => use(f, far)} />
          </View>
        </View>
      }
    >
      <Choices label="Show first" options={sortOptions} value={f.sort} onChange={(sort) => set({ sort })} />
      <Choices label="Vehicle" options={vehicleTypes} value={f.vehicle} onChange={(vehicle) => set({ vehicle })} />
      <Checkbox label="Only garages with a free space" checked={f.available} onChange={(available) => set({ available })} />
      <Input
        label="Highest price per hour"
        kind="amount"
        prefix="৳"
        value={f.maxPrice}
        onChangeText={(maxPrice) => {
          set({ maxPrice: maxPrice.trim() });
          setError(undefined);
        }}
        onSubmitEditing={() => use(f, far)}
        placeholder="Any price"
        autoComplete="off"
        maxLength={8}
        error={error}
      />
      <Choices label="Within" options={radiusOptions} value={String(far)} onChange={(v) => setFar(Number(v))} />
      {!!amenities?.length && (
        <FieldGroup>
          <Txt variant="label">Must have</Txt>
          <View role="group" aria-label="Must have" style={styles.row}>
            {amenities.map((a) => {
              const on = f.amenities.includes(a.id);
              return <Chip key={a.id} label={a.name} selected={on} onPress={() => set({ amenities: on ? f.amenities.filter((id) => id !== a.id) : [...f.amenities, a.id] })} />;
            })}
          </View>
        </FieldGroup>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  buttons: { flexDirection: 'row', gap: space.sm },
  main: { flex: 1, minWidth: 0 },
});
