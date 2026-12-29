import { useState } from 'react';
import { Linking } from 'react-native';

import { whereAmI, type Position } from '@/components/browser/position';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';

import { dhaka, googleMapsLink, inBangladesh, readPosition, showPosition } from './position';

type Props = { open: boolean; onClose: () => void; value: Position | null; onPick: (position: Position) => void };
type Found = Position & { accuracy: number };
type State = {
  text: string;
  /** Chosen by the owner, so the phone's location must not replace it by itself. */
  placed: boolean;
  /** Where the phone is, waiting for the owner to say that the garage is there. */
  found?: Found;
  note?: string;
  problem?: string;
  error?: string;
};

/**
 * Sets the exact place of a garage. Until the map arrives in Step 7 the owner uses the phone's
 * location or types it. The map will read and write the same `text`, `placed` and `found`.
 * Give it a new `key` each time it opens, so that it starts from `value`.
 */
export function LocationPicker({ open, onClose, value, onPick }: Props) {
  const [state, setState] = useState<State>({ text: value ? showPosition(value) : '', placed: !!value });
  const change = (next: Partial<State>) => setState((s) => ({ ...s, note: undefined, problem: undefined, error: undefined, found: undefined, ...next }));
  const position = readPosition(state.text);

  const moveTo = (p: Found) => change({ text: showPosition(p), note: `This is your location, right to about ${p.accuracy} m.` });

  async function locate() {
    change({});
    try {
      const p = await whereAmI();
      if (!inBangladesh(p)) return change({ problem: 'You are not in Bangladesh now. Select the location manually' });
      // Read again here: the owner may have typed a position while the phone was searching.
      setState((s) =>
        s.placed ? { ...s, found: p } : { ...s, text: showPosition(p), error: undefined, note: `This is your location, right to about ${p.accuracy} m.` },
      );
    } catch (e) {
      change({ problem: (e as Error).message });
    }
  }

  function confirm() {
    if (typeof position === 'string') return change({ error: position });
    onPick(position);
  }

  return (
    <Sheet open={open} onClose={onClose} title="Garage location" full footer={<Button label="Use this location" full onPress={confirm} />}>
      <Txt>Stand at the entrance of the garage and use your location, or enter the position yourself.</Txt>
      <Button label="Use my location" variant="secondary" icon="locate" full onPress={locate} />
      {state.problem && <Notice>{state.problem}</Notice>}
      {state.found && (
        <>
          <Notice tone="info">{`You are at ${showPosition(state.found)}, right to about ${state.found.accuracy} m. The position you chose has not changed.`}</Notice>
          <Button label="Move the garage to my location" variant="secondary" full onPress={() => moveTo(state.found!)} />
        </>
      )}
      <Input
        label="Latitude and longitude"
        value={state.text}
        onChangeText={(text) => change({ text, placed: !!text.trim() })}
        onSubmitEditing={confirm}
        placeholder={showPosition(dhaka)}
        autoComplete="off"
        spellCheck={false}
        error={state.error}
        hint={state.note ?? 'In Google Maps, hold a finger on the entrance. Copy the two numbers that appear and paste them here.'}
      />
      {typeof position !== 'string' && (
        <Button label="Check it in Google Maps" variant="plain" icon="map" full onPress={() => void Linking.openURL(googleMapsLink(position))} />
      )}
    </Sheet>
  );
}
