import { AuthError } from '@supabase/supabase-js';
import { createURL } from 'expo-linking';

import { authLink } from '@/components/browser/authLink';

import { generalError } from './errors';
import { withNext } from './next';
import { supabase } from './supabase';

export const minPassword = 8;

// PRD 26.1, by the codes of Supabase Auth.
const wrongLogin = 'Email or password is incorrect';
const registered = 'This email is already registered';
const signInAgain = 'Please sign in again';
const tooMany = 'Too many tries. Please wait a few minutes and try again';
const messages: Record<string, string> = {
  invalid_credentials: wrongLogin,
  user_already_exists: registered,
  email_exists: registered,
  session_not_found: signInAgain,
  session_expired: signInAgain,
  refresh_token_not_found: signInAgain,
  over_request_rate_limit: tooMany,
  over_email_send_rate_limit: tooMany,
  weak_password: 'Choose a stronger password',
  same_password: 'Choose a password that you have not used here before',
  email_address_invalid: 'Enter a valid email address',
};

function textOf(error: AuthError): string {
  if (error.name === 'AuthSessionMissingError') return signInAgain;
  if (error.name === 'AuthRetryableFetchError') return 'Could not connect. Check your internet and try again';
  return messages[error.code ?? ''] ?? generalError;
}

/** Undefined when it worked, or else what to tell the person. */
type Result = Promise<string | undefined>;
const result = ({ error }: { error: AuthError | null }) => (error ? textOf(error) : undefined);

export async function signIn(email: string, password: string): Promise<{ error?: string; unconfirmed?: boolean }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === 'email_not_confirmed') return { unconfirmed: true };
  return { error: result({ error }) };
}

type NewAccount = { fullName: string; email: string; password: string; phone: string; role: 'user' | 'owner' };

const confirmLink = (next?: string) => ({ emailRedirectTo: createURL(withNext('/confirm', next) as string) });

export async function register(a: NewAccount, next?: string): Result {
  const { data, error } = await supabase.auth.signUp({
    email: a.email,
    password: a.password,
    options: {
      ...confirmLink(next),
      // The database makes the profile from this. It accepts no role but customer and owner.
      data: { full_name: a.fullName, phone: a.phone, role: a.role, terms_accepted_at: new Date().toISOString() },
    },
  });
  // For an address that is already confirmed, Supabase reports success with an empty user.
  if (!error && data.user?.identities?.length === 0) return registered;
  return result({ error });
}

export const resendConfirmation = async (email: string, next?: string): Result =>
  result(await supabase.auth.resend({ type: 'signup', email, options: confirmLink(next) }));

export const sendResetLink = async (email: string): Result =>
  result(await supabase.auth.resetPasswordForEmail(email, { redirectTo: createURL('/reset-password') }));

export const setPassword = async (password: string): Result => result(await supabase.auth.updateUser({ password }));

export async function changePassword(email: string, current: string, password: string): Promise<{ current?: string; error?: string }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password: current });
  if (error) return error.code === 'invalid_credentials' ? { current: 'This is not your current password' } : { error: textOf(error) };
  return { error: await setPassword(password) };
}

async function openLink(): Promise<'good' | 'bad' | 'none'> {
  const link = authLink.get();
  if (link === 'bad' || link === 'none') return link;
  if (link === 'open') return (await supabase.auth.getSession()).data.session ? 'good' : 'none';
  const { error } = await supabase.auth.setSession(link);
  return error ? 'bad' : 'good';
}

let opened: ReturnType<typeof openLink> | undefined;

/** Whether the page was opened from an email, and whether that link worked. A link is used only once. */
export const checkLink = () => (opened ??= openLink());

/** After the link did its job, so that the page asks for a new one next time. */
export function finishLink() {
  authLink.done();
  opened = undefined;
}
