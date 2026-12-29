export type AuditPage = {
  name: string;
  path: string;
  /** Path of a saved sign-in, made with page.context().storageState(). */
  signedInAs?: string;
};

// Add every screen here in the step that builds it.
export const pages: AuditPage[] = [{ name: 'home', path: '/' }];
