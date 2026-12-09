import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({ countWelcome: vi.fn(async () => {}) }));
vi.mock('@/lib/welcome', async importOriginal => ({ ...(await importOriginal<typeof import('@/lib/welcome')>()), countWelcome: mocks.countWelcome }));

import { GET } from '@/app/api/welcome/go/route';

const call = (qs: string) => GET(new NextRequest(`https://www.firmquote.tech/api/welcome/go?${qs}`));

describe('welcome go route', () => {
  beforeEach(() => mocks.countWelcome.mockClear());

  it('next goes to the following screen without setting the cookie', async () => {
    const res = await call('from=2&a=next');
    expect(res.status).toBe(303);
    expect(new URL(res.headers.get('location')!).pathname).toBe('/welcome/3');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(mocks.countWelcome).toHaveBeenCalledWith(2, 'next');
  });

  it('skip sets the seen cookie and lands on sign-in', async () => {
    const res = await call('from=1&a=skip');
    const loc = new URL(res.headers.get('location')!);
    expect(loc.pathname).toBe('/signin');
    expect(loc.searchParams.get('w')).toBe('1');
    expect(res.headers.get('set-cookie')).toContain('firmquote_welcome=1');
    expect(mocks.countWelcome).toHaveBeenCalledWith(1, 'skip');
  });

  it('the last screen counts a signup start', async () => {
    const res = await call('from=4&a=signup');
    expect(new URL(res.headers.get('location')!).pathname).toBe('/signin');
    expect(mocks.countWelcome).toHaveBeenCalledWith(4, 'signup');
  });

  it('next on the last screen cannot run past it', async () => {
    const res = await call('from=4&a=next');
    expect(new URL(res.headers.get('location')!).pathname).toBe('/signin');
  });

  it('bad input falls back to step 1 and an unknown action counts as skip', async () => {
    const res = await call('from=99&a=whatever');
    expect(new URL(res.headers.get('location')!).pathname).toBe('/signin');
    expect(mocks.countWelcome).toHaveBeenCalledWith(1, 'skip');
  });

  it('only same-site next paths survive', async () => {
    const ok = await call('from=1&a=skip&next=/account');
    expect(new URL(ok.headers.get('location')!).searchParams.get('next')).toBe('/account');
    const bad = await call('from=1&a=skip&next=//evil.example');
    expect(new URL(bad.headers.get('location')!).searchParams.get('next')).toBeNull();
  });
});
