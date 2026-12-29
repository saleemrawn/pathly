import type { RequestHandler } from 'express';
import { AppError } from '../errors.js';

/** What `Sec-Fetch-Site` says when the app itself, or the user directly, sent the request. */
const TRUSTED_FETCH_SITES: ReadonlySet<string> = new Set(['same-origin', 'none']);

/**
 * Keeps other websites open in the browser away from the app, which has no sign-in
 * (SPEC.md section 10). The host check stops DNS rebinding, where a hostile name points at this
 * computer. The origin check stops requests sent from other sites' pages.
 */
export function localOnly(allowedOrigins: readonly string[]): RequestHandler {
  const origins: ReadonlySet<string> = new Set(allowedOrigins);
  const hosts: ReadonlySet<string> = new Set(allowedOrigins.map((origin) => new URL(origin).host));

  return (req, _res, next) => {
    const { host, origin } = req.headers;
    const isExpectedHost = host !== undefined && hosts.has(host.toLowerCase());
    const isExpectedOrigin = origin === undefined || origins.has(origin);
    if (!isExpectedHost || !isExpectedOrigin) throw refusal();
    next();
  };
}

/**
 * For the API only, also refuses requests from other sites that carry no origin, such as images
 * and links. Links to the app's own pages stay allowed.
 */
export const sameSiteOnly: RequestHandler = (req, _res, next) => {
  const fetchSite = req.get('sec-fetch-site');
  if (fetchSite !== undefined && !TRUSTED_FETCH_SITES.has(fetchSite)) throw refusal();
  next();
};

function refusal(): AppError {
  return new AppError('FORBIDDEN', 'Pathly only answers requests from its own pages.');
}
