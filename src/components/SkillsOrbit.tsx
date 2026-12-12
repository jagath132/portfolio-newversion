import { useState, type CSSProperties } from 'react';
import { skillIcon } from '../data/skillIcons';
import type { SkillCategory } from '../types';
import { defaultSiteSettings, type SiteSettings } from '../data/siteSettings';
import { Rings } from './Rings';

const slots = [
  { x: 226, y: 68, hubX: 519, hubY: 460, tone: 'blue' },
  { x: 343, y: 104, hubX: 366, hubY: 168, tone: 'silver' },
  { x: 597, y: 141, hubX: 192, hubY: 451, tone: 'orange' },
  { x: 599, y: 264, hubX: 519, hubY: 460, tone: 'blue' },
  { x: 641, y: 517, hubX: 192, hubY: 451, tone: 'orange' },
  { x: 525, y: 557, hubX: 366, hubY: 168, tone: 'silver' },
  { x: 297, y: 675, hubX: 366, hubY: 168, tone: 'silver' },
  { x: 224, y: 578, hubX: 192, hubY: 451, tone: 'orange' },
  { x: 41, y: 397, hubX: 519, hubY: 460, tone: 'blue' },
  { x: 111, y: 297, hubX: 519, hubY: 460, tone: 'blue' },
];

export function SkillsOrbit({ categories, settings }: { categories: SkillCategory[]; settings: SiteSettings['hero'] }) {
  const skills = [...new Map(categories.flatMap(category => category.skills).map(skill => [skill.name, skill])).values()];
  const names = settings.orbitSkills.map(name => name.trim()).filter(Boolean);
  const featuredSkills = names.flatMap(name => skills.find(skill => skill.name === name) ?? []);
  const useAutomatic = !names.length || settings === defaultSiteSettings.hero;
  const nodes = [...new Set(useAutomatic ? [...featuredSkills, ...skills] : featuredSkills)].slice(0, slots.length);
  const [hovered, setHovered] = useState<string>();
  const [selected, setSelected] = useState<string>();
  const active = hovered ?? selected;

  return (
    <div className="skills-orbit" role={settings.showOrbit ? 'group' : undefined} aria-label={settings.showOrbit ? 'Technical skills orbit' : undefined} onKeyDown={event => {
      if (event.key === 'Escape') { setSelected(undefined); setHovered(undefined); }
    }}>
      {settings.showOrbit && <svg className="orbit-guides" viewBox="0 0 720 720" aria-hidden="true">
        <circle cx="360" cy="360" r="322" /><circle cx="360" cy="360" r="256" />
        <circle cx="360" cy="360" r="192" className="guide-inner" />
        <path className="guide-axis" d="M0 360H720M360 0V720" />
      </svg>}
      <Rings media={settings.media} />
      {settings.showOrbit && <svg className={active ? 'orbit-traces is-tracing' : 'orbit-traces'} viewBox="0 0 720 720" aria-hidden="true">
        {nodes.map((skill, index) => {
          const { x, y, hubX, hubY, tone } = slots[index];
          const path = `M${x} ${y} Q${(x + hubX) / 2 + 40} ${(y + hubY) / 2 - 62} ${hubX} ${hubY}`;
          return <path key={skill.name} className={`orbit-${tone}${active === skill.name ? ' is-active' : ''}`} d={path} />;
        })}
        {[[366, 168, 'silver'], [192, 451, 'orange'], [519, 460, 'blue']].map(([x, y, tone]) => (
          <g key={tone} className={`orbit-${tone}`}><circle cx={x} cy={y} r="10" /><circle cx={x} cy={y} r="5" /></g>
        ))}
      </svg>}
      {settings.showOrbit && nodes.map((skill, index) => {
        const { x, y, tone } = slots[index];
        const Icon = skillIcon(skill.iconName);
        return (
          <button key={skill.name} type="button" className={`orbit-node orbit-${tone}`}
            style={{ '--node-x': `${x / 7.2}%`, '--node-y': `${y / 7.2}%` } as CSSProperties}
            aria-pressed={selected === skill.name}
            onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(skill.name); }}
            onPointerLeave={() => setHovered(undefined)}
            onFocus={event => { if (event.currentTarget.matches(':focus-visible')) setHovered(skill.name); }}
            onBlur={() => setHovered(undefined)}
            onClick={() => setSelected(current => current === skill.name ? undefined : skill.name)}>
            <span className="orbit-disc"><Icon size={19} aria-hidden="true" /></span>
            <span className="orbit-label">{skill.name}</span>
          </button>
        );
      })}
    </div>
  );
}
