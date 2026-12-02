import { afterEach, describe, expect, it, vi } from 'vitest';

describe('hubspot lead capture', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.resetModules(); delete process.env.HUBSPOT_FORM_ID; });

  it('sends only the email field', async () => {
    process.env.HUBSPOT_FORM_ID = 'form-1';
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    const { captureLead } = await import('./hubspot');
    await captureLead('asha@example.com');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('api.hsforms.com');
    expect(JSON.parse(init.body)).toEqual({ fields: [{ objectTypeId: '0-1', name: 'email', value: 'asha@example.com' }] });
  });

  it('does nothing when switched off or given a bad email, and never throws', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('down'));
    vi.stubGlobal('fetch', fetchMock);
    process.env.HUBSPOT_FORM_ID = '';
    let { captureLead } = await import('./hubspot');
    await captureLead('asha@example.com');
    expect(fetchMock).not.toHaveBeenCalled();
    process.env.HUBSPOT_FORM_ID = 'form-1';
    vi.resetModules();
    ({ captureLead } = await import('./hubspot'));
    await captureLead('not-an-email');
    expect(fetchMock).not.toHaveBeenCalled();
    await expect(captureLead('asha@example.com')).resolves.toBeUndefined();
  });
});
