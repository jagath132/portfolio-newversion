import { useState } from 'react';
import { Search } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { skillIcon } from '../data/skillIcons';
import { PortfolioSection } from './PortfolioSection';

export function SkillsSection() {
  const { skillsCategories, site } = usePortfolio();
  const settings = site.skills;
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const active = skillsCategories.some(category => category.id === selected) ? selected : null;
  const allSkills = skillsCategories.flatMap(group => group.skills.map(skill => ({ group, skill })));
  const filtered = allSkills.filter(({ group, skill }) =>
    (!active || group.id === active) && (skill.name.toLowerCase().includes(query) || group.category.toLowerCase().includes(query))
  );

  return (
    <PortfolioSection id="skills">
      <div className="skills-controls" data-reveal>
        <div className="skill-filters" role="group" aria-label="Filter skills by category">
          <button type="button" className="portfolio-mono" aria-pressed={!active && !query} onClick={() => {
            setSelected(null);
            setSearch('');
          }}>{settings.allLabel}</button>
          {skillsCategories.map(category => (
            <button type="button" key={category.id} className="portfolio-mono" aria-pressed={active === category.id}
              onClick={() => setSelected(category.id)}>{category.category}</button>
          ))}
        </div>
        <label className="skill-search">
          <Search size={17} aria-hidden="true" />
          <input type="search" value={search} onChange={event => setSearch(event.target.value)}
            aria-label={settings.searchLabel} placeholder={settings.searchLabel} />
        </label>
      </div>
      <p className="skill-count portfolio-mono" role="status">Showing {filtered.length} of {allSkills.length} skills</p>
      {filtered.length ? (
        <ul className="portfolio-card-grid skills-grid">
          {filtered.map(({ group, skill }) => {
            const Icon = skillIcon(skill.iconName);
            return (
              <li key={`${group.id}-${skill.name}`} className="portfolio-card skill-card">
                <span className="portfolio-card-icon" style={settings.useSkillColors ? { color: skill.color } : undefined}><Icon size={19} aria-hidden="true" /></span>
                <div>
                  <strong>{skill.name}</strong><span className="portfolio-mono">{group.category}</span>
                  {settings.showLevels && <meter className="skill-level" min={0} max={100} value={skill.level} aria-label={`${skill.name} proficiency`} />}
                </div>
              </li>
            );
          })}
        </ul>
      ) : <p className="skills-empty">{settings.emptyText}</p>}
    </PortfolioSection>
  );
}
