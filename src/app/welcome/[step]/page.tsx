import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { currentAccount, safeNext } from '@/lib/session';
import { WELCOME_STEPS, countWelcome, validStep } from '@/lib/welcome';

export const metadata: Metadata = { title: 'Welcome', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

const screens: { kicker: string; title: string; em: string; body?: string; steps?: string[] }[] = [
  { kicker: 'THE PROBLEM', title: 'The client asked for', em: 'one small thing.', body: 'Then another. Nothing was written down, so the extras were free and the project ran over.' },
  { kicker: 'HOW IT WORKS', title: 'Thirty seconds,', em: 'three steps.', steps: ['Write the scope, price and revision rounds.', 'Share one link. The client accepts that exact version.', 'Extras become priced change orders.'] },
  { kicker: 'FREE', title: 'Free to start.', em: 'No password.', body: 'Your first quote needs no account. To keep more quotes in one place, sign in with a 6-digit code we email you. Clients never need an account.' },
  { kicker: 'READY?', title: 'Start with', em: 'your email.', body: 'Enter your email on the next screen. If you are new, your account is created on the spot.' },
];

export default async function Welcome({ params, searchParams }: { params: Promise<{ step: string }>; searchParams: Promise<{ next?: string }> }) {
  const { step: raw } = await params, sp = await searchParams;
  const step = Number.parseInt(raw, 10);
  if (!validStep(step)) redirect('/welcome/1');
  const next = safeNext(sp.next, '');
  if (await currentAccount()) redirect(safeNext(sp.next));
  await countWelcome(step, 'view');

  const s = screens[step - 1], last = step === WELCOME_STEPS, q = next ? `&next=${encodeURIComponent(next)}` : '';
  const go = (a: string) => `/api/welcome/go?from=${step}&a=${a}${q}`;
  return <main className="shell compact">
    <div className="hero small">
      <div className="eyebrow">{s.kicker} · {step} OF {WELCOME_STEPS}</div>
      <h1>{s.title} <em>{s.em}</em></h1>
      {s.body && <p>{s.body}</p>}
    </div>
    {s.steps && <ol className="flow">{s.steps.map(t => <li key={t}>{t}</li>)}</ol>}
    <div className="panel" style={{ maxWidth: 560 }}>
      <p aria-hidden="true" style={{ display: 'flex', gap: 8, margin: '0 0 20px' }}>
        {Array.from({ length: WELCOME_STEPS }, (_, i) => (
          <span key={i} style={{ width: 9, height: 9, borderRadius: '50%', background: i + 1 === step ? 'var(--green)' : '#d8d4c8' }} />
        ))}
      </p>
      {last
        ? <a className="primary" style={{ textDecoration: 'none' }} href={go('signup')}>Continue to sign in <ArrowUpRight size={18} /></a>
        : <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
            <a className="primary" style={{ textDecoration: 'none' }} href={go('next')}>Next <ArrowUpRight size={18} /></a>
            <a style={{ color: 'var(--muted)', fontWeight: 600 }} href={go('skip')}>Skip</a>
          </div>}
    </div>
  </main>;
}
