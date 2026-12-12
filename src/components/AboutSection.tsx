import { usePortfolio } from '../context/PortfolioContext';
import { PortfolioSection } from './PortfolioSection';
import { skillIcon } from '../data/skillIcons';

export function AboutSection() {
  const { personalInfo, site } = usePortfolio();
  return (
    <PortfolioSection id="about">
      {personalInfo.fullAbout && <p className="about-intro" data-reveal>{personalInfo.fullAbout}</p>}
      {site.about.cards.length > 0 && <div className="portfolio-card-grid about-grid">
        {site.about.cards.map(({ id, iconName, title, description }) => {
          const Icon = skillIcon(iconName);
          return <article className="portfolio-card capability-card" key={id} data-reveal>
            <div className="capability-art" aria-hidden="true"><Icon size={36} strokeWidth={1.4} /><span /></div>
            <h3>{title}</h3>
            <p>{description}</p>
          </article>;
        })}
      </div>}
      {site.about.showHighlights && personalInfo.highlights.length > 0 && (
        <dl className="about-metrics" data-reveal>
          {personalInfo.highlights.map(({ label, value }) => (
            <div key={label}><dt className="portfolio-mono">{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      )}
    </PortfolioSection>
  );
}
