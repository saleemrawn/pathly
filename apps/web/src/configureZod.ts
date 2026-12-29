import { z } from 'zod';

/*
 * Zod can build faster checks with `eval`, which the content security policy forbids. It decides
 * when a schema is created, so main.tsx must import this file before anything that has one.
 */
z.config({ jitless: true });
