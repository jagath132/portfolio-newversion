import { Check, GraduationCap } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { PortfolioSection } from './PortfolioSection';

export function EducationSection() {
  const { educationData } = usePortfolio();
  return (
    <PortfolioSection id="education">
      <div className="portfolio-card-grid education-grid">
        {educationData.map(education => (
          <article key={education.id} className="portfolio-card detail-card" data-reveal>
            <header className="detail-card-head">
              <span className="portfolio-card-icon"><GraduationCap size={22} aria-hidden="true" /></span>
              <div>
                <span className="portfolio-card-meta portfolio-mono">{education.duration}</span>
                <h3>{education.degree}</h3>
              </div>
            </header>
            <p className="detail-institution">{education.institution}</p>
            {education.field && !education.degree.includes(education.field) && <p>{education.field}</p>}
            <p>{education.description}</p>
            {education.achievements.length > 0 && (
              <ul className="portfolio-list detail-list" aria-label="Academic highlights">
                {education.achievements.map((achievement, index) => (
                  <li key={index}><Check size={15} aria-hidden="true" />{achievement}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </PortfolioSection>
  );
}
