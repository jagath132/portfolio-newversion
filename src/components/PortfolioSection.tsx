import type { ReactNode } from 'react';
import { usePortfolio } from '../context/PortfolioContext';
import type { SectionId, SectionSettings } from '../data/siteSettings';

export function BrandMark() {
  const { header } = usePortfolio().site;
  if (!header.mark) return null;
  if (header.logo && header.logo !== '#') {
    return <img className="portfolio-brand-image" src={header.logo} alt="" width={28} height={28} />;
  }
  return (
    <svg viewBox="0 0 26 26" width="28" height="28" fill="none" strokeWidth="1.65" aria-hidden="true">
      <circle cx="9.5" cy="9.5" r="6.6" className="mark-silver" />
      <circle cx="16.5" cy="9.5" r="6.6" className="mark-orange" />
      <circle cx="13" cy="16.1" r="6.6" className="mark-blue" />
    </svg>
  );
}

export function SectionHeading({ settings }: { settings: SectionSettings }) {
  return <>{settings.title || (!settings.accent ? settings.navigationLabel : '')}{settings.title && settings.accent ? ' ' : ''}{settings.accent && <em>{settings.accent}</em>}</>;
}

export function PortfolioSection({ id, children }: { id: SectionId; children: ReactNode }) {
  const settings = usePortfolio().site.sections[id];
  return (
    <section className="portfolio-section" id={id} aria-labelledby={`${id}-title`} tabIndex={-1}>
      <div className="portfolio-wrap">
        <header className="portfolio-section-head" data-reveal>
          {settings.eyebrow && <p className="portfolio-eyebrow portfolio-mono">{settings.eyebrow}</p>}
          <h2 id={`${id}-title`}><SectionHeading settings={settings} /></h2>
        </header>
        {children}
      </div>
    </section>
  );
}
