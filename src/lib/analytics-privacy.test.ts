import { describe, expect, it } from 'vitest';
import { safePath, safeReferrer, scrubEvent } from './analytics-privacy';

describe('analytics privacy', () => {
  it('keeps known public pages and hides everything else', () => {
    expect(safePath('/')).toBe('/');
    expect(safePath('/blog/how-to-write-a-change-order')).toBe('/blog/how-to-write-a-change-order');
    expect(safePath('/q/abc123secretkey')).toBe('/app-page');
    expect(safePath('/quotes/abc123/access')).toBe('/app-page');
    expect(safePath('/invite/XY12')).toBe('/app-page');
    expect(safePath('/account')).toBe('/app-page');
    expect(safePath('/blog/../q/secret?key=1')).toBe('/app-page');
    expect(safePath('/faq?email=a@b.com#x')).toBe('/faq');
  });

  it('keeps only the host of a referrer', () => {
    expect(safeReferrer('https://mail.google.com/mail/u/0/#inbox/abc?token=1')).toBe('mail.google.com');
    expect(safeReferrer('not a url')).toBe('');
  });

  it('drops events that are not on the allowlist', () => {
    expect(scrubEvent({ event: '$autocapture', properties: { $el_text: 'Client Name' } })).toBeNull();
    expect(scrubEvent({ event: '$pageleave', properties: {} })).toBeNull();
    expect(scrubEvent({ event: 'custom_thing', properties: {} })).toBeNull();
  });

  it('never lets a quote link, query, email, name or amount leave in a pageview', () => {
    const out = scrubEvent({
      event: '$pageview',
      properties: {
        distinct_id: 'anon-1',
        $pathname: '/q/SECRETKEY?name=Asha&email=asha@example.com',
        $current_url: 'https://www.firmquote.tech/q/SECRETKEY?name=Asha&email=asha@example.com&amount=50000',
        $referrer: 'https://mail.google.com/mail/u/0/#inbox/Asha-Rs-50000',
        $el_text: 'Asha Sharma Rs 50,000',
        $set: { email: 'asha@example.com' },
        phone: '+919999999999',
      },
    });
    const json = JSON.stringify(out);
    for (const leak of ['SECRETKEY', 'Asha', 'asha@', '50000', '50,000', '9999999999', 'inbox', '$el_text', '$set']) expect(json).not.toContain(leak);
    expect(out?.properties?.$pathname).toBe('/app-page');
  });
});
