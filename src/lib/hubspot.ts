/**
 * Sends one new sign-up to the HubSpot CRM through its public form-submission endpoint. Only the email
 * address is sent: no names, quote details, amounts or client data. Failures never affect the visitor.
 * The portal and form ids are identifiers, not secrets. HUBSPOT_FORM_ID overrides the form; set it to an empty string to switch this off.
 */
const portalId = process.env.HUBSPOT_PORTAL_ID || '248223047';
const formId = process.env.HUBSPOT_FORM_ID ?? '64e74a38-2e34-49ad-9dd3-1e1cea9919ba';

export async function captureLead(email: string): Promise<void> {
  if (!formId || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
  try {
    await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${portalId}/${formId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fields: [{ objectTypeId: '0-1', name: 'email', value: email }] }),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // The CRM is a convenience; sign-in must never fail because of it.
  }
}
