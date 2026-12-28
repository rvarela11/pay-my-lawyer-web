import { AxiosError } from 'axios';

// What a page gets when the API answers with an error, for when there is no API.
export const createSampleError = (status: number) => {
  const error = new AxiosError(`Sample ${status}`);
  error.status = status;

  return error;
};
