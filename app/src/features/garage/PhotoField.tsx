import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/browser/Icon';
import { Photo } from '@/components/browser/Photo';
import { Button } from '@/components/ui/Button';
import { FieldGroup, FieldNote } from '@/components/ui/Field';
import { Txt } from '@/components/ui/Txt';
import { data } from '@/lib/web';
import { colors, radius, space } from '@/theme';

import { useGarageForm } from './GarageFormProvider';
import { photoUrl } from './photo';

export function PhotoField() {
  const { values, errors, photo, preview, pickPhoto, retryPhoto } = useGarageForm();
  const src = preview ?? (values.image_path ? photoUrl(values.image_path, 'small') : undefined);
  const busy = photo.phase === 'preparing' || photo.phase === 'uploading';
  const percent = photo.phase === 'uploading' ? Math.round(photo.part * 100) : 0;
  const error = errors.image_path ?? (photo.phase === 'failed' ? photo.message : undefined);
  return (
    <FieldGroup>
      <Txt variant="label">Photo of the garage</Txt>
      <View>
        <Photo src={src} alt="Your garage" />
        {!src && (
          <View style={styles.empty}>
            <Icon name="image" size={28} color="deepPurple" />
            <Txt variant="small" align="center">
              Show the entrance, so drivers recognise it
            </Txt>
          </View>
        )}
      </View>
      {busy && (
        <View role="progressbar" aria-label="Photo upload" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} style={styles.progress}>
          <View style={styles.track}>
            <View style={[styles.bar, { transform: [{ scaleX: percent / 100 }] }]} />
          </View>
          <Txt variant="small" color="neutralText">
            {photo.phase === 'preparing' ? 'Preparing the photo' : `Uploading the photo, ${percent}%`}
          </Txt>
        </View>
      )}
      <FieldNote id="garage-photo-note" error={error} />
      <View style={styles.buttons}>
        {photo.phase === 'failed' && photo.again && <Button label="Try again" icon="refresh-cw" onPress={retryPhoto} />}
        <View {...data({ only: 'phone' })}>
          <Button label="Take a photo" variant="secondary" icon="camera" onPress={() => void pickPhoto(true)} />
        </View>
        <Button label={src ? 'Choose another photo' : 'Choose a photo'} variant="secondary" icon="image" onPress={() => void pickPhoto(false)} />
      </View>
    </FieldGroup>
  );
}

const styles = StyleSheet.create({
  empty: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: space.sm, padding: space.lg },
  progress: { gap: space.xs },
  track: { height: 4, borderRadius: radius.full, backgroundColor: colors.border, overflow: 'hidden' },
  bar: { height: 4, backgroundColor: colors.primary, transformOrigin: 'left' },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.xs },
});
