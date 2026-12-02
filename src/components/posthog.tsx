'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import posthog from 'posthog-js';
import { safePath, scrubEvent } from '@/lib/analytics-privacy';

// PostHog product analytics, EU region. Privacy by construction: no autocapture, no session recording,
// no surveys, no cookies or local storage (memory persistence), no identify() calls, and a before_send
// filter that keeps only pageviews with a placeholder path for anything that is not a known public page.
// The project key is public by design (write-only). NEXT_PUBLIC_POSTHOG_KEY overrides it; set it to an empty string to switch tracking off.
const key = process.env.NEXT_PUBLIC_POSTHOG_KEY ?? 'phc_r3KNSWESKynbe6PCg6fQAuQyp57bzMXy4NoXtrfpwBKL';

export default function PostHog() {
  const pathname = usePathname();

  useEffect(() => {
    if (!key || posthog.__loaded) return;
    posthog.init(key, {
      api_host: 'https://eu.i.posthog.com',
      person_profiles: 'identified_only',
      persistence: 'memory',
      autocapture: false,
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      capture_exceptions: false,
      capture_dead_clicks: false,
      capture_heatmaps: false,
      advanced_disable_flags: true,
      before_send: (event) => scrubEvent(event as never) as never,
    });
  }, []);

  useEffect(() => {
    if (!key || !posthog.__loaded) return;
    posthog.capture('$pageview', { $pathname: safePath(pathname) });
  }, [pathname]);

  return null;
}
