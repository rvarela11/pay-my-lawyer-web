type Options = ErrorOptions & { status?: number };

// Every way a request can fail. status is missing when the API couldn't be reached or its answer made no sense.
export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, { status, ...options }: Options = {}) {
    super(message, options);
    this.name = 'ApiError';
    this.status = status;
  }
}
