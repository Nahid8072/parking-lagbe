import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { Chip } from '@/components/ui/Chip';
import { Choices } from '@/components/ui/Choices';
import { FieldGroup, FieldNote } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { ErrorState } from '@/components/ui/Message';
import { Select } from '@/components/ui/Select';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { Txt } from '@/components/ui/Txt';
import { vehicleTypes } from '@/features/account/api';
import { formatClock } from '@/lib/format';
import { space } from '@/theme';

import { useAmenities } from './api';
import { useGarageForm } from './GarageFormProvider';
import { LocationPicker } from './LocationPicker';
import { PhotoField } from './PhotoField';
import { districtOptions, divisionOf, divisionOptions } from './places';
import { showPosition } from './position';

type SectionProps = { onEnter?: () => void };

function BasicsSection({ onEnter }: SectionProps) {
  const { values, set, errors } = useGarageForm();
  return (
    <>
      <PhotoField />
      <Input label="Garage name" value={values.name} onChangeText={(name) => set({ name })} error={errors.name} placeholder="Abir Home Parking" autoComplete="off" maxLength={120} onSubmitEditing={onEnter} />
      <Choices label="Who can park here" options={vehicleTypes} value={values.vehicle_type} onChange={(vehicle_type) => set({ vehicle_type })} />
    </>
  );
}

function AddressSection({ onEnter }: SectionProps) {
  const { values, set, errors } = useGarageForm();
  return (
    <>
      <Select
        label="Division"
        options={divisionOptions}
        value={values.division}
        onChange={(division) => set({ division, ...(divisionOf(values.district) !== division && { district: '' }) })}
      />
      <Select label="District" options={districtOptions(values.division)} value={values.district} onChange={(district) => set({ district, division: divisionOf(district) })} error={errors.district} />
      <Input label="Area" value={values.area} onChangeText={(area) => set({ area })} error={errors.area} placeholder="Matikata" autoComplete="off" maxLength={120} onSubmitEditing={onEnter} />
      <Input label="Full address" value={values.address} onChangeText={(address) => set({ address })} error={errors.address} placeholder="House 445, Road 2, Matikata" autoComplete="off" maxLength={300} onSubmitEditing={onEnter} />
      <Input label="Landmark (optional)" value={values.landmark} onChangeText={(landmark) => set({ landmark })} placeholder="Near the local market" autoComplete="off" maxLength={200} onSubmitEditing={onEnter} />
      <Input label="Postal code (optional)" kind="number" value={values.postal_code} onChangeText={(postal_code) => set({ postal_code })} error={errors.postal_code} autoComplete="off" maxLength={4} onSubmitEditing={onEnter} />
    </>
  );
}

function LocationSection() {
  const { values, set, errors } = useGarageForm();
  const [open, setOpen] = useState(false);
  const [times, setTimes] = useState(0);
  const { position } = values;
  return (
    <FieldGroup>
      <Txt variant="label">Position of the entrance</Txt>
      {position ? (
        <View style={styles.position}>
          <Icon name="map-pin" color="primary" />
          <View style={styles.words}>
            <Txt>Latitude {position.latitude.toFixed(6)}</Txt>
            <Txt>Longitude {position.longitude.toFixed(6)}</Txt>
          </View>
        </View>
      ) : (
        <Txt color="neutralText">Drivers are guided to this point, so choose it with care.</Txt>
      )}
      <FieldNote id="garage-position-note" error={errors.position} />
      <Button
        label={position ? 'Change the location' : 'Choose the location'}
        variant="secondary"
        icon="map-pin"
        full
        onPress={() => {
          setTimes(times + 1);
          setOpen(true);
        }}
      />
      <LocationPicker
        key={times}
        open={open}
        onClose={() => setOpen(false)}
        value={position}
        onPick={(p) => {
          // As exact as what is shown: about 10 cm.
          const [latitude, longitude] = showPosition(p).split(', ').map(Number);
          set({ position: { latitude, longitude } });
          setOpen(false);
        }}
      />
    </FieldGroup>
  );
}

function PriceSection({ onEnter }: SectionProps) {
  const { values, set, errors } = useGarageForm();
  return (
    <>
      <Input label="Price per hour" kind="amount" prefix="৳" value={values.price_per_hour} onChangeText={(price_per_hour) => set({ price_per_hour })} error={errors.price_per_hour} placeholder="45" autoComplete="off" maxLength={8} onSubmitEditing={onEnter} />
      <Input label="Parking spaces" kind="number" value={values.total_spaces} onChangeText={(total_spaces) => set({ total_spaces })} error={errors.total_spaces} hint="How many vehicles fit at the same time" autoComplete="off" maxLength={4} onSubmitEditing={onEnter} />
      <View>
        <Checkbox label="Drivers can pay me at the garage" checked={values.pay_at_garage} onChange={(pay_at_garage) => set({ pay_at_garage })} />
        <Txt variant="small" color="neutralText">
          They pay you with cash, bKash or Nagad. We take no share and make no refunds. When a driver comes, press “Driver is here” in your bookings within 30 minutes. If you do not, the space is given free.
        </Txt>
      </View>
    </>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
/** Every 30 minutes, from 00:00 to 24:00. */
const clockTimes = Array.from({ length: 49 }, (_, i) => `${pad(Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);
const timeOption = (value: string) => ({ value, label: value === '24:00' ? `${formatClock(value)} (midnight)` : formatClock(value) });

/** Also offers a time that is already saved but does not fall on a half hour. */
const timeOptions = (from: string, to: string, saved: string) =>
  [...new Set([...clockTimes, ...(saved ? [saved] : [])])]
    .filter((t) => (t >= from && t <= to) || t === saved)
    .sort()
    .map(timeOption);

const status = [
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed for now' },
] as const;

function HoursSection() {
  const { values, set, errors } = useGarageForm();
  const always = values.open_time === '00:00' && values.close_time === '24:00';
  return (
    <>
      <View style={styles.row}>
        <Chip label="Open 24 hours" selected={always} onPress={() => set(always ? { open_time: '', close_time: '' } : { open_time: '00:00', close_time: '24:00' })} />
      </View>
      <Select
        label="Opens at"
        options={timeOptions('00:00', '23:30', values.open_time)}
        value={values.open_time}
        // The closing time comes along, because an error there may be solved by this.
        onChange={(open_time) => set({ open_time, close_time: values.close_time })}
        error={errors.open_time}
      />
      <Select
        label="Closes at"
        options={timeOptions('00:30', '24:00', values.close_time)}
        value={values.close_time}
        onChange={(close_time) => set({ close_time })}
        error={errors.close_time}
        hint="The same hours every day. A garage cannot stay open past midnight."
      />
      <Choices label="Status" options={status} value={values.is_active ? 'open' : 'closed'} onChange={(v) => set({ is_active: v === 'open' })} hint="Nobody can book while it is closed. You can change this at any time." />
    </>
  );
}

function ExtrasSection() {
  const { values, set } = useGarageForm();
  const { data, error, refetch } = useAmenities();
  const chosen = values.amenity_ids;
  return (
    <>
      <FieldGroup>
        <Txt id="amenities-label" variant="label">
          Amenities (optional)
        </Txt>
        {data && (
          <View role="group" aria-labelledby="amenities-label" style={styles.row}>
            {data.map((a) => {
              const on = chosen.includes(a.id);
              return <Chip key={a.id} label={a.name} selected={on} onPress={() => set({ amenity_ids: on ? chosen.filter((id) => id !== a.id) : [...chosen, a.id] })} />;
            })}
          </View>
        )}
        {!data && error && <ErrorState title="The amenities could not be loaded" onRetry={refetch} />}
        {!data && !error && (
          <Loading>
            <Skeleton height={200} />
          </Loading>
        )}
      </FieldGroup>
      <Input label="Description (optional)" multiline value={values.description} onChangeText={(description) => set({ description })} maxLength={1000} hint="Anything a driver should know, such as a narrow gate" />
    </>
  );
}

/** In the order of `steps`. */
export const sections = [BasicsSection, AddressSection, LocationSection, PriceSection, HoursSection, ExtrasSection];

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  position: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.xs },
  words: { flex: 1, minWidth: 0 },
});
