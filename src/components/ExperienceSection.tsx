import { useState } from 'react';
import { Briefcase, Check, ChevronDown } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { PortfolioSection } from './PortfolioSection';

export function ExperienceSection() {
  const { experienceData, site } = usePortfolio();
  const [expandedId, setExpandedId] = useState<string | null>(experienceData[0]?.id ?? null);
  return (
    <PortfolioSection id="experience">
      <div className="portfolio-card-grid experience-grid">
        {experienceData.map(experience => {
          const expanded = expandedId === experience.id;
          const detailId = `experience-details-${experience.id}`;
          return (
            <article key={experience.id} className="portfolio-card detail-card" data-reveal>
              <header className="detail-card-head">
                <span className="portfolio-card-icon"><Briefcase size={20} aria-hidden="true" /></span>
                <div>
                  <span className="portfolio-card-meta portfolio-mono">{experience.period}</span>
                  <h3>{experience.role}</h3>
                  <p className="detail-institution">{experience.company}{experience.location && ` · ${experience.location}`}</p>
                </div>
              </header>
              <p>{experience.summary}</p>
              {experience.techStack.length > 0 && (
                <ul className="portfolio-tags" aria-label="Tools used">
                  {experience.techStack.map(tool => <li key={tool}>{tool}</li>)}
                </ul>
              )}
              {experience.bulletPoints.length > 0 && (
                <>
                  <button type="button" className="detail-toggle" aria-expanded={expanded} aria-controls={detailId}
                    onClick={() => setExpandedId(current => current === experience.id ? null : experience.id)}>
                    {expanded ? site.experience.collapseLabel : site.experience.expandLabel} <ChevronDown size={17} aria-hidden="true" />
                  </button>
                  <ul className="portfolio-list detail-list" id={detailId} hidden={!expanded}>
                    {experience.bulletPoints.map((point, index) => (
                      <li key={index}><Check size={15} aria-hidden="true" />{point}</li>
                    ))}
                  </ul>
                </>
              )}
            </article>
          );
        })}
      </div>
    </PortfolioSection>
  );
}
