import { createClient } from '@libsql/client';

// First-visit welcome screens: drop-off counters only. One row per day, step and event.
// No cookies, addresses or personal data are stored. The table is created on first use.
export const WELCOME_STEPS = 4;
export const welcomeCookie = 'firmquote_welcome';
export const welcomeCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 365,
};
export const welcomeEvents = ['view', 'next', 'skip', 'signup'] as const;
export type WelcomeEvent = (typeof welcomeEvents)[number];

const db = createClient({ url: process.env.TURSO_DATABASE_URL || 'file:./scopefirm.db', authToken: process.env.TURSO_AUTH_TOKEN });
let ready: Promise<unknown> | undefined;

export function validStep(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= WELCOME_STEPS;
}

// Never throws: a counter problem must not break the welcome flow.
export async function countWelcome(step: number, event: WelcomeEvent) {
  try {
    if (!validStep(step) || !welcomeEvents.includes(event)) return;
    ready ||= db
      .execute('CREATE TABLE IF NOT EXISTS welcome_events (day TEXT NOT NULL, step INTEGER NOT NULL, event TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, step, event))')
      .catch(error => { ready = undefined; throw error; });
    await ready;
    await db.execute({
      sql: "INSERT INTO welcome_events (day, step, event, n) VALUES (date('now'), ?, ?, 1) ON CONFLICT (day, step, event) DO UPDATE SET n = n + 1",
      args: [step, event],
    });
  } catch {
    /* ignore */
  }
}
