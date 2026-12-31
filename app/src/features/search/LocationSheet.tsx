import { View } from 'react-native';

import { overlaysClosed } from '@/components/browser/overlays';
import { Button } from '@/components/ui/Button';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';
import { space } from '@/theme';

/** `ask` explains before the browser asks. `refused` says how to allow it, because the browser will not ask again. */
export type LocationTalk = 'ask' | 'refused';

type Props = { about: LocationTalk; open: boolean; onClose: () => void; onAgree: () => void; onArea: () => void };

export function LocationSheet({ about, open, onClose, onAgree, onArea }: Props) {
  async function leave(then: () => void) {
    onClose();
    await overlaysClosed();
    then();
  }
  const ask = about === 'ask';
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={ask ? 'Use your location?' : 'Your location is blocked'}
      footer={
        <View style={{ gap: space.sm }}>
          {ask && <Button label="Continue" full onPress={() => leave(onAgree)} />}
          <Button label="Choose an area instead" variant={ask ? 'secondary' : 'primary'} full onPress={() => leave(onArea)} />
        </View>
      }
    >
      {ask ? (
        <>
          <Txt>We use it to find the garages closest to you and to show how far they are. Your browser asks you next.</Txt>
          <Txt color="neutralText">We follow it only while this page is open, and we do not save it.</Txt>
        </>
      ) : (
        <>
          <Txt>You can still search: choose an area, an address or a garage.</Txt>
          <Txt color="neutralText">
            To allow it later, tap the icon next to the address of this website, open the permissions, allow the location and reload the page. If it is still blocked, turn on the location in the settings of your phone.
          </Txt>
        </>
      )}
    </Sheet>
  );
}
