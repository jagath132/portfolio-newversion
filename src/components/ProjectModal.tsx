import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import { usePortfolio } from '../context/PortfolioContext';
import { publicLink } from '../data/schema';
import { themeStyle } from '../data/sitePresentation';
import type { ProjectItem } from '../types';

interface ProjectModalProps {
  project: ProjectItem;
  onClose: () => void;
}

const tabs = [
  ['overview', 'Project Overview'],
  ['metrics', 'Key Metrics & Impact'],
  ['architecture', 'System Architecture'],
] as const;

export function ProjectModal({ project, onClose }: ProjectModalProps) {
  const { personalInfo, site } = usePortfolio();
  const demo = publicLink(project.demoUrl);
  const repository = publicLink(project.githubUrl);
  const [active, setActive] = useState<(typeof tabs)[number][0]>('overview');
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.current?.querySelector('button')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, []);

  return createPortal(
    <div className="portfolio-project-overlay" style={themeStyle(site)} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="project-dialog-title" className="project-dialog"
        onKeyDown={event => {
          if (event.key === 'Escape') onClose();
          if (event.key !== 'Tab') return;
          const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>('button, a[href], [tabindex="0"]')];
          const first = focusable[0];
          const last = focusable.at(-1);
          if (event.shiftKey && event.target === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && event.target === last) { event.preventDefault(); first?.focus(); }
        }}>
        <div className="project-dialog-heading">
          <div>
            <div className="portfolio-tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div>
            <h2 id="project-dialog-title">{project.title}</h2>
            <p>{project.subtitle}</p>
          </div>
          <button type="button" className="portfolio-icon-button" aria-label="Close Modal" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="project-dialog-image">
          <img src={project.image} alt={project.imageAlt || project.title} referrerPolicy="no-referrer" />
        </div>
        <div className="project-dialog-tabs" role="group" aria-label="Project detail views">
          {tabs.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={active === id} onClick={() => setActive(id)}>{label}</button>
          ))}
        </div>
        {active === 'overview' && (
          <div className="project-detail">
            <p>{project.fullDetails.overview}</p>
            {project.contribution && <p>{project.contribution}</p>}
            <h3 className="portfolio-eyebrow portfolio-mono">Key capabilities</h3>
            <ul className="portfolio-list">
              {project.fullDetails.keyFeatures.map((feature, index) => (
                <li key={index}><Check size={15} aria-hidden="true" />{feature}</li>
              ))}
            </ul>
          </div>
        )}
        {active === 'metrics' && (
          <dl className="project-detail project-metrics">
            {project.fullDetails.metrics.map(({ label, value }, index) => (
              <div className="portfolio-card" key={index}><dt className="portfolio-mono">{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        )}
        {active === 'architecture' && (
          <div className="project-detail">
            <h3 className="portfolio-eyebrow portfolio-mono">Data processing pipeline</h3>
            <p className="project-architecture">{project.fullDetails.architecture}</p>
          </div>
        )}
        <div className="project-dialog-footer">
          <p>Created by <strong>{personalInfo.name}</strong></p>
          <div className="project-dialog-actions">
            {demo && <a href={demo} className="portfolio-button" target="_blank" rel="noopener noreferrer">View demo</a>}
            {repository && <a href={repository} className="portfolio-button" target="_blank" rel="noopener noreferrer">View repository</a>}
            <button type="button" className="portfolio-button" onClick={onClose}>Close window</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
