'use client';

import { useEffect, useRef, Suspense } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { trackTikTokSearch } from '@/lib/tiktok-pixel';

function TikTokPixelInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isFirstRender = useRef(true);
  const lastTrackedQuery = useRef('');

  useEffect(() => {
    // Capture TikTok click ID (ttclid) into a 30-day first-party cookie for server-side Events API
    const ttclid = searchParams?.get('ttclid');
    if (ttclid && typeof document !== 'undefined') {
      const safe = encodeURIComponent(ttclid.trim().slice(0, 256));
      const secure = window.location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `ttclid=${safe}; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
    }

    // Track Search events when a storefront ?q= query parameter changes
    const q = searchParams?.get('q')?.trim() || '';
    if (q && q !== lastTrackedQuery.current) {
      lastTrackedQuery.current = q;
      trackTikTokSearch(q);
    }

    // Initial ttq.page() is already called by the TikTok Pixel base code in <head>
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    if (typeof window !== 'undefined' && window.ttq) {
      window.ttq.page();
    }
  }, [pathname, searchParams]);

  return null;
}

export default function TikTokPixel() {
  return (
    <Suspense fallback={null}>
      <TikTokPixelInner />
    </Suspense>
  );
}
