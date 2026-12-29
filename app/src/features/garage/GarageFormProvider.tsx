import { router, type Href } from 'expo-router';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';

import { choosePhoto } from '@/components/browser/photoFile';
import { showFirstError } from '@/components/browser/scroll';
import { LoadingPage } from '@/components/nav/LoadingPage';
import { draft } from '@/lib/draft';
import { ApiError, errorText } from '@/lib/errors';
import { useSession } from '@/lib/session';
import { toast } from '@/lib/toast';

import { useSaveGarage, type Garage } from './api';
import { preparePhoto, uploadPhoto, type Prepared } from './photo';
import { findErrors, inputOf, steps, valuesOf, type Errors, type FieldName, type Values } from './values';

type PhotoState = { phase: 'none' } | { phase: 'preparing' } | { phase: 'uploading'; part: number } | { phase: 'failed'; message: string; again: boolean };
/** `version` is the saved garage that an edit started from. */
type Draft = { version?: string; values: Values };

const Context = createContext<ReturnType<typeof useForm> | null>(null);
export const useGarageForm = () => use(Context)!;

const allFields = Object.keys(valuesOf()) as FieldName[];
const uploadFailed = 'Image upload failed. Try again';

/**
 * Holds one garage form while the person moves between its steps. Each step is a page of its own,
 * so Back returns to the one before, and this sits around them.
 */
export function GarageFormProvider({ garage, children }: { garage?: Garage; children: ReactNode }) {
  const session = useSession();
  const user = session.status === 'user' ? session.id : '';
  const name = `garage:${user}:${garage?.id ?? 'new'}`;
  const [found, setFound] = useState<{ draft: Draft | null }>();
  useEffect(() => {
    let here = true;
    draft.load<Draft>(name).then((d) => here && setFound({ draft: d }));
    return () => {
      here = false;
    };
  }, [name]);
  if (!found) return <LoadingPage title={garage ? 'Edit garage' : 'Add a garage'} narrow />;
  // A draft of an older state of the garage would undo what was saved since.
  const restored = found.draft && found.draft.version === garage?.updated_at ? found.draft.values : undefined;
  return (
    <Ready garage={garage} user={user} draftName={name} restored={restored}>
      {children}
    </Ready>
  );
}

type ReadyProps = { garage?: Garage; user: string; draftName: string; restored?: Values };

function Ready({ children, ...props }: ReadyProps & { children: ReactNode }) {
  return <Context value={useForm(props)}>{children}</Context>;
}

function useForm({ garage, user, draftName, restored }: ReadyProps) {
  // Missing fields can only come from a draft of an older version of this website.
  const [first] = useState<Values>(() => ({ ...valuesOf(garage), ...restored }));
  const [version] = useState(garage?.updated_at);
  const [values, setValues] = useState(first);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string>();
  const [showsDraft, setShowsDraft] = useState(!!restored);
  const [photo, setPhoto] = useState<PhotoState>({ phase: 'none' });
  const [preview, setPreview] = useState<string>();
  const prepared = useRef<Prepared>(null);
  const run = useRef(0);
  const sent = useRef(false);
  const save = useSaveGarage(garage?.id);

  useEffect(() => {
    if (values !== first && !sent.current) draft.save(draftName, { version, values } satisfies Draft);
  }, [values, first, version, draftName]);

  useEffect(() => (preview ? () => URL.revokeObjectURL(preview) : undefined), [preview]);

  const base = garage ? `/owner/garages/${garage.id}/edit` : '/owner/garages/new';
  /** The address of a step, from 0. */
  const stepHref = (step: number) => (step > 0 ? `${base}?step=${step + 1}` : base) as Href;

  function set(change: Partial<Values>) {
    setValues((v) => ({ ...v, ...change }));
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([name]) => !(name in change))));
  }

  const uploading = photo.phase === 'preparing' || photo.phase === 'uploading';

  /** True if these fields are right. Else it shows what is wrong. */
  function check(names: readonly FieldName[]) {
    const wrong = findErrors(values, names);
    // It goes on while the person fills in the next step.
    if (uploading) delete wrong.image_path;
    else if (photo.phase === 'failed' && names.includes('image_path')) wrong.image_path = photo.message;
    setErrors(wrong);
    if (Object.keys(wrong).length) showFirstError();
    return !Object.keys(wrong).length;
  }

  async function upload(p: Prepared, mine: number) {
    const current = () => run.current === mine;
    setPhoto({ phase: 'uploading', part: 0 });
    try {
      await uploadPhoto(p, (part) => current() && setPhoto({ phase: 'uploading', part }));
      if (!current()) return;
      setPhoto({ phase: 'none' });
      set({ image_path: p.path });
    } catch {
      if (current()) setPhoto({ phase: 'failed', message: uploadFailed, again: true });
    }
  }

  async function pickPhoto(camera: boolean) {
    const file = await choosePhoto(camera);
    if (!file) return;
    const mine = ++run.current; // an earlier upload that still runs no longer counts
    setPhoto({ phase: 'preparing' });
    setErrors(({ image_path: _, ...rest }) => rest);
    let p: Prepared;
    try {
      p = await preparePhoto(file, user);
    } catch {
      if (run.current === mine) setPhoto({ phase: 'failed', message: 'This photo cannot be opened. Choose a JPG or PNG photo', again: false });
      return;
    }
    if (run.current !== mine) return;
    prepared.current = p;
    setPreview(URL.createObjectURL(p.sizes.small));
    await upload(p, mine);
  }

  const retryPhoto = () => prepared.current && upload(prepared.current, ++run.current);

  /** Shows errors where they belong. On phones that may be another step. */
  function goToError(wrong: Errors, step?: number) {
    setErrors(wrong);
    const at = steps.findIndex((s) => s.fields.some((f) => f in wrong));
    if (step !== undefined && at !== step) router.push(stepHref(at));
    showFirstError();
  }

  /** `step` is the one on the screen, if the form is shown in steps. */
  async function send(step?: number) {
    setError(undefined);
    const wrong = findErrors(values, allFields);
    if (uploading) wrong.image_path = 'Wait until the photo is uploaded';
    if (photo.phase === 'failed') wrong.image_path = photo.message;
    if (Object.keys(wrong).length) return goToError(wrong, step);
    try {
      await save.mutateAsync(inputOf(values));
    } catch (e) {
      if (e instanceof ApiError && e.code === 'capacity_in_use') return goToError({ total_spaces: e.message }, step);
      return setError(e instanceof ApiError && e.status === 404 ? 'You cannot edit this garage' : errorText(e));
    }
    sent.current = true;
    await draft.clear(draftName);
    toast.success(garage ? 'Garage saved' : 'Garage added');
    router.dismissTo('/owner/garages');
  }

  function startAgain() {
    run.current++;
    setPhoto({ phase: 'none' });
    setPreview(undefined);
    setErrors({});
    setValues(valuesOf(garage));
    setShowsDraft(false);
    router.dismissTo(stepHref(0));
  }

  return {
    garage, values, set, errors, error, check, send, stepHref, pickPhoto, retryPhoto, photo, preview,
    draftNotice: showsDraft ? { hide: () => setShowsDraft(false), startAgain } : undefined,
  };
}
