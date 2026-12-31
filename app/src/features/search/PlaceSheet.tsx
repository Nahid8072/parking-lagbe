import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { overlaysClosed } from '@/components/browser/overlays';
import { Input } from '@/components/ui/Input';
import { ListRow, Rows } from '@/components/ui/ListRow';
import { ErrorState } from '@/components/ui/Message';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { Loading, Skeleton } from '@/components/ui/Skeleton';
import { Txt } from '@/components/ui/Txt';
import { errorText } from '@/lib/errors';
import { randomId } from '@/lib/randomId';
import { space } from '@/theme';

import { placePosition, useMatches } from './api';
import type { Place } from './choices';

type Props = { open: boolean; onClose: () => void; onPlace: (place: Place) => void; onGarage: (id: string) => void; onNearMe: () => void };

/** Where to look: near me, an area with garages, one garage by name, or any address. */
export function PlaceSheet({ open, onClose, onPlace, onGarage, onNearMe }: Props) {
  const [typed, setTyped] = useState('');
  const [text, setText] = useState('');
  const [session] = useState(randomId); // joins the typing and the choice of one person into one bill
  const [problem, setProblem] = useState<string>();
  useEffect(() => {
    const timer = setTimeout(() => setText(typed.trim().replace(/\s+/g, ' ')), 300);
    return () => clearTimeout(timer);
  }, [typed]);
  const { data, error, refetch } = useMatches(text, session, open);

  async function leave(then: () => void) {
    onClose();
    await overlaysClosed();
    then();
  }
  async function pickAddress(id: string, name: string) {
    setProblem(undefined);
    try {
      const at = await placePosition(id, session);
      await leave(() => onPlace({ ...at, name }));
    } catch (e) {
      setProblem(errorText(e));
    }
  }

  const none = data && !data.areas.length && !data.garages.length && !data.places.length;
  return (
    <Sheet open={open} onClose={onClose} title="Where do you want to park?" full>
      <Input
        {...({ dataSet: { autofocus: '' } } as object)}
        label="Area, address or garage"
        kind="search"
        icon="search"
        value={typed}
        onChangeText={(t) => {
          setTyped(t);
          setProblem(undefined);
        }}
        placeholder="Dhanmondi"
        autoComplete="off"
        maxLength={80}
      />
      {problem && <Notice>{problem}</Notice>}
      {!text && (
        <Rows>
          <ListRow icon="locate" label="Use my location" onPress={() => leave(onNearMe)} />
        </Rows>
      )}
      {!data && error && <ErrorState text={errorText(error)} onRetry={refetch} />}
      {!data && !error && (
        <Loading>
          <View style={{ gap: space.sm }}>
            <Skeleton height={56} />
            <Skeleton height={56} />
          </View>
        </Loading>
      )}
      {!!data?.areas.length && (
        <Group title={text ? 'Areas' : 'Areas with garages'}>
          {data.areas.map((a) => (
            <ListRow
              key={`${a.name}|${a.district}`}
              icon="map-pin"
              label={a.name}
              note={`${a.district}, ${a.garages} ${a.garages === 1 ? 'garage' : 'garages'}`}
              onPress={() => leave(() => onPlace({ latitude: a.latitude, longitude: a.longitude, name: a.name }))}
            />
          ))}
        </Group>
      )}
      {!!data?.garages.length && (
        <Group title="Garages">
          {data.garages.map((g) => (
            <ListRow key={g.id} icon="warehouse" label={g.name} note={`${g.area}, ${g.district}`} onPress={() => leave(() => onGarage(g.id))} />
          ))}
        </Group>
      )}
      {!!data?.places.length && (
        <Group title="Addresses">
          {data.places.map((p) => (
            <ListRow key={p.id} icon="map-pin" label={p.name} note={p.detail} onPress={() => void pickAddress(p.id, p.name)} />
          ))}
        </Group>
      )}
      {/* Google's terms ask for its name next to its results. */}
      {!!data?.places.length && (
        <Txt variant="small" color="neutralText">
          Addresses from Google Maps
        </Txt>
      )}
      {none && (
        <Txt color="neutralText" align="center">
          {data.incomplete ? 'No area or garage has this name, and address search is not available now. Try the name of an area.' : 'Nothing found. Try the name of an area.'}
        </Txt>
      )}
    </Sheet>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <Txt variant="label" headingLevel={3}>
        {title}
      </Txt>
      <Rows>{children}</Rows>
    </View>
  );
}
