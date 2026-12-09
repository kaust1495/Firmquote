import { NextRequest, NextResponse } from 'next/server';
import { safeNext } from '@/lib/session';
import { WELCOME_STEPS, countWelcome, validStep, welcomeCookie, welcomeCookieOptions } from '@/lib/welcome';

// GET /api/welcome/go?from=2&a=next|skip|signup[&next=/path]
// Plain links, so the welcome screens work with JavaScript off (WhatsApp in-app browser).
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const parsed = Number.parseInt(sp.get('from') ?? '', 10);
  const step = validStep(parsed) ? parsed : 1;
  const action = sp.get('a');
  const next = safeNext(sp.get('next'), '');
  const nq = next ? `?next=${encodeURIComponent(next)}` : '';

  if (action === 'next' && step < WELCOME_STEPS) {
    await countWelcome(step, 'next');
    return NextResponse.redirect(new URL(`/welcome/${step + 1}${nq}`, request.url), 303);
  }
  // Skip, or the last screen's sign-in button: remember it, then go to sign-in.
  await countWelcome(step, action === 'signup' ? 'signup' : 'skip');
  const back = new URL('/signin', request.url);
  back.searchParams.set('w', '1');
  if (next) back.searchParams.set('next', next);
  const response = NextResponse.redirect(back, 303);
  response.cookies.set(welcomeCookie, '1', welcomeCookieOptions);
  return response;
}
