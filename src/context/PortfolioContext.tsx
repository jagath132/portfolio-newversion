import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { portfolioSeed } from '../data/portfolioData';
import { isPortfolio } from '../data/schema';
import { defaultSiteSettings, portfolioPublishChannel, siteSettings, type SiteSettings } from '../data/siteSettings';
import type { PortfolioData } from '../types';

const PortfolioContext = createContext<PortfolioData & { site: SiteSettings; loading: boolean }>({
  ...portfolioSeed, site: defaultSiteSettings, loading: true,
});

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(portfolioSeed);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let pending: AbortController | undefined;
    const loadingTimeout = window.setTimeout(() => setLoading(false), 1500);
    async function refresh() {
      pending?.abort();
      const controller = pending = new AbortController();
      try {
        const response = await fetch('/api/portfolio', {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(7000)]),
          cache: 'no-store',
          headers: { 'Cache-Control': 'no-cache' },
        });
        if (!response.ok) return;
        const published: unknown = await response.json();
        if (!controller.signal.aborted && isPortfolio(published)) setData(published);
      } catch {
        // The original content is available when the API fails.
      } finally {
        window.clearTimeout(loadingTimeout);
        if (pending === controller) pending = undefined;
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void refresh();
    const publishTimer = window.setInterval(() => {
      if (!pending) void refresh();
    }, 10000);
    const updates = typeof BroadcastChannel === 'function' ? new BroadcastChannel(portfolioPublishChannel) : undefined;
    if (updates) updates.onmessage = () => void refresh();
    const refreshVisible = () => {
      if (document.visibilityState === 'visible' && !pending) void refresh();
    };
    document.addEventListener('visibilitychange', refreshVisible);
    window.addEventListener('focus', refreshVisible);
    return () => {
      window.clearTimeout(loadingTimeout);
      window.clearInterval(publishTimer);
      pending?.abort();
      updates?.close();
      document.removeEventListener('visibilitychange', refreshVisible);
      window.removeEventListener('focus', refreshVisible);
    };
  }, []);
  return <PortfolioContext.Provider value={{ ...data, site: siteSettings(data), loading }}>{children}</PortfolioContext.Provider>;
}

export function usePortfolio() { return useContext(PortfolioContext); }

