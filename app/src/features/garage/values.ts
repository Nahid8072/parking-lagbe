import type { Position } from '@/components/browser/position';
import type { VehicleType } from '@/features/account/api';

import type { Garage, GarageInput } from './api';

/** The form as it is typed: numbers stay text until they are sent. */
export type Values = {
  name: string;
  image_path: string;
  vehicle_type: VehicleType;
  division: string;
  district: string;
  area: string;
  address: string;
  landmark: string;
  postal_code: string;
  position: Position | null;
  price_per_hour: string;
  total_spaces: string;
  pay_at_garage: boolean;
  open_time: string;
  close_time: string;
  is_active: boolean;
  amenity_ids: string[];
  description: string;
};
export type FieldName = keyof Values;
export type Errors = Partial<Record<FieldName, string>>;

export const valuesOf = (g?: Garage): Values => ({
  name: g?.name ?? '',
  image_path: g?.image_path ?? '',
  vehicle_type: g?.vehicle_type ?? 'car',
  division: g?.division ?? '',
  district: g?.district ?? '',
  area: g?.area ?? '',
  address: g?.address ?? '',
  landmark: g?.landmark ?? '',
  postal_code: g?.postal_code ?? '',
  position: g ? { latitude: g.latitude, longitude: g.longitude } : null,
  price_per_hour: g?.price_per_hour.replace(/\.00$/, '') ?? '',
  total_spaces: g ? String(g.total_spaces) : '',
  pay_at_garage: g?.pay_at_garage ?? false,
  open_time: g?.open_time ?? '',
  close_time: g?.close_time ?? '',
  is_active: g?.is_active ?? true,
  amenity_ids: g?.amenity_ids ?? [],
  description: g?.description ?? '',
});

export function inputOf({ position, total_spaces, ...rest }: Values): GarageInput {
  return { ...rest, ...position!, price_per_hour: rest.price_per_hour.trim(), total_spaces: Number(total_spaces) };
}

/** PRD 12, sections A to G. G shares a step with F, because it is one optional field. */
export const steps = [
  { title: 'Photo and name', fields: ['image_path', 'name', 'vehicle_type'] },
  { title: 'Address', fields: ['division', 'district', 'area', 'address', 'landmark', 'postal_code'] },
  { title: 'Location', fields: ['position'] },
  { title: 'Price and spaces', fields: ['price_per_hour', 'total_spaces', 'pay_at_garage'] },
  { title: 'Opening hours', fields: ['open_time', 'close_time', 'is_active'] },
  { title: 'Amenities and description', fields: ['amenity_ids', 'description'] },
] as const satisfies readonly { title: string; fields: readonly FieldName[] }[];

const badHours = 'Check opening and closing times';

// In the words of PRD 26.2. The service checks everything again.
const checks: { [name in FieldName]?: (v: Values) => string | false } = {
  image_path: (v) => !v.image_path && 'Add a photo of the garage',
  name: (v) => v.name.trim().length < 2 && 'Enter a garage name',
  district: (v) => !v.district && 'Choose a district',
  area: (v) => !v.area.trim() && 'Enter the area',
  address: (v) => !v.address.trim() && 'Enter the full address',
  postal_code: (v) => !/^(\d{4})?$/.test(v.postal_code.trim()) && 'A postal code has 4 digits',
  position: (v) => !v.position && 'Select the garage location',
  price_per_hour: (v) => (!/^\d{1,5}(\.\d{1,2})?$/.test(v.price_per_hour.trim()) || !/[1-9]/.test(v.price_per_hour)) && 'Enter a valid hourly price',
  total_spaces: (v) => !/^0*[1-9]\d{0,3}$/.test(v.total_spaces.trim()) && 'Enter at least one parking space',
  open_time: (v) => !v.open_time && badHours,
  // Texts such as 06:00 and 24:00 sort like the times they stand for.
  close_time: (v) => (!v.close_time || v.close_time <= v.open_time) && badHours,
};

export function findErrors(values: Values, names: readonly FieldName[]): Errors {
  const errors: Errors = {};
  for (const name of names) {
    const message = checks[name]?.(values);
    if (message) errors[name] = message;
  }
  return errors;
}
