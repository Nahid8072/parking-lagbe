import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { useSession, type Role } from '@/lib/session';

export type Profile = { id: string; full_name: string; phone: string | null; role: Role; avatar_url: string | null };

export const vehicleTypes = [
  { value: 'car', label: 'Car' },
  { value: 'suv', label: 'SUV' },
  { value: 'motorcycle', label: 'Motorcycle' },
  { value: 'other', label: 'Other' },
] as const;
export type VehicleType = (typeof vehicleTypes)[number]['value'];
export const vehicleTypeLabel = (type: VehicleType) => vehicleTypes.find((t) => t.value === type)?.label ?? 'Other';

export type VehicleInput = { vehicle_type: VehicleType; registration_number: string; brand: string; model: string; color: string };
export type Vehicle = { id: string; vehicle_type: VehicleType; registration_number: string; brand: string | null; model: string | null; color: string | null };

/** The person is part of every key, so one account never sees what another one loaded. */
function useUserId() {
  const session = useSession();
  return session.status === 'user' ? session.id : undefined;
}

export function useProfile() {
  const user = useUserId();
  return useQuery({ queryKey: ['me', user], enabled: !!user, queryFn: ({ signal }) => api<Profile>('/v1/me', { signal }) });
}

export function useSaveProfile() {
  const user = useUserId();
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (body: { full_name: string; phone: string }) => api<Profile>('/v1/me', { method: 'PATCH', body }),
    onSuccess: (profile) => cache.setQueryData(['me', user], profile),
  });
}

export function useVehicles() {
  const user = useUserId();
  return useQuery({ queryKey: ['vehicles', user], enabled: !!user, queryFn: ({ signal }) => api<Vehicle[]>('/v1/vehicles', { signal }) });
}

export function useVehicle(id: string) {
  const user = useUserId();
  return useQuery({ queryKey: ['vehicles', user, id], enabled: !!user, queryFn: ({ signal }) => api<Vehicle>(`/v1/vehicles/${encodeURIComponent(id)}`, { signal }) });
}

/** Adds a vehicle, or changes the one with this ID. */
export function useSaveVehicle(id?: string) {
  const user = useUserId();
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (body: VehicleInput) => (id ? api<Vehicle>(`/v1/vehicles/${id}`, { method: 'PATCH', body }) : api<Vehicle>('/v1/vehicles', { method: 'POST', body })),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['vehicles', user] }),
  });
}

export function useDeleteVehicle(id: string) {
  const user = useUserId();
  const cache = useQueryClient();
  return useMutation({
    mutationFn: () => api<void>(`/v1/vehicles/${id}`, { method: 'DELETE' }),
    // Only the list: the page of the deleted vehicle is still open and must not ask for it again.
    onSuccess: () => cache.invalidateQueries({ queryKey: ['vehicles', user], exact: true }),
  });
}
