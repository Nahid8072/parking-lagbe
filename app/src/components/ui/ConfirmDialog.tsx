import { useId } from 'react';
import { StyleSheet, View } from 'react-native';

import { Overlay } from '@/components/browser/Overlay';
import { space } from '@/theme';

import { Button } from './Button';
import { Txt } from './Txt';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  message: string;
  /** Says what happens, such as "Cancel booking". Not "OK". */
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => unknown;
  danger?: boolean;
};

export function ConfirmDialog({ open, onClose, title, message, confirmLabel, cancelLabel = 'Go back', onConfirm, danger }: Props) {
  const id = useId();
  return (
    <Overlay open={open} onClose={onClose} kind="dialog" role="alertdialog" labelledBy={`${id}-title`} describedBy={`${id}-text`}>
      <View style={styles.body}>
        <Txt id={`${id}-title`} variant="heading" headingLevel={2}>
          {title}
        </Txt>
        <Txt id={`${id}-text`} color="neutralText">
          {message}
        </Txt>
        <View style={styles.actions}>
          <Button full label={confirmLabel} variant={danger ? 'danger' : 'primary'} onPress={onConfirm} />
          <Button full label={cancelLabel} variant="plain" onPress={onClose} />
        </View>
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  body: { padding: space.xl, gap: space.md },
  actions: { gap: space.sm, paddingTop: space.sm },
});
