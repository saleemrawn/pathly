import type { ApiErrorBody } from '@pathly/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { isDatabaseUnavailable } from '../db.js';
import { AppError } from '../errors.js';

const SERVER_ERROR_STATUS = 500;

export const notFoundHandler: RequestHandler = () => {
  throw new AppError('NOT_FOUND', 'There is nothing at this address.');
};

/** Turns every error into the same JSON shape. Only messages written for the user are sent. */
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  const appError = toAppError(error);
  if (appError !== error && appError.status >= SERVER_ERROR_STATUS) logError(error);

  if (res.headersSent) {
    next(error);
    return;
  }
  const body: ApiErrorBody = { error: { code: appError.code, message: appError.message } };
  res.status(appError.status).json(body);
};

function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (isDatabaseUnavailable(error)) {
    return new AppError('DATABASE_UNAVAILABLE', 'The database cannot be reached.');
  }
  const status = clientErrorStatus(error);
  if (status === 404) return new AppError('NOT_FOUND', 'There is nothing at this address.');
  if (status !== null) return new AppError('BAD_REQUEST', 'The request could not be read.');
  return new AppError('INTERNAL', 'Something went wrong.');
}

/** The 4xx status Express gives to requests it cannot parse and files it cannot find. */
function clientErrorStatus(error: unknown): number | null {
  if (!(error instanceof Error) || !('status' in error)) return null;
  const { status } = error;
  const isClientError = typeof status === 'number' && status >= 400 && status < SERVER_ERROR_STATUS;
  return isClientError ? status : null;
}

/** Logs the stack only: an error's other fields can hold the request's contents. */
function logError(error: unknown): void {
  console.error(error instanceof Error ? error.stack : 'Something that is not an error was thrown');
}
