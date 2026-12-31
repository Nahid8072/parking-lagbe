import { useId, useState } from 'react';
import { View } from 'react-native';

import { overlaysClosed } from '@/components/browser/overlays';
import { StarPicker } from '@/components/browser/StarPicker';
import { Button } from '@/components/ui/Button';
import { FieldGroup, FieldNote } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Notice } from '@/components/ui/Notice';
import { Sheet } from '@/components/ui/Sheet';
import { Txt } from '@/components/ui/Txt';
import { shortId, type Booking } from '@/features/booking/api';
import { ApiError, errorText } from '@/lib/errors';
import { toast } from '@/lib/toast';

import { starNames, useRefreshReviews, useSendReview } from './api';

/** Stays on a booking until its review is sent (PRD 18.2). What was typed stays when the sheet closes. */
export function WriteReview({ booking: b, full }: { booking: Booking; full?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState('');
  const [missing, setMissing] = useState(false);
  const [problem, setProblem] = useState<string>();
  const send = useSendReview(b.id);
  const refresh = useRefreshReviews();

  async function submit() {
    setProblem(undefined);
    if (!stars) return setMissing(true);
    let already: string | undefined;
    try {
      await send.mutateAsync({ rating: stars, comment });
    } catch (e) {
      // Sent before, perhaps by this very form when the answer was lost.
      if (e instanceof ApiError && e.code === 'already_reviewed') already = e.message;
      else return setProblem(errorText(e));
    }
    setOpen(false);
    await overlaysClosed();
    if (already) toast.error(already);
    else toast.success('Thank you for your review');
    refresh(); // takes this button away, so it comes last
  }

  return (
    <>
      <Button label="Write review" aria={`Write review of ${b.garage_name}`} icon="star" full={full} onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title="Rate your parking experience" footer={<Button label="Submit review" full onPress={submit} />}>
        <View>
          <Txt variant="cardTitle">{b.garage_name}</Txt>
          <Txt variant="small" color="neutralText">{`Booking ID ${shortId(b.id)}`}</Txt>
        </View>
        <FieldGroup>
          <Txt id={`${id}-label`} variant="label">
            Your rating
          </Txt>
          <StarPicker
            labelledBy={`${id}-label`}
            describedBy={`${id}-note`}
            value={stars}
            names={starNames}
            onChange={(n) => {
              setStars(n);
              setMissing(false);
            }}
          />
          <FieldNote id={`${id}-note`} error={missing ? 'Select a rating between 1 and 5' : undefined} hint={stars ? starNames[stars - 1] : 'Tap a star'} />
        </FieldGroup>
        <Input label="Comment (optional)" value={comment} onChangeText={setComment} placeholder="Tell us about your experience" multiline maxLength={1000} hint="Everybody can read it, with your first name." />
        {problem && <Notice>{problem}</Notice>}
      </Sheet>
    </>
  );
}
