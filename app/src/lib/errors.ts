export const generalError = 'Something went wrong. Please try again';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** Words for the person. Only the API's own messages are written for them. */
export const errorText = (error: unknown) => (error instanceof ApiError ? error.message : generalError);
