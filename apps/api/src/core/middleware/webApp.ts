import express, { Router, type RequestHandler } from 'express';

/** Serves the built web app. Addresses that are not files get the page, which has its own routes. */
export function webApp(webDir: string): Router {
  const showPage: RequestHandler = (_req, res) => {
    // Always checked again, so the browser picks up a new version straight away.
    res.set('Cache-Control', 'no-cache').sendFile('index.html', { root: webDir });
  };

  return (
    Router()
      // Built files have a new name whenever their contents change, so they can be kept for good.
      .use(
        '/assets',
        express.static(`${webDir}/assets`, { fallthrough: false, immutable: true, maxAge: '1y' }),
      )
      .use(express.static(webDir, { index: false }))
      .get('/{*path}', showPage)
  );
}
