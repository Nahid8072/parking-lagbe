import type { Position } from '@/components/browser/position';

/** Where a map opens when nothing is known yet: the centre of Dhaka. */
export const dhaka: Position = { latitude: 23.8103, longitude: 90.4125 };

/** The same box as in the garage service. */
export const inBangladesh = (p: Position) => p.latitude >= 20.5 && p.latitude <= 26.7 && p.longitude >= 88 && p.longitude <= 92.7;

export const showPosition = (p: Position) => `${p.latitude.toFixed(6)}, ${p.longitude.toFixed(6)}`;

/** Reads what people copy from Google Maps: "23.8103, 90.4125". */
export function readPosition(text: string): Position | string {
  const parts = /^\s*\(?(-?\d{1,3}(?:\.\d+)?)[\s,]+(-?\d{1,3}(?:\.\d+)?)\)?\s*$/.exec(text);
  if (!parts) return text.trim() ? 'Enter two numbers, such as 23.810300, 90.412500' : 'Select the garage location';
  const position = { latitude: Number(parts[1]), longitude: Number(parts[2]) };
  return inBangladesh(position) ? position : 'Select a location in Bangladesh';
}

export const googleMapsLink = (p: Position) => `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`;
