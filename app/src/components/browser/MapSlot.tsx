import { Component, Suspense, type ReactNode } from 'react';

import { Loading } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';

type Props = { children: ReactNode; /** What stands here when there is no map. */ fallback: ReactNode };

export const mapsAreSetUp = !!process.env.EXPO_PUBLIC_GOOGLE_MAPS_WEB_KEY;

/** Holds a map whose code is loaded only now. Without a key nothing is loaded at all. */
export function MapSlot({ children, fallback }: Props) {
  if (!mapsAreSetUp) return fallback;
  return (
    <Boundary fallback={fallback}>
      <Suspense fallback={<MapLoading />}>{children}</Suspense>
    </Boundary>
  );
}

export function MapLoading() {
  return (
    <div data-map-cover="">
      <Loading label="Loading the map">
        <Spinner size={32} />
      </Loading>
    </div>
  );
}

/** Its code did not arrive, for example because the connection was lost. */
class Boundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
