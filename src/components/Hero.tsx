import { ArrowDown, ArrowRight } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { SkillsOrbit } from './SkillsOrbit';
import { visibleHref } from '../data/siteSettings';
import { publicLink } from '../data/schema';

export function Hero() {
  const { personalInfo, skillsCategories, site } = usePortfolio();
  const { hero } = site;
  const hasVisual = hero.showOrbit || hero.media.mode !== 'off';
  const primary = visibleHref(hero.primaryHref, site);
  const secondary = visibleHref(hero.secondaryHref, site);
  const resume = publicLink(personalInfo.resumeUrl, true);
  const kicker = hero.eyebrow || personalInfo.title.replace(/\s*\|\s*/g, ' · ');
  const workLabel = <>{hero.primaryLabel} <span className="arrow-disc"><ArrowRight size={14} aria-hidden="true" /></span></>;

  return (
    <section className={hasVisual ? 'portfolio-hero' : 'portfolio-hero no-hero-visual'} aria-labelledby="hero-title">
      {hero.showOutline && <div className="hero-outline" aria-hidden="true">{personalInfo.name}</div>}
      <div className="hero-frame" aria-hidden="true"><i /><i /><i /><i /></div>
      {hasVisual && <SkillsOrbit categories={skillsCategories} settings={hero} />}

      <div className="portfolio-wrap hero-copy">
        {kicker && <p className="hero-kicker portfolio-mono"><span aria-hidden="true" />{kicker}</p>}
        <h1 id="hero-title">{hero.introduction && `${hero.introduction} `}<em>{personalInfo.name}</em></h1>
        {personalInfo.shortBio && <p className="hero-intro">{personalInfo.shortBio}</p>}
        {((primary && hero.primaryLabel) || (secondary && hero.secondaryLabel)) && <div className="hero-actions">
          {primary && hero.primaryLabel && (primary.startsWith('#')
            ? <button className="portfolio-button is-primary" type="button" onClick={() => document.getElementById(primary.slice(1))?.scrollIntoView()}>{workLabel}</button>
            : <a className="portfolio-button is-primary" href={primary}>{workLabel}</a>)}
          {secondary && hero.secondaryLabel && <a className="portfolio-button" href={secondary}>{hero.secondaryLabel}</a>}
        </div>}
        {hero.showHighlights && personalInfo.highlights.length > 0 && (
          <dl className="hero-metrics">
            {personalInfo.highlights.slice(0, 3).map(({ label, value }) => (
              <div key={label}><dt className="portfolio-mono">{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        )}
        {personalInfo.availability && <p className="hero-availability portfolio-mono">{personalInfo.availability}</p>}
      </div>

      {((site.sections.about.visible && hero.aboutLabel) || (resume && hero.resumeLabel)) && <div className="portfolio-wrap hero-footline">
        {site.sections.about.visible && hero.aboutLabel && <a href="#about" className="portfolio-mono"><ArrowDown size={14} aria-hidden="true" />{hero.aboutLabel}</a>}
        {resume && hero.resumeLabel && <a href={resume} className="portfolio-mono">{hero.resumeLabel} <ArrowRight size={14} aria-hidden="true" /></a>}
      </div>}
    </section>
  );
}
