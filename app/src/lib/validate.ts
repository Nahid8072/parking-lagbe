import { minPassword } from './auth';

// Checks for React Hook Form: true, or what to tell the person. The services check again.

export const required = (message: string) => (v: string) => !!v.trim() || message;

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) || 'Enter a valid email address';

export const isNewPassword = (v: string) => v.length >= minPassword || `Use at least ${minPassword} characters`;

const mobile = /^(?:\+?88)?(01[3-9]\d{8})$/;
const plain = (v: string) => v.replace(/[\s-]/g, '');

export const isPhone = (v: string) => !plain(v) || mobile.test(plain(v)) || 'Enter a Bangladeshi mobile number, such as 01712345678';

/** The way the database keeps it: +8801712345678. */
export const fullPhone = (v: string) => plain(v).replace(mobile, '+88$1');

/** The way people here write it: 01712-345678. */
export const localPhone = (v: string) => v.replace(/^\+?88(?=01)/, '').replace(/^(01\d{3})(\d{6})$/, '$1-$2');
